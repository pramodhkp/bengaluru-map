// The map reads the same fixed, locally packaged geometry on every visit.
const base14 = L.point(11714*256,7596*256);
const fields=new Map(), pending=new Set();
let names,queued=0;
const relief=new Image();
relief.src='/bengaluru-map/map/city.webp';
async function unpack(path){
  return readPackedAsset(await fetch(path));
}
async function readPackedAsset(r){
  if(!r.ok)throw new Error('Missing map resource');
  const bytes=new Uint8Array(await r.arrayBuffer());
  if(bytes[0]!==31||bytes[1]!==139)return JSON.parse(new TextDecoder().decode(bytes));
  const input=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(input).json();
}
const mapRead=path=>path.startsWith('wide-')||['labels','region'].includes(path)
 ?unpack('/bengaluru-map/map/'+path+'.bin'):fetch('/bengaluru-map/map/'+path+'.json').then(r=>r.json());
const bootAtlas=Promise.all(['region','labels'].map(name=>mapRead(name).then(d=>name==='labels'?(names=d):fields.set(name,d))));
const toPoint=(x,y)=>[Math.atan(Math.sinh(Math.PI*(1-2*(7596+y/4096)/16384)))*180/Math.PI,(11714+x/4096)*360/16384-180];
const toWorld=(lat,lon)=>[(16384*(lon+180)/360-11714)*4096,(8192*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)-7596)*4096];
const bucket=(x,y)=>x+'-'+y;

function requestBlock(name,redraw){
 if(fields.has(name)||pending.has(name))return;
 pending.add(name);
 mapRead(name).then(block=>{fields.set(name,block);pending.delete(name);redraw()}).catch(()=>pending.delete(name));
}
const roadOrder=['track','path','service','minor','tertiary','secondary','primary','trunk','motorway'];
const roads={ // Stroke widths at z14, edge and centre colour.
 track:[1,'#E4E2DD','#fcfaf6'],path:[1,'#d6d7d0','#fdfcf9'],service:[1.5,'#dddeda','#fff'],
 minor:[2.6,'#dcdedb','#fff'],tertiary:[4,'#d5d8d8','#fff'],secondary:[5.4,'#d0d6da','#fff'],
 primary:[6.1,'#D8D5C8','#FFFBF1'],trunk:[7.3,'#DECFB2','#FFF6DD'],motorway:[7.5,'#DFCFB0','#FFF5DA']};
const land=[
 ['housing','#EAE9E4'],['industry','#E6E5E2'],['market','#F0EBE3'],['education','#E5E6E6'],['health','#EBE5E2'],['railLand','#e5e5e6'],
 ['farm','#E2E9D9'],['grove','#DCE8D5'],['grass','#DCE9D9'],['marsh','#CEE3D7'],['woods','#CFDFCC'],['garden','#CBDCC7']
];
const styles={
 metro:[12.25,13,680,'#6C627E'],station:[13.25,13,600,'#506575'],bus:[15,12,550,'#387896'],
 lake:[13.3,13,550,'#49778B'],town:[10.4,16,670,'#465864'],suburb:[11.1,14.5,660,'#54636A'],village:[12.65,14,620,'#506169'],
 quarter:[13.6,13,570,'#667980'],neighbourhood:[13.7,13,560,'#5e747f'],hamlet:[14.2,13,550,'#64777a'],
 university:[13.75,13,560,'#606ea2'],park:[14.1,12.5,570,'#39785e'],hospital:[14.4,12.5,550,'#95666B'],
 college:[14.9,12,550,'#5b6991'],mall:[14.6,12,540,'#887294'],school:[15.85,12,520,'#606e96'],temple:[16,12,520,'#887160']
};
const roadMin={motorway:12.4,trunk:12.6,primary:13,secondary:13.35,tertiary:14.45,minor:16.15};
const iconKeys=new Set(['metro','station','university','college','school','bus','hospital','park','mall','temple']);
const pathBounds=new WeakMap();
function visiblePath(path,l,t,r,b) {
 if(!Array.isArray(path)||path.length<4||!Number.isFinite(path[0]))return false;
 let bb=pathBounds.get(path);
 if(!bb){
   let a=Infinity,c=Infinity,x=-Infinity,y=-Infinity;
   for(let j=0;j<path.length;j+=2){
    if(path[j]<a)a=path[j];if(path[j+1]<c)c=path[j+1];
    if(path[j]>x)x=path[j];if(path[j+1]>y)y=path[j+1]
   }
   bb=[a,c,x,y];pathBounds.set(path,bb);
 }
 return bb[0]<r&&bb[1]<b&&bb[2]>l&&bb[3]>t
}
const paintMap=L.Layer.extend({
 onAdd(m){
  const el=this.cv=L.DomUtil.create('canvas','atlas-canvas leaflet-zoom-animated',m.getPane('tilePane'));
  el.setAttribute('aria-hidden','true');
  this.update=this.draw.bind(this);
  this.request=()=>{if(!this.raf)this.raf=requestAnimationFrame(()=>{this.raf=0;this.draw()})};
  m.on('moveend resize zoomend viewreset',this.request);
  m.on('zoomanim',this.animate,this);
  m.on('zoom',e=>{
   if(e.pinch&&this.anchor&&!m._animatingZoom){
    this.animate({center:m.getCenter(),zoom:m.getZoom()});
   }
  });
  m.on('move',()=>{if(!m._animatingZoom&&m.getZoom()===this.z&&this.last&&this.last.distanceTo(m.project(m.getCenter()))>Math.max(75,Math.min(m.getSize().x,m.getSize().y)*.21))this.request()});
  relief.onload=this.request;
  document.fonts.ready.then(this.request);
  this.draw();
 },
 animate(e){
  L.DomUtil.setTransform(this.cv,this._map._latLngToNewLayerPoint(this.anchor,e.zoom,e.center).round(),this._map.getZoomScale(e.zoom,this.z))
 },
 draw(){
  const m=this._map;if(!m||m._animatingZoom)return;
  const z=this.z=m.getZoom(),size=m.getSize(),pad= Math.min(185,Math.max(85,Math.round(Math.min(size.x,size.y)*.2)));
  const W=size.x+2*pad,H=size.y+2*pad;
  const scale=Math.pow(2,z-14),k=scale/16,dp=Math.min(2,window.devicePixelRatio||1,Math.max(1,4200/Math.max(W,H)));
  const corner=m.containerPointToLayerPoint([-pad,-pad]),origin=corner.add(m.getPixelOrigin());
  this.last=m.project(m.getCenter());
  this.anchor=m.layerPointToLatLng(corner);
  const cv=this.cv;
  L.DomUtil.setPosition(cv,corner);
  if(cv.width!==Math.round(W*dp)||cv.height!==Math.round(H*dp)){
    cv.width=Math.round(W*dp);cv.height=Math.round(H*dp);
    cv.style.width=W+'px';cv.style.height=H+'px';
  }
  const g=cv.getContext('2d',{alpha:false});
  const sx=base14.x*scale-origin.x,sy=base14.y*scale-origin.y;
  const X=x=>x*k+sx,Y=y=>y*k+sy;
  const x0=Math.floor(-sx/(k*8192)),x1=Math.floor((W-sx)/(k*8192)),y0=Math.floor(-sy/(k*8192)),y1=Math.floor((H-sy)/(k*8192));
  g.setTransform(dp,0,0,dp,0,0);
  g.fillStyle='#F3F2EC';g.fillRect(0,0,W,H);
  const fine=[],loaded=[];
  let needsRegion=z<12.5||x0< -2||y0< -5||x1>11||y1>5;
  if(z>=12.5)for(let x=Math.max(-2,x0);x<=Math.min(11,x1);x++)for(let y=Math.max(-5,y0);y<=Math.min(5,y1);y++){
    const core=x>=0&&x<4&&y>=0&&y<4;
    const key=(core?'':'wide-')+bucket(x,y);
    requestBlock(key,this.request);
    if(fields.has(key)){fine.push(fields.get(key));loaded.push([x,y])}else needsRegion=true;
    if(core&&z>=15.55){requestBlock('blocks-'+key,this.request);if(fields.has('blocks-'+key))fine.push(fields.get('blocks-'+key))}
  }
  const visible=(x,y,buf=0)=>x>=-buf&&x<W+buf&&y>=-buf&&y<H+buf;
  const drawLine=(path)=>{
    if(!path.length)return;
    g.moveTo(X(path[0]),Y(path[1]));
    for(let i=2;i<path.length;i+=2)g.lineTo(X(path[i]),Y(path[i+1]));
  };
  const terrain=this.terrain&&relief.naturalWidth;
  const scan=(p)=>visiblePath(p,(-sx-25)/k,(-sy-25)/k,(W-sx+25)/k,(H-sy+25)/k);
  const drawParts=parts=>{
    function polygons(name,col){
      g.fillStyle=col;
      for(const b of parts)for(const poly of b[name]||[]){
        if(!scan(poly[0]))continue;
        g.beginPath();for(const ring of poly){drawLine(ring);g.closePath()}g.fill('evenodd');
      }
    }
    function stroke(name,col,w,dash=null){
      if(w<=.18)return;
      g.beginPath();g.lineWidth=w;g.strokeStyle=col;
      if(dash)g.setLineDash(dash);
      let count=0;
      for(const b of parts)for(const line of b[name]||[]){
        if(!scan(line))continue;
        drawLine(line);count+=line.length;
        if(count>5200){g.stroke();g.beginPath();count=0}
      }
      g.stroke();if(dash)g.setLineDash([]);
    }
    if(!['land','bda','diff'].includes(mode))for(const [key,color] of land)polygons(key,color);
    else {g.fillStyle='#eff0ec';g.fillRect(0,0,W,H)}
    if(terrain&&parts.length){
      g.globalAlpha=.91;
      g.drawImage(relief,X(-2*8192),Y(-5*8192),14*8192*k,11*8192*k);g.globalAlpha=1;
    }
    if(z>=15.55&&mode!=='bda'&&mode!=='diff')polygons('build',terrain?'#d3d5c5':'#d8dcdf');
    if(mode==='bda'||mode==='diff')Plan.drawGrid({g,x0,x1,y0,y1,k,X,Y});
    else {polygons('water','#B8D6E0');polygons('pool','#B8D6E0')}
    if(mode==='land'||mode==='heat')Surfaces.draw({g,scan,drawLine,x0,x1,y0,y1,k,X,Y});
    g.lineCap='round';g.lineJoin='round';
    if(mode!=='bda'&&mode!=='diff')stroke('river','#B8D6E0',Math.max(1.9,2.6*scale**.85));
    if(mode!=='bda'&&mode!=='diff')stroke('creek','#B8D6E0',Math.min(6,.9*scale**.69));
    const rw=Math.max(.34,scale**.68),outline=Math.min(2,.9*scale**.45);
    function pass(keys){
     for(const top of [false,true])for(const name of keys){
       const [w,rim,fill]=roads[name];
       if(z<13.65&&['track','path','service'].includes(name))continue;
       if(z<14.5&&name==='path')continue;
       stroke(name,top?(mode==='connect'&&['primary','motorway','trunk'].includes(name)?'#D9B476':fill):rim,Math.min(50,w*rw)+(top?0:outline*1.8),name==='path'?[3,3]:null);
     }
    }
    g.globalAlpha=terrain?.53:mode==='bda'||mode==='diff'?.4:mode==='land'||mode==='heat'?.64:1;
    pass(roadOrder.slice(0,4));
    pass(roadOrder.slice(4,7));
    g.globalAlpha=terrain?.8:mode==='bda'||mode==='diff'?.48:1;
    stroke('rail','#afb5bc',Math.max(2,2.5*rw**.7));
    g.lineCap='butt';stroke('rail','#fff',Math.max(1,1.25*rw**.7),[4,4]);g.lineCap='round';
    pass(roadOrder.slice(7));
    stroke('transit','#f6f3f7',Math.min(9,4.4*rw**.4));
    stroke('transit','#A593AC',Math.min(6,2.6*rw**.4));
  };
  if(needsRegion){
    requestBlock('region',this.request);
    if(fields.has('region')){
     g.save();g.beginPath();g.rect(0,0,W,H);
     for(const [x,y]of loaded)g.rect(X(x*8192),Y(y*8192),8192*k,8192*k);
     g.clip('evenodd');drawParts([fields.get('region')]);g.restore();
    }
  }
  if(fine.length){
   g.save();g.beginPath();
   for(const [x,y]of loaded)g.rect(X(x*8192),Y(y*8192),8192*k+.4,8192*k+.4);
   g.clip();drawParts(fine);g.restore();
  }
  if(!names)return;
  Lens.tint({g,z,k,X,Y,visible,scan,drawLine});
  const taken=(this.avoid||[]).map(b=>[b[0]+pad,b[1]+pad,b[2]+pad,b[3]+pad]);
  const used=[];
  const onScreen=names.labels.filter(l=>visible(X(l[1]),Y(l[2]),100));
  const overlaps=([x,y,r,b])=>taken.some(([a,c,d,e])=>x<d&&r>a&&y<e&&b>c);
  const font=(sz,weight)=>g.font=weight+' '+sz+'px Inter,Arial,sans-serif';
  function stamp(t,x,y,c,outline=3){
    g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=outline;g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y);
  }
  function glyph(key,x,y,c){
    const sub=key==='metro'||key==='station';
    const r=sub?8:6.8;
    g.beginPath();g.fillStyle=c;g.strokeStyle='white';g.lineWidth=1.8;
    if(sub)g.roundRect(x-r,y-r,2*r,2*r,4);else g.arc(x,y,r,0,2*Math.PI);
    g.fill();g.stroke();
    g.fillStyle='#fff';g.textAlign='center';
    if(key==='metro'||key==='hospital'||key==='park'){
      font(key==='hospital'?14:10,790);g.fillText(key==='metro'?'M':key==='hospital'?'+':'♣',x,y+.4)
    }else if(key==='station'||key==='bus'){
      g.fillRect(x-4,y-5,8,8);g.fillStyle=c;g.fillRect(x-2.5,y-3,5,2);g.fillStyle='#fff';
      for(const v of [-2,2])g.fillRect(x+v-1,y+4,2,1)
    }else{
      g.beginPath();g.moveTo(x-5,y-1);g.lineTo(x,y-3.5);g.lineTo(x+5,y-1);g.lineTo(x,y+1.5);g.fill();
      g.fillRect(x-2.7,y+1,5.4,2)
    }
  }
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  function label(l){
    let [cls,px,py,nm]=l; if(z<12.5&&cls==='suburb'&&nm.length>20)return;
    if(mode==="connect"&&(cls==="bus"||cls==="metro"&&z<13.0))return;
    const st=styles[cls];if(!st||z<st[0])return;
    const x=X(px),y=Y(py);
    if(!visible(x,y,90))return;
    if(nm.length>42&&z<15.5)return;
    if(cls==='lake'&&nm.length>21&&z<14.3)return;
    const sub=cls==='metro'||cls==='station';
    const key=cls==='metro'?'metro'+nm:nm;
    const big=cls==='town'||cls==='suburb';
    const radius=big?200:cls==='neighbourhood'?102:125;
    if(used.some(([s,b,c])=>s===key&&Math.hypot(x-b,y-c)<radius))return;
    const sz=st[1]+Math.min(2,Math.max(0,(z-14)*.8))+(nm==='Bengaluru'&&big?2.4:0);
    font(sz,st[2]);
    const isIcon=iconKeys.has(cls);
    const labelName=cls==='station'&&!/station/i.test(nm)?nm+' Station':nm==='Nadaprabhu Kempegowda Layout'?'Kempegowda Layout':nm;
    let lines=[big&&labelName!=='Bengaluru'&&z>=13?labelName.toUpperCase():labelName];
    if(labelName.length>17&&labelName.includes(' ')){
      const words=labelName.split(' ');
      let j=1;
      for(let i=2;i<words.length;i++)if(Math.abs(words.slice(0,i).join(' ').length-labelName.length/2)<Math.abs(words.slice(0,j).join(' ').length-labelName.length/2))j=i;
      lines=[words.slice(0,j).join(' '),words.slice(j).join(' ')];
    }
    const w=Math.max(...lines.map(s=>g.measureText(s).width)),h=(sz+2)*lines.length;
    const dx=w/2+13,dy=h/2+10;
    const choices=isIcon?[[dx,0],[-dx,0],[0,-dy],[0,dy]]:big?[[0,0],[0,23],[0,-24],[36,14],[-38,-11],[0,-48],[0,48],[57,-36],[-57,36],[69,0],[-69,0]]:[[0,0]];
    const symbol=[x-9,y-9,x+9,y+9];
    if(isIcon&&overlaps(symbol))return;
    for(const [ox,oy] of choices){
      const tx=x+ox,ty=y+oy,rect=[tx-w/2-6,ty-h/2-4,tx+w/2+6,ty+h/2+4];
      if(overlaps(rect))continue;
      taken.push(rect);
      if(isIcon){glyph(cls,x,y,st[3]);taken.push(symbol)}
      font(sz,st[2]);
      for(let i=0;i<lines.length;i++)stamp(lines[i],tx,ty+(i-(lines.length-1)/2)*(sz+2),st[3],big?4.2:3.1);
      used.push([key,x,y]);return;
    }
    if(sub){glyph(cls,x,y,st[3]);taken.push(symbol)}
  }
  const streetLabels=(major)=>{
   for(let [cl,n,line,len] of names.roads){
    if(!scan(line)||(['trunk','motorway','primary','secondary'].includes(cl)!==major)||z<roadMin[cl]||len*k<58)continue;
    const sz=major?12:11.5;
    font(sz,major?570:510);
    const width=g.measureText(n).width;
    if(len*k<width*1.15)continue;
    let best=null,score=0;
    for(let j=2;j<line.length;j+=2){
     const x0=X(line[j-2]),x1=X(line[j]),y0=Y(line[j-1]),y1=Y(line[j+1]);
     const x=(x0+x1)/2,y=(y0+y1)/2;
     if(!visible(x,y)||used.some(([s,a,b])=>s===n&&Math.hypot(x-a,y-b)<370))continue;
     const d=Math.hypot(x1-x0,y1-y0);
     if(d<Math.min(18,width/4)||d<score)continue;
     let a=Math.atan2(y1-y0,x1-x0);if(Math.abs(a)>Math.PI/2)a+=Math.PI;
     const w=Math.abs(Math.cos(a))*width/2+6,h=Math.abs(Math.sin(a))*width/2+9;
     const rect=[x-w,y-h,x+w,y+h];
     if(!overlaps(rect)){best=[x,y,a,rect];score=d}
    }
    if(!best)continue;
    const [x,y,a,b]=best;taken.push(b);used.push([n,x,y]);g.save();g.translate(x,y);g.rotate(a);stamp(n,0,0,['trunk','motorway'].includes(cl)?'#846134':'#63727a',3.2);g.restore();
   }
  };
  for(const t of onScreen)if(['town','suburb'].includes(t[0])&&['Bengaluru','Whitefield','Kengeri','Rajarajeshwari Nagar','Jayanagar','Basavanagudi','Banashankari','Indiranagar','Koramangala','Yelahanka','Hebbal','Electronic City','JP Nagar','HSR Layout','Vijayanagar','Uttarahalli'].includes(t[3]))label(t);
  for(const list of [['metro','station'],['town','suburb','village']])for(const key of list)for(const t of onScreen)if(t[0]===key)label(t);
  if(mode==='roads'||mode==='widen'||mode==='gba')Plan.drawRoads({g,z,k,X,Y,scan,visible,drawLine,overlaps,taken});
  streetLabels(true);
  for(const key of ['lake','university','hospital','quarter','neighbourhood','park','hamlet','bus','college','mall','school','temple'])for(const l of onScreen)if(l[0]===key)label(l);
  streetLabels(false);
 }
});
