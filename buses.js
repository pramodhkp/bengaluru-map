'use strict';
// Separate boarding points matter. Two sides of one street can have different routes.
const BMTC=(()=>{
 const source='https://github.com/Vonter/bmtc-gtfs',licence='https://opendatacommons.org/licenses/odbl/1-0/';
 const grid=new Map(),placed=new Map(),stops=[];
 let routes=[],edition='',show=true;
 const key=(i,j)=>i+'/'+j;
 const startup=unpack('/bengaluru-map/bmtc.bin').then(data=>{
  routes=data.routes;
  edition=data.version.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3');
  for(const [name,lat,lon,dir,kn,code,id,lines] of data.stops){
   const [x,y]=toWorld(lat,lon),tile=key(Math.floor(x/4096),Math.floor(y/4096));
   const stop={index:stops.length,name,ll:[lat,lon],dir,kn,code,id,lines,x,y};
   stops.push(stop);
   if(!grid.has(tile))grid.set(tile,[]);
   grid.get(tile).push(stop);
  }
 }).catch(()=>{grid.clear();stops.length=0});
 const ready=()=>stops.length>0;
 function within(ll,metres){
  const [x,y]=toWorld(...ll),i=Math.floor(x/4096),j=Math.floor(y/4096);
  const scale=.597164*Math.cos(ll[0]*Math.PI/180),hits=[];
  // One cell spans over 2.3 km at Bengaluru latitudes. Include both sides of tile edges.
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   for(const stop of grid.get(key(a,b))||[]){
    const d=Math.hypot(stop.x-x,stop.y-y)*scale;
    if(d<=metres)hits.push({stop,d});
   }
  }
  return hits.sort((a,b)=>a.d-b.d||a.stop.index-b.stop.index);
 }
 function access(ll){
  const hits=within(ll,2000);
  if(!hits.length)return null;
  const labels=new Set();
  for(const hit of hits){
   if(hit.d>500)break;
   for(const line of hit.stop.lines)labels.add(line);
  }
  return {...hits[0],count:labels.size};
 }
 function search(q){
  q=normalize(q);
  if(!q||q.length<2)return [];
  const term=q.replace(/\b(?:bmtc|bus|buses|stop|stops)\b/g,' ').replace(/\s+/g,' ').trim();
  if(!term)return stops.slice(0,3);
  const words=term.split(' '),matches=[];
  for(const s of stops){
   s.query??=normalize(s.name+' '+s.kn+' '+s.code+' '+s.dir);
   if(!words.every(w=>s.query.includes(w)))continue;
   const rank=s.code===term||normalize(s.name)===term||normalize(s.kn)===term?0:s.query.startsWith(term)?1:2;
   matches.push({rank,s});
  }
  return matches.sort((a,b)=>a.rank-b.rank||a.s.index-b.s.index).slice(0,4).map(r=>r.s);
 }
 const count=n=>num(n)+' route label'+(n===1?'':'s');
 const refs=()=>'<p class="small busSource">'+link(source,'Vonter · BMTC GTFS')+' · '+date(edition)+' · '+link(licence,'ODbL')+
  '<br>Unofficial snapshot from Namma BMTC. Check the stop, direction and current service with '+link('https://mybmtc.karnataka.gov.in/english','BMTC')+'.</p>';
 function row(s,caption,extra=''){
  return '<button class="busRow" type="button" data-stop="'+s.index+'"><span class="rowIco">'+icon('bus')+'</span><span class="rowText"><b>'+esc(s.name)+'</b><small>'+
    esc([s.dir,caption].filter(Boolean).join(' · '))+'</small>'+(extra?'<small>'+esc(extra)+'</small>':'')+'</span>'+icon('down')+'</button>';
 }
 function detail(hit){
  if(!ready())return '<p class="small">Bus stop data unavailable.</p>';
  if(!hit)return '<p class="small">No BMTC stop mapped within 2 km.</p>';
  return '<div class="busAccess"><div><b>Nearest BMTC stop</b><strong>'+Lens.dist(hit.d)+'</strong></div>'+
   row(hit.stop,count(hit.stop.lines.length),'View routes on map')+
   '<p>'+count(hit.count)+' within 500 m of the pin · straight line</p></div>';
 }
 function keyInfo(){
  if(!ready())return '<p class="copy">The bus map could not load. Refresh to retry.</p>';
  return section('BMTC bus stops','bus','<p class="copy">Blue bus symbols show a selection of '+num(stops.length)+
   ' mapped stops. Zoom in for more. Select a stop to see its direction and route labels, or search in English or Kannada.</p>'+
   '<div class="planJump"><button data-stop-example>Explore Kengeri Post Office</button></div>'+refs());
 }
 function open(index,back=null){
  const s=stops[index];
  if(!s||Zones.isBusy())return;
  show=true;
  hideMenu();closeDetail();
  if(mode!=='connect')applyLayer('connect');
  else Lens.legend();
  const near=within(s.ll,500).filter(h=>h.stop!==s).slice(0,4);
  const tags=s.lines.map(id=>'<span>'+esc(routes[id])+'</span>');
  const chips=items=>'<div class="busRoutes">'+items.join('')+'</div>';
  const busName='<h1>'+esc(s.name)+'</h1>'+(s.kn?'<p class="busKannada" lang="kn">'+esc(s.kn)+'</p>':'')+
   '<p class="busDirection">'+icon('bus')+esc([s.dir,'Stop '+s.code].filter(Boolean).join(' · '))+'</p>';
  const other=near.length?section('Other stops within 500 m','location',near.map(h=>row(h.stop,Lens.dist(h.d),count(h.stop.lines.length))).join('')):'';
  const note='<p class="small">Route variants count separately. A listing can include arrivals and limited services. Confirm boarding and operating hours before travelling.</p>';
  const more=tags.length>12?'<details><summary>Show '+num(tags.length-12)+' more</summary>'+chips(tags.slice(12))+'</details>':'';
  sheet('BMTC bus stop',busName+section(count(tags.length)+' at this stop','streets',chips(tags.slice(0,12))+more+note)+other+
   section('Service data','info',refs()+'<a class="layerMethod" href="#info/layer-connect">How we measure access</a>'),back);
  for(const btn of $('detail').querySelectorAll('[data-stop]'))btn.onclick=()=>open(+btn.dataset.stop,back);
  placeDot=L.circleMarker(s.ll,{radius:17,busIndex:index,interactive:false,weight:2,color:'#32688a',fillOpacity:.16}).addTo(map);
  map.setView(s.ll,Math.max(map.getZoom(),16.5),{animate:false});recenter(s.ll);
 }
 function example(){
  const s=stops.find(item=>item.code==='32545'&&item.name==='Kengeri Post Office');
  if(s)open(s.index);else say('The example stop is unavailable.');
 }
 function fromProperty(index){
  const ad=shownAd,group=backGroup||active;
  open(index,ad?{label:'Back to property',fn:()=>{active=group;openAd(ad,group,true)}}:null);
 }
 function legend(el,explain){
  el.innerHTML='<div class="planLegend busKey"><button aria-label="About Connectivity">'+icon('info')+'Transit key</button>'+
   '<button aria-pressed="'+show+'" class="busSwitch">'+icon('bus')+'Bus stops</button></div>';
  el.querySelector('button').onclick=explain;
  const toggle=el.querySelector('.busSwitch');
  if(!ready()){toggle.textContent='Bus data unavailable';toggle.disabled=true}
  toggle.onclick=()=>{
   show=!show;toggle.setAttribute('aria-pressed',String(show));
   if(!show&&placeDot?.options.busIndex!=null)closeDetail();
   else paintPins();
  };
 }
 // Give prices first choice of space. Thin the icons on screen only. Computed
 // distances and searches always include the full set of mapped stops.
 function paint(avoid,right,bottom){
  const keep=new Set();
  if(mode==='connect'&&show&&ready()&&!Zones.isBusy()){
   const z=map.getZoom(),phone=mobile(),chosen=placeDot?.options.busIndex;
   const gap=z<12?158:z<13?106:z<14?76:z<15?53:z<16?37:phone?34:28;
   const bounds=map.getBounds(),candidates=stops.filter(s=>bounds.contains(s.ll));
   const icons=[],captions=[];
   const overlap=([l,t,r,b])=>avoid.some(([x,y,u,v])=>l<u&&r>x&&t<v&&b>y);
   if(chosen!=null)candidates.unshift(stops[chosen]);
   for(const s of candidates){
    if(keep.has(s.index))continue;
    const picked=s.index===chosen,{x,y}=map.latLngToContainerPoint(s.ll);
    if(x<12||y<12||x>right-12||y>bottom-12)continue;
    const box=[x-15,y-15,x+15,y+15];
    if(!picked&&(y<(phone?130:95)||(x>right-76&&y>bottom-275)||(x<260&&y>bottom-100)||overlap(box)))continue;
    if(!picked&&icons.some(p=>(x-p.x)**2+(y-p.y)**2<gap**2))continue;
    icons.push({s,x,y,picked});avoid.push(box);keep.add(s.index);
    if(icons.length>=140)break;
   }
   for(const {s,x,y,picked} of icons){
    let caption=false;
    if(z>=15&&!captions.includes(s.name)){
     const w=Math.min(74,Math.round(s.name.length*4.1+7)),rect=[x-w,y+15,x+w,y+52];
     if(x>w&&x+w<right&&y+52<bottom&&!overlap(rect)){caption=true;captions.push(s.name);avoid.push(rect)}
    }
    let marker=placed.get(s.index);
    if(!marker){
     const title=[s.name,s.dir,'BMTC stop '+s.code].filter(Boolean).join(' · ');
     const html='<button type="button" class="busPin" aria-label="'+esc(title)+'" title="'+esc(title)+'">'+icon('bus')+
      '<span aria-hidden="true">'+esc(s.name)+'</span></button>';
     marker=L.marker(s.ll,{interactive:false,keyboard:false,icon:L.divIcon({className:'busWrap',iconSize:[0,0],iconAnchor:[0,0],html})}).addTo(map);
     const btn=marker.getElement().querySelector('button');
     btn.onclick=e=>{e.stopPropagation();fromProperty(s.index)};
     L.DomEvent.disableClickPropagation(btn);
     L.DomEvent.off(btn,'touchstart',L.DomEvent.stopPropagation);
     btn.addEventListener('touchstart',e=>{if(e.touches.length===1)e.stopPropagation()},{passive:true});
     placed.set(s.index,marker);
    }
    const node=marker.getElement();
    node.classList.toggle('busSelected',picked);
    node.classList.toggle('busCompact',z<14&&!picked);
    node.querySelector('span').hidden=!caption;
   }
  }
  for(const [id,m] of placed)if(!keep.has(id)){m.remove();placed.delete(id)}
 }
 return {startup,ready,access,search,within,detail,paint,legend,keyInfo,example,open,fromProperty,count};
})();
