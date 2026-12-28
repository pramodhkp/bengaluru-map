'use strict';
const Surfaces=(()=>{
 // All inputs and lookups use the same projected coordinates as the street atlas.
 const classes=[
  ['home','Residential','#E6C690'],['farm','Farms & orchards','#B3C884'],
  ['green','Grass & open space','#92C3A0'],['wood','Woodland','#5C947A'],
  ['public','Education & health','#91AACE'],['shop','Commercial & retail','#D98D77'],
  ['work','Industrial','#A08AB9'],['rail','Rail land','#969FA8'],
  ['reserve','Conservation tag','#397D64'],['wet','Wetland','#70BCBD'],['water','Water','#71ACD0']
 ];
 const classBy=new Map(classes.map(c=>[c[0],c])),order=new Map(classes.map((c,i)=>[c[0],i]));
 const rmp='https://www.dtcp.gov.in/sites/dtcp.gov.in/files/PDF/Master_Plans/Master%20Plan/BDA%20MP.pdf';
 const kengeri='https://data.opencity.in/dataset/3ba2ed19-5d9a-4c1a-999c-f48f7574684d/resource/faa4742c-9d01-4299-a3d3-9f265aa41d09/download/1d6300b8-5826-45c9-9def-c96062081fed.pdf';
 const swatch=(k,blank='No mapped use')=>{
  const c=classBy.get(k);
  return '<span class="landChip"><i style="--land:'+(c?c[2]:'#EAECE9')+'"></i>'+esc(c?c[1]:blank)+'</span>';
 };
 const landKey=()=>'<div class="landKey">'+classes.map(c=>swatch(c[0])).join('')+swatch(null)+'</div>';
 const refs=()=>'<p class="small">OpenStreetMap features via '+link('https://openfreemap.org/','OpenFreeMap')+' · December 2026 snapshot. Blank areas have no mapped use in this layer.</p><p class="small">For planning designations, check the survey number against the applicable plan and subsequent changes.</p><div class="landLinks">'+link(rmp,'BDA plan sheets · RMP 2015')+link(kengeri,'Kengeri sheets · OpenCity')+'</div>';
 let blocks=null,reading=null,failed=false;
 function index(tiles){
  const table=new Map();
  for(const [key,rows] of Object.entries(tiles)){
   const features=rows.map(([kind,rings])=>{
    const path=rings[0];let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
    for(let i=0;i<path.length;i+=2){
     l=Math.min(l,path[i]);r=Math.max(r,path[i]);t=Math.min(t,path[i+1]);b=Math.max(b,path[i+1]);
    }
    return {kind,rings,l,r,t,b};
   }).sort((a,b)=>order.get(a.kind)-order.get(b.kind));
   table.set(key,features);
  }
  return table;
 }
 function ensure(){
  if(blocks||reading)return;
  failed=false;
  reading=unpack('/bengaluru-map/land.bin').then(tiles=>{blocks=index(tiles)}).catch(()=>{failed=true}).finally(()=>{
   reading=null;
   if(mode==='land')atlas.request();
   for(const el of document.querySelectorAll('[data-land-pos]'))el.innerHTML=atHTML(el.dataset.landPos.split(',').map(Number));
   if(mode==='land'&&hovered){
    const g=selection.find(g=>g.key===hovered.dataset.coverage);
    if(g&&$('preview').querySelector('.contextFact span'))$('preview').querySelector('.contextFact span').textContent=fact(g);
   }
  });
 }
 function contains(ring,x,y){
  let inside=false;
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
   const u=ring[i],v=ring[i+1],a=ring[j],b=ring[j+1];
   if((v>y)!==(b>y)&&x<(a-u)*(y-v)/(b-v)+u)inside=!inside;
  }
  return inside;
 }
 function uses(x,y,table=blocks){
  const rows=table?.get(Math.floor(x/8192)+'-'+Math.floor(y/8192))||[],values=new Set();
  for(let i=rows.length-1;i>=0;i--){
   const {kind,rings,l,r,t,b}=rows[i];
   if(x<l||x>r||y<t||y>b)continue;
   if(contains(rings[0],x,y)&&!rings.slice(1).some(r=>contains(r,x,y)))values.add(kind);
  }
  return [...values];
 }
 function atHTML(ll){
  if(!blocks)return failed?'Land map unavailable. Select the layer again to retry.':'Reading mapped features…';
  const keys=uses(...toWorld(...ll));
  return keys.length?keys.map(k=>swatch(k)).join(' '):swatch(null);
 }
 function pointHTML(ll){
  ensure();return '<div class="pointUses" data-land-pos="'+ll.join(',')+'">'+atHTML(ll)+'</div>';
 }
 async function study(el,ring){
  el.textContent='Reading land use…';ensure();await reading;
  if(!blocks){el.textContent='Land map unavailable';return}
  const flat=ring.flat(),x=ring.map(p=>p[0]),y=ring.map(p=>p[1]);
  const l=Math.min(...x),t=Math.min(...y),dx=(Math.max(...x)-l)/32,dy=(Math.max(...y)-t)/32;
  let n=0;const counts=new Map();
  for(let i=0;i<32;i++)for(let j=0;j<32;j++){
   const x=l+(i+.5)*dx,y=t+(j+.5)*dy;
   if(!contains(flat,x,y))continue;
   const key=uses(x,y)[0]||null;
   counts.set(key,(counts.get(key)||0)+1);n++;
  }
  const rows=[...counts].sort((a,b)=>b[1]-a[1]);
  el.innerHTML='<b>Mapped land use</b><div class="useBar">'+rows.map(([key,count])=>'<i style="background:'+(classBy.get(key)?.[2]||'#E8ECE9')+';width:'+100*count/n+'%"></i>').join('')+'</div>'+
   rows.map(([key,count])=>'<div>'+swatch(key)+'<b>'+(count/n<.005?'&lt;1':Math.round(100*count/n))+'%</b></div>').join('')+
   '<p class="small">Approximate shares from '+n+' sample points within the boundary. Mapped cover can overlap. No zoning or buildability is implied.</p>';
 }
 function fact(g){
  if(!blocks)return failed?'Land map unavailable':'Loading land use…';
  if(g.unplaced)return 'No reliable map position';
  const pts=g.points||[toWorld(...g.ll)],by=new Map();
  for(const p of pts){
   const key=uses(...p)[0];if(key)by.set(key,(by.get(key)||0)+1);
  }
  const first=[...by].sort((a,b)=>b[1]-a[1])[0];
  if(!first)return 'No mapped use at '+(pts.length===1?'this point':'these positions');
  const label=classBy.get(first[0])[1];
  return pts.length===1?label+' · '+(fuzzy(g.primary)?'area estimate':'mapped at pin'):label+' at '+first[1]+' of '+pts.length+' positions';
 }
 function vicinity(ll){
  return '<details class="vicinity"><summary>Land use within 500 m</summary><div class="sampleUse" data-nearby="'+ll.join(',')+'"></div></details>';
 }
 function bindVicinity(){
  for(const el of $('detail').querySelectorAll('[data-nearby]')){
   const ll=el.dataset.nearby.split(',').map(Number),pt=toWorld(...ll),rad=500/(.597164*Math.cos(ll[0]*Math.PI/180));
   const ring=Array.from({length:48},(_,i)=>[pt[0]+rad*Math.cos(i*Math.PI/24),pt[1]+rad*Math.sin(i*Math.PI/24)]);
   el.parentElement.ontoggle=()=>{if(el.parentElement.open)study(el,ring)};
  }
 }
 function parcel(a){
  if(!a.lat)return '';
  return section('Mapped land use','layers',(fuzzy(a)||a.pinWarning?'<p class="small">A more precise pin is needed to check mapped use here.</p>':pointHTML([a.lat,a.lon])+vicinity([a.lat,a.lon]))+
    '<p class="small">Map tags describe the vicinity. Permitted use and title are unverified.</p><details><summary>Planning maps and sources</summary>'+refs()+'</details>');
 }
 function probe(ll){
  hideTip();shownAd=null;active=null;closeDot();
  sheet('Land use','<h1>Mapped at this point</h1>'+pointHTML(ll)+vicinity(ll)+'<div class="planJump"><button data-plan="bda">BDA zoning here</button><button data-plan="diff">Compare uses</button></div>'+'<p class="small">'+ll.map(x=>x.toFixed(5)).join(', ')+' · Tap another point to inspect it.</p><p class="copy">These colours show mapped land use and cover. They do not establish zoning, conversion, reserve boundaries or approval to build.</p>'+landKey()+refs());
  bindVicinity();
  placeDot=L.circleMarker(ll,{radius:6,color:'white',opacity:1,fillColor:'#243c49',fillOpacity:1,weight:2,interactive:false}).addTo(map);
  recenter(ll);
 }
 function drawLand({g,scan,drawLine,x0,x1,y0,y1,k}){
  if(!blocks)return;
  g.save();
  for(let i=Math.max(-2,x0);i<=Math.min(11,x1);i++)for(let j=Math.max(-5,y0);j<=Math.min(5,y1);j++){
   for(const f of blocks.get(i+'-'+j)||[]){
    if(!scan(f.rings[0])||(f.r-f.l)*(f.b-f.t)*k*k<.85)continue;
    g.fillStyle=classBy.get(f.kind)[2];g.globalAlpha=.83;
    g.beginPath();for(const r of f.rings){drawLine(r);g.closePath()}g.fill('evenodd');
   }
  }
  g.restore();
 }
 // Each mapped position casts one vote, even if a tower has many offers.
 // The kernel is fixed in world units so the shading is stable during zoom.
 const step=160,radius=13,xmin=-16384,ymin=-40960,w=718,h=564;
 const colours=['A9CB9F','83B99A','58A3A0','387984','345574','292F51'].map(c=>c.match(/../g).map(s=>parseInt(s,16)));
 const levels={rate:[4800,8800,12300,16000,21000,28000],total:[5e6,1.2e7,1.7e7,2.5e7,4e7,6e7]};
 let heat=null,signature='',rows=null;
 function samples(list,unit){
  const grouped=new Map();
  for(const a of list){
   if(!a.lat||!activity(a)||fuzzy(a)||a.pinWarning)continue;
   const val=unit==='rate'?Lens.rate(a):usable(a)?a.asking:null;
   if(!val)continue;
   const key=groupId(a);
   if(!grouped.has(key))grouped.set(key,{point:toWorld(a.lat,a.lon),vals:[]});
   grouped.get(key).vals.push(val);
  }
  return [...grouped.values()].map(({point,vals})=>{
   vals.sort((a,b)=>a-b);const i=vals.length>>1;
   return [...point,vals.length%2?vals[i]:(vals[i]+vals[i-1])/2];
  });
 }
 function grid(points){
  const weights=new Float32Array(w*h),sums=new Float64Array(w*h);
  for(const [x,y,v] of points){
   const cx=(x-xmin)/step-.5,cy=(y-ymin)/step-.5;
   for(let j=Math.max(0,Math.floor(cy-radius));j<=Math.min(h-1,cy+radius);j++){
    for(let i=Math.max(0,Math.floor(cx-radius));i<=Math.min(w-1,cx+radius);i++){
     const weight=1-((i-cx)**2+(j-cy)**2)/radius**2;
     if(weight<=0)continue;
     const idx=j*w+i;
     weights[idx]+=weight**3;sums[idx]+=v*weight**3;
    }
   }
  }
  return {weights,sums};
 }
 function sync(list){
  if(mode!=='heat')return;
  const points=samples(list,pinUnit),stamp=pinUnit+JSON.stringify(points);
  if(stamp===signature)return;
  signature=stamp;rows=points.length;
  heat=document.createElement('canvas');heat.width=w;heat.height=h;
  const c=heat.getContext('2d'),im=c.createImageData(w,h),stops=levels[pinUnit],{weights,sums}=grid(points);
  for(let i=0;i<w*h;i++){
   const n=weights[i];if(n<.008)continue;
   const v=sums[i]/n;let b=0;
   while(b<stops.length-2&&stops[b+1]<v)b++;
   const t=Math.min(1,Math.max(0,(v-stops[b])/(stops[b+1]-stops[b])));
   for(let j=0;j<3;j++)im.data[i*4+j]=colours[b][j]*(1-t)+colours[b+1][j]*t;
   im.data[i*4+3]=Math.round(187*n/(n+1.15));
  }
  c.putImageData(im,0,0);
  const label=$('heatCount');if(label)label.textContent=rows?'':'No eligible pins';
 }
 function draw(view){
  if(mode==='land')drawLand(view);
  if(mode==='heat'&&heat){
   const {g,k,X,Y}=view;
   g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.drawImage(heat,X(xmin),Y(ymin),w*step*k,h*step*k);g.restore();
  }
 }
 function heatFact(g){
  const n=samples(g.list,pinUnit).length;
  return n?n+' contributing location'+(n>1?'s':'')+' · '+(pinUnit==='rate'?'rate':'total')+' shading':'Excluded from the heatmap';
 }
 function heatLegend(){
  const l=pinUnit==='rate'?['₹5k','₹28k+']:['₹50L','₹6Cr+'];
  return '<span id="heatCount">'+(rows===0?'No eligible pins':'')+'</span>'+l[0]+'<i class="heatScale"></i>'+l[1];
 }
 return {bindVicinity,study,fact,pointHTML,landKey,refs,parcel,probe,ensure,sync,draw,heatFact,heatLegend,uses,index,contains,grid,samples};
})();
