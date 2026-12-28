'use strict';
// Saved outlines are fixed in Mercator coordinates. Membership is re-evaluated
// from the current collection, so refreshes and filters apply without redrawing.
const Zones=(()=>{
 const palette=['#167166','#805996','#AD5B38'];
 const storageKey='blr.saved.shapes.v1',letter=i=>'ABC'[i];
 const coords=ring=>ring.map(xy=>toPoint(...xy));
 const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 let saved=[],tool='',draft=[],savedLayer,sketch,pinId=null,local=true,dbl=true;
 const isBusy=()=>!!tool;
 const isOpen=()=>!$('detail').hidden&&!!$('detail').querySelector('.zoneCard,.drawHint');
 function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify(saved));local=true}catch{local=false}
 }
 function render(){
  savedLayer.clearLayers();
  saved.forEach(({ring},i)=>{
   const color=palette[i];
   L.polygon(coords(ring),{color,fillColor:color,weight:2.6,opacity:.98,fillOpacity:.12,interactive:false,pane:'areasSaved'}).addTo(savedLayer);
   const top=ring.reduce((a,b)=>a[1]<b[1]?a:b);
   L.marker(toPoint(...top),{icon:L.divIcon({className:'zoneLetter',iconSize:[25,25],iconAnchor:[12,13],html:'<b style="background:'+color+'">'+letter(i)+'</b>'}),interactive:false,keyboard:false,pane:'areasSaved'}).addTo(savedLayer);
  });
  $('zoneCount').hidden=!saved.length;
  $('zoneCount').textContent=saved.length;
 }
 function init(){
  try{
   const l=JSON.parse(localStorage.getItem(storageKey)||'[]');
   saved=l.filter(o=>typeof o?.name==='string'&&Array.isArray(o.ring)&&o.ring.length>=3&&o.ring.length<=512&&o.ring.every(valid)).slice(0,3);
  }catch{local=false}
  const pane=map.createPane('areasSaved');pane.style.zIndex=470;pane.style.pointerEvents='none';
  savedLayer=L.layerGroup().addTo(map);sketch=L.layerGroup().addTo(map);
  $('areaTool').onclick=open;
  render();
 }
 function start(action,ad){
  hideMenu();closeDetail();closeDot();
  draft=[];tool=action;pinId=ad?idOf(ad):null;
  if(action==='draw'||action==='correct'){
   dbl=map.doubleClickZoom.enabled();map.doubleClickZoom.disable();
  }
  if(ad?.lat)map.setView([ad.lat,ad.lon],Math.max(15.25,map.getZoom()),{animate:false});
  $('stage').dataset.tool=action;
  $('workStrip').hidden=false;
  $('workStrip').innerHTML='<div><b id="taskTitle"></b><span id="drawInfo"></span></div><section><button id="endTool">Cancel</button>'+
    (action==='draw'?'<button id="undoVertex" aria-label="Undo last corner">'+icon('undo')+'Undo</button>':'')+
    (action!=='pick'?'<button class="solid" id="keepShape">'+(ad?'Apply pin':'Save area')+'</button>':'')+'</section>';
  $('endTool').onclick=cancel;
  if($('undoVertex'))$('undoVertex').onclick=undo;
  if($('keepShape'))$('keepShape').onclick=finish;
  draw();$('map').focus({preventScroll:true});
 }
 function undo(){draft.pop();draw()}
 function leave(){
  if(tool!=='pick'&&dbl)map.doubleClickZoom.enable();
  tool='';delete $('stage').dataset.tool;sketch.clearLayers();draft=[];
  $('workStrip').hidden=true;$('workStrip').innerHTML='';
 }
 function cancel(){
  const correction=tool==='correct';leave();
  if(correction)showPin(pinId);else open();
 }
 function polygonArea(ring){
  const base=ring[0];let total=0;
  for(let i=1;i<ring.length-1;i++)total+=cross(base,ring[i],ring[i+1]);
  return Math.abs(total)/2;
 }
 const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 const on=(a,b,p)=>Math.abs(cross(a,b,p))<1e-6&&p[0]>=Math.min(a[0],b[0])&&p[0]<=Math.max(a[0],b[0])&&p[1]>=Math.min(a[1],b[1])&&p[1]<=Math.max(a[1],b[1]);
 function intersects(a,b,c,d){
  return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)||(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0);
 }
 function error(r){
  const n=r.length;
  if(n<3)return 'Tap at least 3 corners';
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
   if(j===i+1||i===0&&j===n-1)continue;
   if(intersects(r[i],r[(i+1)%n],r[j],r[(j+1)%n]))return 'Edges cross. Undo the last corner.';
  }
  return polygonArea(r)<50?'Draw a larger outline':'';
 }
 function members(ring,rows){
  const flat=ring.flat();
  return rows.filter(a=>{
   if(!a.lat)return false;
   const p=toWorld(a.lat,a.lon);
   return Surfaces.contains(flat,...p)||ring.some((a,i)=>on(a,ring[(i+1)%ring.length],p));
  });
 }
 const pool=()=>filtered(options,type,'');
 function draw(){
  sketch.clearLayers();
  const draw=tool==='draw',adjust=tool==='correct',n=draft.length;
  $('taskTitle').textContent=draw?'Draw an area':adjust?'Adjust location':'Choose a price pin';
  if(tool==='pick'){$('drawInfo').textContent='Keep its outline for comparison.';return}
  const issue=draw?error(draft):n?'':'Tap the correct position on the map.';
  let info=issue;
  if(!issue){
   if(draw){
    const list=members(draft,pool()),p=Evidence.profile(list);
    info=n+' corners · '+list.length+' ads'+(p.median?' · '+Evidence.rupees(p.median)+'/ft²':'');
   }else info=toPoint(...draft[0]).map(x=>x.toFixed(5)).join(', ');
  }
  $('drawInfo').textContent=info;
  $('keepShape').disabled=!!issue;
  if(draw)$('undoVertex').disabled=!n;
  const style={pane:'areasSaved',color:issue&&n>2?'#a84836':'#135a60',opacity:1,weight:2.7,fillColor:'#40877B',fillOpacity:.19,interactive:false};
  if(n>1)(n===2?L.polyline:L.polygon)(coords(draft),style).addTo(sketch);
  coords(draft).forEach((ll,i)=>L.circleMarker(ll,{...style,radius:adjust?8:i?4.7:6,weight:2,fillColor:'#fff',fillOpacity:1}).addTo(sketch));
 }
 function tap(pt){
  if(!tool)return false;
  if(tool==='pick'){say('Choose a price pin, or cancel to draw an area.');return true}
  const ll=[pt.lat,pt.lng],xy=toWorld(...ll);
  if(tool==='correct'){
   if(!cityBounds.contains(ll)){say('Choose a point inside the Bengaluru map.');return true}
   draft=[xy];
  }else{
   const toPixel=p=>map.latLngToContainerPoint(toPoint(...p));
   if(draft.length>=3&&toPixel(draft[0]).distanceTo(toPixel(xy))<12){finish();return true}
   if(draft.length>=100){say('Use up to 100 corners.');return true}
   if(draft.length&&toPixel(draft[draft.length-1]).distanceTo(toPixel(xy))<4)return true;
   draft.push(xy);
  }
  draw();return true;
 }
 function key(e){
  if(!tool)return false;
  if(e.key==='Escape')cancel();
  else if(e.key==='Backspace'&&tool==='draw')undo();
  else if(e.key==='Enter'&&e.target===$('map')&&tool!=='pick')tap(map.getCenter());
  else return false;
  e.preventDefault();return true;
 }
 function finish(){
  if(tool==='correct'&&draft.length){
   const ll=toPoint(...draft[0]);leave();fix(pinId,ll);return;
  }
  if(tool!=='draw'||error(draft))return;
  const ring=draft;leave();save(ring);
 }
 function showPin(id){
  const a=data.ads.find(a=>idOf(a)===id);if(!a)return closeDetail();
  active=groupAds([a])[0];openAd(a,active,true);
 }
 function fix(id,ll){
  const stored=Evidence.setPin(id,ll);
  resetEvidence();Lens.update(data.reports||[]);
  showPin(id);say(stored?ll?'Pin saved on this device.':'Original position restored.':'Change kept for this session only.');
 }
 function save(ring,name){
  hideMenu();hideTip();
  if(saved.length>=3){open();say('Remove an area before adding another.');return}
  const items=members(ring,pool());
  const counts=new Map();
  for(const a of items)counts.set(a.scope,(counts.get(a.scope)||0)+1);
  const title=name||(items.length?friendly([...counts].sort((a,b)=>b[1]-a[1])[0][0]):'My area');
  if(!saved.some(s=>JSON.stringify(s.ring)===JSON.stringify(ring))){
   saved.push({name:title.slice(0,48),ring});
   persist();render();
  }else say('That outline is already saved.');
  open(true);
 }
 function lock(g){
  if(!g.points?.length)return;
  const ring=Areas.outline(g,g.zoom??map.getZoom());
  save(ring,g.name);
 }
 function select(g){
  if(tool!=='pick')return !!tool;
  leave();lock(g);return true;
 }
 function focus(i,showAll=false){
  const pts=coords(showAll?saved.flatMap(a=>a.ring):saved[i].ring);
  const fit=()=>map.fitBounds(pts,{paddingTopLeft:mobile()?[20,92]:[54,124],paddingBottomRight:mobile()?[22,bottomSpace()+22]:[panelSpace()+55,66],maxZoom:17.5,animate:false});
  if(mobile()&&$('detail').classList.contains('tall')){$('detail').classList.remove('tall');$('detail').style.height='';syncMapBounds()}
  fit();
 }
 function showRows(row,items){
  if(!items.length)return;
  current='';$('query').value='';$('erase').hidden=true;
  const [x,y]=row.ring.reduce(([x,y],p)=>[x+p[0]/row.ring.length,y+p[1]/row.ring.length],[0,0]);
  const points=[...new Map(items.map(a=>[groupId(a),toWorld(a.lat,a.lon)])).values()];
  const group={list:items,name:row.name,key:'custom',ll:toPoint(x,y),mixed:true,saved:true,primary:items[0],points};
  active=group;
  if(items.length===1)openAd(items[0],group,true);
  else openGroup(group,false);
 }
 function open(centre=false){
  hideMenu();hideTip();closeDot();shownAd=null;active=null;stack=[];
  const list=pool(),dataSets=saved.map(z=>members(z.ring,list)),studies=dataSets.map(Evidence.profile);
  const head=i=>'<b class="zoneCode" style="background:'+palette[i]+'">'+letter(i)+'</b>';
  let html='<h1>Compare areas</h1><p class="subtitle">'+(saved.length?'Boundaries stay fixed as you zoom.':'Draw a boundary or save an existing price pin’s outline. Compare up to three areas.')+'</p>';
  if(saved.length<3)html+='<div class="compareCTAs"><button id="drawZone" class="solid">'+icon('draw')+'Draw area</button><button id="pickZone">'+icon('location')+'Pick a pin</button></div>';
  if(saved.length){
   html+='<div class="zoneKey">'+saved.map((s,i)=>'<button data-see="'+i+'" title="Locate '+esc(s.name)+'">'+head(i)+'<span>'+esc(s.name)+'</span>'+icon('focus')+'</button>').join('')+'</div>';
   const tr=(label,fn)=>'<tr><th scope="row">'+label+'</th>'+studies.map((s,i)=>'<td>'+fn(s,i)+'</td>').join('')+'</tr>';
   html+='<table class="comparison"><thead><tr><th>Per sq ft</th>'+studies.map((_,i)=>'<th scope="col">'+head(i)+'</th>').join('')+'</tr></thead><tbody>'+
    tr('Median',s=>Evidence.rupees(s.median))+tr('25th pct.',s=>Evidence.short(s.low))+tr('75th pct.',s=>Evidence.short(s.high))+
    tr('Ads',(_,i)=>dataSets[i].length)+tr('With rates',s=>s.n)+tr('Sources',s=>s.sources)+tr('Sample',s=>s.confidence)+
    [...new Set(studies.flatMap(p=>p.types.map(t=>t[0])))].map(t=>tr(esc(t),p=>Evidence.short(p.types.find(y=>y[0]===t)?.[2]))).join('')+'</tbody></table>';
   if(saved.length>1)html+='<button class="seeZones" id="showZones">'+icon('focus')+'Fit all areas</button>';
   html+='<p class="small">'+esc(plural[type])+' · Filters apply across areas. Search text is ignored. Overlaps count in each area.</p>';
   saved.forEach((row,i)=>{
    html+='<div class="zoneCard"><div class="zoneName">'+head(i)+'<input maxlength="48" aria-label="Rename area '+letter(i)+'" value="'+esc(row.name)+'"><button aria-label="Remove area '+letter(i)+'" data-remove="'+i+'">'+icon('x')+'</button></div>'+
      '<details><summary>Rates, land use and zoning</summary>'+Evidence.expanded(dataSets[i])+'<div class="sampleUse" data-area-use="'+i+'"></div><div class="sampleUse" data-area-plan></div></details>'+
      '<button class="seeZones" data-list="'+i+'" '+(dataSets[i].length?'':'disabled')+'>'+icon('list')+'View '+dataSets[i].length+' listing'+(dataSets[i].length===1?'':'s')+'</button></div>';
   });
  }else html+='<div class="drawHint">'+icon('draw')+'<b>Tap the corners on the map</b><p>Pan or zoom between taps. Save the outline when it covers the streets you want to compare.</p></div>';
  html+='<p class="small">'+(local?'Saved on this device.':'Session only. Browser storage unavailable.')+' Only ads with a mapped position can be counted. Estimated pins may fall on the wrong side of a boundary.</p>';
  sheet('Area tools',html);
  if($('drawZone'))$('drawZone').onclick=()=>start('draw');
  if($('pickZone'))$('pickZone').onclick=()=>start('pick');
  if($('showZones'))$('showZones').onclick=()=>focus(0,true);
  const root=$('detail');
  root.querySelectorAll('[data-see]').forEach(b=>b.onclick=()=>focus(+b.dataset.see));
  root.querySelectorAll('[data-list]').forEach(b=>b.onclick=()=>showRows(saved[+b.dataset.list],dataSets[+b.dataset.list]));
  root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
   const i=+b.dataset.remove,removed=saved.splice(i,1)[0];persist();render();open();
   say('Area removed.');const el=document.createElement('button');el.textContent='Undo';el.onclick=()=>{
    if(saved.length<3){saved.splice(i,0,removed);persist();render();open();$('message').hidden=true}
   };$('message').appendChild(el);
  });
  root.querySelectorAll('.zoneName input').forEach((el,i)=>{
   el.onchange=()=>{saved[i].name=el.value.trim()||saved[i].name;el.value=saved[i].name;root.querySelector('[data-see="'+i+'"] span').textContent=el.value;persist()};
   el.onkeydown=e=>{if(e.key==='Enter')el.blur()};
  });
  root.querySelectorAll('[data-area-use]').forEach(el=>{
   const ring=saved[+el.dataset.areaUse].ring;
   el.parentElement.ontoggle=()=>{if(el.parentElement.open){Surfaces.study(el,ring);Plan.study(el.nextElementSibling,ring)}};
  });
  if(centre&&saved.length)focus(0,true);
 }
 return {init,start,fix,open,isOpen,lock,select,tap,key,isBusy,members,error,polygonArea};
})();
