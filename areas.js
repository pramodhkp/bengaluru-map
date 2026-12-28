'use strict';
// A stable geographic hierarchy shared by price calculations, outlines and the
// detail pane. Screen edges, open panels and label placement never assign ads.
const Areas=(()=>{
 const coords=new WeakMap();
 const point=a=>{
  if(!coords.has(a))coords.set(a,toWorld(a.lat,a.lon));
  return coords.get(a);
 };
 const scale=z=>2**(z-18);
 const width=228,height=138;
 const size=(p,axis)=>p.xy[axis];
 const compare=(a,b)=>Number(activity(b))-Number(activity(a))||Number(!!usable(b))-Number(!!usable(a))||(a.asking||0)-(b.asking||0);
 function title(ads){
  const names=new Map();
  for(const a of ads)names.set(friendly(a.scope),(names.get(friendly(a.scope))||0)+1);
  const ranked=[...names.keys()].sort((a,b)=>names.get(b)-names.get(a)||a.localeCompare(b));
  return ranked.slice(0,2).join(' · ')+(ranked.length>2?' +'+(ranked.length-2):'');
 }
 function groups(list,z,selected=null){
  const out=[],located=[],k=scale(z);
  const selectedKey=selected?.lat?groupId(selected):null;
  for(const site of groupAds(list)){
   if(site.unplaced){out.push(site);continue}
   const focus=site.key===selectedKey&&site.list.some(a=>idOf(a)===idOf(selected));
   located.push({site,xy:toWorld(...site.ll),focus});
  }
  // Split along the longest scaled axis. Prefer a gap near the middle, so
  // close neighbours tend to remain together. Zoom only affects when to stop.
  function split(rows,limits,key){
   if(!rows.length)return;
   if(rows.length===1){
    const row=rows[0],site=row.focus?groupAds([selected])[0]:row.site;
    site.points=[row.focus?point(selected):row.xy];site.limits=limits;site.zoom=z;
    out.push(site);return;
   }
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
   for(const {xy:[x,y]} of rows){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   }
   const w=(right-left)/width,h=(bottom-top)/height;
   // When inspecting one property, drill down only on its own branch.
   if((Math.max(w,h)*k<=1&&!rows.some(row=>row.focus))||(!w&&!h)){
    const points=rows.map(row=>row.xy);
    const avg=i=>points.reduce((n,p)=>n+p[i],0)/points.length;
    const list=rows.flatMap(row=>row.site.list).sort(compare);
    const ll=toPoint(avg(0),avg(1));
    out.push({kind:'ad',key:'zone/'+key,list,primary:list[0],ll,area:list.every(fuzzy),
     overview:z<12.7,mixed:true,name:title(list),points,limits,zoom:z});
    return;
   }
   const axis=w>=h?0:1;
   rows.sort((a,b)=>size(a,axis)-size(b,axis)||size(a,1-axis)-size(b,1-axis));
   const coordinate=i=>size(rows[i],axis);
   const start=coordinate(0),span=coordinate(rows.length-1)-start;
   let best=-Infinity,idx=0;
   for(let i=1;i<rows.length;i++){
    const a=coordinate(i-1),b=coordinate(i);
    if(a===b)continue;
    const score=(b-a)/span-.38*Math.abs((a+b-2*start)/span-1);
    if(score>best){idx=i;best=score}
   }
   const mid=(coordinate(idx-1)+coordinate(idx))/2;
   const lo=limits.slice(),hi=limits.slice();
   lo[axis+2]=mid;hi[axis]=mid;
   split(rows.slice(0,idx),lo,key+'0');
   split(rows.slice(idx),hi,key+'1');
  }
  split(located,[-Infinity,-Infinity,Infinity,Infinity],'r');
  return out;
 }
 const turn=([x,y],[u,v],[s,t])=>(u-x)*(t-y)-(v-y)*(s-x);
 function hull(points){
  if(points.length<3)return points.slice();
  const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function half(list){
   const chain=[];
   for(const p of list){
    while(chain.length>=2&&turn(chain[chain.length-2],chain[chain.length-1],p)<=0)chain.pop();
    chain.push(p);
   }
   chain.pop();return chain;
  }
  return half(sorted).concat(half(sorted.reverse()));
 }
 // A small visual margin makes a single location visible. Limit this margin
 // to its partition. Neither a marker halo nor a hull claims a parcel boundary.
 function outline(group,z){
  const k=scale(z),base=hull(group.points),n=base.length;
  const margin=(n===1?(group.area?23:16):13)/k;
  const [l,t,r,b]=group.limits||[-Infinity,-Infinity,Infinity,Infinity];
  const ring=[];
  for(const [x,y] of base){
   for(let i=0;i<20;i++){
    const a=i*Math.PI/10;
    ring.push([Math.min(r,Math.max(l,x+Math.cos(a)*margin)),Math.min(b,Math.max(t,y+Math.sin(a)*margin))]);
   }
  }
  return hull(ring);
 }
 // Sample each convex boundary at matching bearings. The old and new
 // shapes then interpolate without twisting when the number of corners changes.
 function sample(ring){
  const cx=ring.reduce((n,p)=>n+p[0],0)/ring.length,cy=ring.reduce((n,p)=>n+p[1],0)/ring.length;
  return Array.from({length:36},(_,i)=>{
   const dx=Math.cos(Math.PI*i/18),dy=Math.sin(Math.PI*i/18);
   let best=Infinity;
   for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length],u=b[0]-a[0],v=b[1]-a[1];
    const d=dx*v-dy*u;
    if(Math.abs(d)<1e-9)continue;
    const t=((a[0]-cx)*v-(a[1]-cy)*u)/d,s=((a[0]-cx)*dy-(a[1]-cy)*dx)/d;
    if(t>=0&&s>=-1e-8&&s<=1+1e-8)best=Math.min(best,t);
   }
   if(!Number.isFinite(best))return [cx,cy];
   return [cx+best*dx,cy+best*dy];
  });
 }
 function renderer(map){
  const canvas=L.svg({padding:.35});
  const polygons=L.layerGroup().addTo(map),dots=L.layerGroup().addTo(map);
  const shapes=new Map();
  let last=null,selected=null,zoom=null,frame=0;
  const ghosts=L.layerGroup().addTo(map);
  function focus(key){
   const next=shapes.get(key)||shapes.get(selected);
   if(next===last)return;
   if(last)last.polygon.setStyle(last.base);
   dots.clearLayers();last=next;
   if(!next)return;
   next.polygon.setStyle({color:'#114C51',opacity:1,weight:2.5,fillColor:'#489985',fillOpacity:.25}).bringToFront();
   for(const xy of next.group.points){
    L.circleMarker(toPoint(...xy),{renderer:canvas,interactive:false,radius:next.group.points.length>65?2.4:3.5,
     weight:1,color:'#fff',opacity:.95,fillColor:'#174E53',fillOpacity:.9,className:'areaPoint'}).addTo(dots);
   }
  }
  function paint(groups,z,key,hover){
   const animate=!reduced&&zoom!=null&&Math.abs(z-zoom)>.02&&Math.abs(z-zoom)<2.3&&groups.length<90;
   const previous=new Map(),moves=[];
   cancelAnimationFrame(frame);ghosts.clearLayers();
   if(animate)for(const shape of shapes.values())for(const a of shape.group.list)previous.set(idOf(a),shape);
   zoom=z;last=null;selected=key;
   shapes.clear();polygons.clearLayers();dots.clearLayers();
   for(const group of groups){
    if(!group.points?.length)continue;
    const multi=group.points.length>1;
    const base={color:'#416F70',opacity:mode==='ads'?(multi?.52:.38):Plan.isPlan()?.14:.3,weight:multi?1.25:1.1,
     fillColor:'#559C8E',fillOpacity:mode==='ads'?(multi?.135:.12):Plan.isPlan()?.012:.065};
    const ring=outline(group,z),boundary=ring.map(xy=>toPoint(...xy));
    const polygon=L.polygon(boundary,{...base,interactive:false,renderer:canvas,smoothFactor:.4,lineJoin:'round',
     dashArray:group.area?'4 4':null,className:'adFootprint'}).addTo(polygons);
    shapes.set(group.key,{group,base,polygon,ring});
    if(!animate)continue;
    const old=[...new Set(group.list.map(a=>previous.get(idOf(a))).filter(Boolean))];
    if(!old.length||old.length===1&&old[0].group.key===group.key)continue;
    const to=sample(ring);
    for(const [i,parent] of old.entries()){
     const sprite=i?L.polygon([], {...base,renderer:canvas,interactive:false,smoothFactor:1}).addTo(ghosts):polygon;
     moves.push({sprite,from:sample(parent.ring),to,boundary,ghost:i>0,base});
    }
    const marker=tipSet.get(group.key)?.marker.getElement()?.querySelector('.bubble');
    if(marker?.animate){
     const src=map.latLngToContainerPoint(old[0].group.ll),dst=map.latLngToContainerPoint(group.ll);
     const delta=src.subtract(dst),k=Math.min(1,110/Math.max(1,Math.hypot(delta.x,delta.y)));
     marker.animate([{translate:delta.x*k+'px '+delta.y*k+'px',opacity:.4},{translate:'0 0',opacity:1}],{duration:300,easing:'cubic-bezier(.2,.7,.2,1)'});
    }
   }
   focus(hover);
   if(moves.length){
    const begin=performance.now();
    function update(now){
     const f=Math.min(1,(now-begin)/300),t=1-(1-f)**3;
     for(const {sprite,from,to,boundary,ghost,base} of moves){
      if(ghost)sprite.setStyle({opacity:base.opacity*(1-t),fillOpacity:base.fillOpacity*(1-t)});
      sprite.setLatLngs(f===1?boundary:from.map(([x,y],i)=>toPoint(x+(to[i][0]-x)*t,y+(to[i][1]-y)*t)));
     }
     if(f<1)frame=requestAnimationFrame(update);else ghosts.clearLayers();
    }
    update(begin);
   }
  }
  return {paint,focus};
 }
 return {groups,outline,renderer,sample};
})();
