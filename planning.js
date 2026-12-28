'use strict';
// A cell is a sample of each map at the same location. A road width
// stays at its printed label. A widening record never inherits that width.
const Plan=(()=>{
 const zones=[
  ['No BDA reading','#e8eae7'],['Residential · main','#f2d292'],['Residential · mixed','#dba259'],
  ['Commercial · central','#47789c'],['Commercial · business','#85b2cf'],['Commercial axis','#55b8bd'],
  ['Industrial','#9675ab'],['High tech','#b9a5d8'],['Public & semi-public','#dc8b80'],
  ['State forest','#457d64'],['Valley','#76bc9b'],['Lake or tank','#65bddc'],['Parks & open space','#a4c97d'],
  ['Public utilities','#bd9394'],['Agricultural','#bedbc1'],['Transport','#85919c'],['Unclassified','#ccd0cf']
 ];
 const osm=['No mapped use','Residential','Farms & orchards','Grass & open space','Woodland','Education & health',
   'Commercial & retail','Industrial','Rail land','Conservation tag','Wetland','Water','','','','Overlapping uses'];
 // These are associations between broad classes, never legal compliance tests.
 const similar=[[],[1],[1,6],[6],[6],[6],[7],[7],[5],[4],[10],[11],[3],[],[2],[8],[]];
 const changed='#b45e43',aligned='#77a99b';
 const status=(z,o)=>!z||z===16||!o||o===15||o===9||o===10&&z!==10?0:similar[z].includes(o)?1:2;
 const roadNames=['','Minor urban road','Major urban road','Primary urban road','Ring road'];
 const roadInk=['','#9985a6','#81648a','#65527f','#48365e'];
 const traceInk=['#696e8e','#b26b35','#206f72','#206f72','#206f72'];
 const category=['BBMP archive','Budget proposal','BBMP notice','BBMP notice','BBMP notice'];
 const sources=[
  ['BBMP · archived TDR list','https://dl.bbmpgov.in/download/engineering/TDR-buying.pdf'],
  ['Bengaluru West budget · 2026–27, item 19','https://data.opencity.in/dataset/6442ea62-7f2d-49c2-9de1-320d6a5c1de1/resource/bc083c80-83d9-43d7-aab3-a641544ae436/download/english-bwcc-budget-speech-print-final.pdf#page=10'],
  ['BBMP notice · 16 Feb 2013','https://site.bbmp.gov.in/documents/EE-RI-RRN-PR-445.pdf'],
  ['BBMP notice · 15 Jul 2024','https://bbmp.gov.in/ucc_file/Raithra%20santhe%20main%20Road.pdf'],
  ['BBMP notice · 15 Mar 2024','https://bbmp.gov.in/ucc_file/Bannerghatta%20main%20road%20at%20Kalena%20Agrahara-192-204%20Road.pdf']
 ];
 const master='https://www.dtcp.gov.in/sites/dtcp.gov.in/files/PDF/Master_Plans/Master%20Plan/BDA%20MP.pdf';
 const pdf=page=>link(master+(page?'#page='+page:''),page?'BDA RMP 2015 · sheet '+page+' of 77':'BDA RMP 2015 · 77 sheets (188 MB)');
 const modes={bda:'BDA zoning',diff:'Use differences',roads:'BDA roads · 2015',gba:'GBA roads · 2026',widen:'Road widening'};
 const isPlan=(key=mode)=>Object.hasOwn(modes,key);
 const kind=key=>key==='diff'?'bda':key;
 const db={},jobs={},errors=new Set();
 const palette=(hex,alpha)=>parseInt(hex.slice(1,3),16)|(parseInt(hex.slice(3,5),16)<<8)|(parseInt(hex.slice(5,7),16)<<16)|(alpha<<24);
 const samples=new Uint32Array(512),match=new Uint32Array(512);
 for(let x=0;x<512;x++){
  const z=x&31,v=status(z>16?0:z,x>>5);
  if(zones[z]&&z)samples[x]=palette(zones[z][1],222);
  match[x]=v===1?palette(aligned,173):v===2?palette(changed,226):0;
 }
 const keyOf=(x,y)=>Math.floor(x/8192)+'/'+Math.floor(y/8192);
 function decode(bytes){
  const data=new Uint32Array(bytes),out=new Map();
  let i=0;
  while(i<data.length){
   const x=data[i++]|0,y=data[i++]|0,n=data[i++];
   if(!n||n>1048576||i+n>data.length)throw Error('Invalid tile');
   const runs=data.subarray(i,i+n),end=new Uint32Array(n);
   let k=0;for(let j=0;j<n;j++){k+=1+(runs[j]>>>16);end[j]=k}
   if(k!==1048576)throw Error('Short tile');
   out.set(x+'/'+y,{runs,end,x,y});i+=n;
  }
  if(out.size!==82)throw Error('Incomplete plan');
  return out;
 }
 function value(x,y,tiles=db.bda){
  const tile=tiles?.get(keyOf(x,y));if(!tile)return 0;
  const {runs,end}=tile;
  const idx=(Math.floor(y/8)-tile.y*1024)*1024+Math.floor(x/8)-tile.x*1024;
  let a=0,b=end.length-1;
  while(a<b){let m=(a+b)>>>1;if(idx<end[m])b=m;else a=m+1}
  return runs[a]&65535;
 }
 const cell=(x,y)=>{
  const val=value(x,y),z=val&31,o=(val>>5)&15;
  return {z,o,page:val>>>9,comparison:status(z,o)};
 };
 function indexRoads(data){
  const bins=new Map(),marks=new Map(),size=1024;
  function bin(table,a,b,item){
   const key=a+'/'+b;
   if(!table.has(key))table.set(key,[]);
   table.get(key).push(item);
  }
  for(const item of data.tracks){
   const p=item[2];let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
   for(let j=0;j<p.length;j+=2){l=Math.min(l,p[j]);r=Math.max(r,p[j]);t=Math.min(t,p[j+1]);b=Math.max(b,p[j+1])}
   for(let x=Math.floor(l/size);x<=Math.floor(r/size);x++)for(let y=Math.floor(t/size);y<=Math.floor(b/size);y++)bin(bins,x,y,item);
  }
  for(const item of data.widths)bin(marks,Math.floor(item[2]/size),Math.floor(item[3]/size),item);
  return {...data,bins,marks};
 }
 async function loadZones(){
  const r=await fetch('/bengaluru-map/plan/zones.bin');if(!r.ok)throw Error('BDA grid unavailable');
  const buffer=await r.arrayBuffer(),head=new Uint8Array(buffer);
  return decode(head[0]===31&&head[1]===139?await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():buffer);
 }
 const waiting=k=>errors.has(kind(k))?'Map data unavailable':'Loading '+modes[k]+'…';
 function ensure(key){
  const k=kind(key);
  if(db[k])return Promise.resolve(db[k]);
  if(jobs[k])return jobs[k];
  errors.delete(k);
  jobs[k]=(k==='bda'?loadZones():(k==='roads'||k==='gba')?unpack('/bengaluru-map/plan/'+k+'.bin').then(indexRoads):
    fetch('/bengaluru-map/plan/widening.json').then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}))
    .then(v=>(db[k]=v)).catch(()=>{errors.add(k)}).finally(()=>{
     delete jobs[k];
     if(mode==='gba'&&k==='roads')atlas.request();
     if(isPlan()&&kind(mode)===k){
      atlas.request();
      const live=$('planStatus');if(live)live.textContent=db[k]?keyLabel(mode):'Retry loading';
      const focus=hovered&&selection.find(g=>g.key===hovered.dataset.coverage);
      const tip=$('preview').querySelector('.contextFact span');
      if(tip&&focus)tip.textContent=fact(focus,mode);
      const info=$('detail').querySelector('.layerSummary span');
      if(info&&shownAd)info.textContent=fact({primary:shownAd,list:[shownAd],ll:[shownAd.lat,shownAd.lon],unplaced:!shownAd.lat},mode);
      else if(info&&active?.list)info.textContent=fact(active,mode);
     }
    });
  return jobs[k];
 }
 const metres=y=>.597164*Math.cos(toPoint(0,y)[0]*Math.PI/180);
 const distanceLabel=d=>d<25?'within 25 m':d>=975?'about '+num(Math.round(d/100)/10,1)+' km away':'about '+num(Math.round(d/25)*25)+' m away';
 function toLine(x,y,p){
  let ds=Infinity;
  for(let j=2;j<p.length;j+=2){
   const a=p[j-2],b=p[j-1],u=p[j]-a,v=p[j+1]-b;
   const s=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
   ds=Math.min(ds,(x-a-s*u)**2+(y-b-s*v)**2);
  }
  return Math.sqrt(ds);
 }
 function nearRoad(x,y){
  let line,width,d=Infinity,dw=Infinity;
  if(!db.roads)return {};
  const a=Math.floor(x/1024),b=Math.floor(y/1024);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const k=i+'/'+j;
   for(const item of db.roads.bins.get(k)||[]){
    const dist=toLine(x,y,item[2]);
    if(dist<d){line=item;d=dist}
   }
   for(const item of db.roads.marks.get(k)||[]){
    const dist=Math.hypot(x-item[2],y-item[3]);
    if(dist<dw){width=item;dw=dist}
   }
  }
  const m=metres(y);
  return {line:d*m<=500?line:null,d:d*m,width:dw*m<=300?width:null,dw:dw*m};
 }
 function nearby(x,y,limit=1200){
  const m=metres(y),list=[];
  for(const item of db.widen||[]){
   if(!item.anchor)continue;
   let d=Math.hypot(x-item.anchor[0],y-item.anchor[1]);
   for(const p of item.paths)d=Math.min(d,toLine(x,y,p));
   if(d*m<=limit)list.push({item,d:d*m});
  }
  return list.sort((a,b)=>a.d-b.d);
 }
 function fact(g,k){
  if(g.unplaced||!g.ll)return 'No mapped location';
  if(!db[kind(k)])return waiting(k);
  const many=g.points?.length>1,prefix=many?'Group centre · ':'';
  if(!many&&(fuzzy(g.primary)||g.primary.pinWarning))return 'Approximate pin · tap the map to check a location';
  const [x,y]=toWorld(...g.ll);
  if(k==='gba')return prefix+gbaText(readGba(x,y));
  if(k==='roads'){
   const {line,d}=nearRoad(x,y);
   return prefix+(line?'Plan line '+distanceLabel(d):'No plan line within 500 m');
  }
  if(k==='widen'){
   const rec=nearby(x,y,1000)[0];
   return prefix+(rec?rec.item.title+' · '+category[rec.item.source]:'No mapped record within 1 km');
  }
  const pts=many?g.points:[[x,y]],found=new Map();
  let both=0,diff=0;
  for(const p of pts){
   const {z,comparison}=cell(...p);
   if(z)found.set(z,(found.get(z)||0)+1);
   if(comparison)both++;if(comparison===2)diff++;
  }
  if(k==='diff'){
   if(!both)return 'Insufficient comparable coverage';
   if(many)return diff+' differences at '+both+' comparable locations';
   const {z,o}=cell(x,y);
   return (diff?'Different':'Similar')+' · BDA '+zones[z][0]+' / mapped '+osm[o];
  }
  const best=[...found].sort((a,b)=>b[1]-a[1])[0];
  return best?'BDA · '+zones[best[0]][0]+(many?' at '+best[1]+' of '+pts.length+' locations':' · RMP 2015'):'No BDA reading';
 }

 // Bounded cache of rendered tiles. Low zoom never creates full-size city canvases.
 const cache=new Map();
 let cachedPixels=0;
 function imageTile(tile,step,k){
  const id=[k,tile.x,tile.y,step].join(':');
  if(cache.has(id)){
   const img=cache.get(id);cache.delete(id);cache.set(id,img);return img;
  }
  const dim=1024/step,cv=document.createElement('canvas');
  cv.width=cv.height=dim;
  const ctx=cv.getContext('2d'),im=ctx.createImageData(dim,dim),pixels=new Uint32Array(im.data.buffer);
  const {runs,end}=tile,lut=k==='bda'?samples:match;
  let ix=0,at=0;
  if(step===1){
   for(let j=0;j<runs.length;j++){const c=lut[runs[j]&511];if(c)pixels.fill(c,at,end[j]);at=end[j]}
  }else{
   for(let row=step/2;row<1024;row+=step){
    for(let col=step/2;col<1024;col+=step){
     const cellId=row*1024+col;
     while(end[ix]<=cellId)ix++;
     pixels[at++]=lut[runs[ix]&511];
    }
   }
  }
  ctx.putImageData(im,0,0);cache.set(id,cv);cachedPixels+=dim*dim;
  while(cachedPixels>10600000){
   const [key,img]=cache.entries().next().value;cachedPixels-=img.width**2;cache.delete(key);img.width=1;img.height=1;
  }
  return cv;
 }
 function drawGrid({g,x0,x1,y0,y1,k,X,Y}){
  if(!db.bda)return;
  const step=k<.028?4:k<.06?2:1;
  g.save();g.imageSmoothingEnabled=k<.135;g.imageSmoothingQuality='medium';
  for(let i=Math.max(-1,x0);i<=Math.min(10,x1);i++)for(let j=Math.max(-5,y0);j<=Math.min(5,y1);j++){
   const tile=db.bda.get(i+'/'+j);if(!tile)continue;
   const x=X(i*8192),y=Y(j*8192);
   g.drawImage(imageTile(tile,step,mode),x,y,k*8192+.25,k*8192+.25);
  }
  g.restore();
 }
 let hits=[];
 // Published GBA symbols are proposal evidence, independent of the municipal register.
 const inkGba=['','#18736b','#894d78','#537693'],nameGba=['','New proposal','Possible realignment','Near a 2015 road'];
 const widerInk='#9d4b2d',corp=['East I','East II','North I','North II','West I','West II','South I','Central','South II'];
 const portal='https://updates.bbmp.gov.in/public';
 const gazette='https://updates.bbmp.gov.in/v1/api/file/545332106240-GO%20Order%20Gazette.pdf';
 let baseline=true;
 const gbaSource=n=>{
  const [book,page]=db.gba.sheets[n];
  return link(db.gba.books[book]+'#page='+page,'GBA · '+corp[book]+' · PDF page '+page);
 };
 const rounded=d=>d<50?'within 50 m':'about '+Math.round(d/50)*50+' m away';
 const isLarger=w=>w?.length===9;
 const maxWarn=150;
 function readGba(x,y){
  if(!db.gba)return {};
  const {bins,marks,coverage}=db.gba,m=metres(y),a=Math.floor(x/1024),b=Math.floor(y/1024);
  let line,mark,increase,d=501,dw=301,di=301;
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const id=i+'/'+j;
   for(const t of bins.get(id)||[]){
    const dist=toLine(x,y,t[2])*m;
    if(dist<=500&&dist<d){line=t;d=dist}
   }
   for(const w of marks.get(id)||[]){
    const dist=Math.hypot(w[2]-x,w[3]-y)*m;
    if(dist<=300&&dist<dw){mark=w;dw=dist}
    if(isLarger(w)&&dist<=300&&dist<di){increase=w;di=dist}
   }
  }
  const covered=coverage.some(r=>Surfaces.contains(r,x,y));
  return {line,d,mark,dw,increase,di,covered};
 }
 const signal=t=>!t.line&&!t.mark?'':t.di<=maxWarn?'Possible width increase '+rounded(t.di):
  t.d<=maxWarn?(t.line[0]===3?'GBA proposal':nameGba[t.line[0]])+' '+rounded(t.d):
  t.dw<=maxWarn?'Proposed width marked '+rounded(t.dw):'';
 function gbaText(t){
  return signal(t)||(!t.covered?'Outside estimated GBA coverage':t.line?'GBA line '+rounded(t.d):t.mark?'Width symbol '+rounded(t.dw):'No traced line within 500 m · partial data');
 }
 const eligibility=a=>a.lat&&a.lon&&!fuzzy(a)&&!a.pinWarning;
 function warn(a){
  if(!eligibility(a)||mode==='gba')return '';
  return '<div data-gba-alert aria-live="polite" hidden></div>';
 }
 function bindWarning(){
  const el=$('detail').querySelector('[data-gba-alert]'),ad=shownAd;
  if(!el||!ad||!eligibility(ad))return;
  ensure('gba').then(()=>{
   if(!el.isConnected||ad!==shownAd)return;
   if(!db.gba){el.hidden=false;el.innerHTML=note('GBA proposal check unavailable. Open GBA roads to retry.');return}
   const t=readGba(...toWorld(ad.lat,ad.lon));
   if(!signal(t))return;
   el.hidden=false;
   el.innerHTML='<button type="button" class="gbaAlert" data-plan="gba">'+icon('streets')+
    '<span><b>GBA 2026 · Check this pin</b><span>'+esc(signal(t))+'</span><small>Open proposal and source sheets</small></span></button>';
  });
 }
 function drawGba({g,z,k,X,Y,scan,visible,drawLine,overlaps,taken}){
  hits=[];if(!db.gba)return;
  g.save();g.lineCap='round';g.lineJoin='round';
  const lw=Math.max(1.4,Math.min(5,2.9*2**((z-14)*.24)));
  g.beginPath();
  for(const shape of db.gba.coverage){drawLine(shape);g.closePath()}
  g.strokeStyle='#738982';g.setLineDash([3,6]);g.lineWidth=1.35;g.stroke();g.setLineDash([]);
  if(baseline&&db.roads){
   g.beginPath();
   for(const [pen,,p] of db.roads.tracks)if((z>12||pen>1)&&scan(p))drawLine(p);
   g.lineWidth=Math.max(1,lw*.55);g.strokeStyle='#695e7f';g.globalAlpha=.58;g.setLineDash([6,5]);g.stroke();g.setLineDash([]);g.globalAlpha=1;
  }
  const sets=[[],[],[],[]];
  for(const [v,,p] of db.gba.tracks)if(scan(p))sets[v].push(p);
  for(const v of [3,1,2]){
   g.beginPath();
   for(const p of sets[v])drawLine(p);
   g.lineWidth=lw+(v===2?4:2);g.strokeStyle='rgba(255,255,255,.84)';g.stroke();
   g.lineWidth=lw+(v===2?2:0);g.strokeStyle=inkGba[v];g.stroke();
  }
  g.font='650 12px Inter,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(const w of db.gba.widths){
   const [n,,u,v,old]=w,x=X(u),y=Y(v),raised=isLarger(w);
   if(!visible(x,y,12)||!raised&&z<13.5)continue;
   const title=(raised?old+' → ':'')+n+' m',c=raised?widerInk:'#285e64';
   const half=Math.ceil(g.measureText(title).width/2)+7,box=[x-half-5,y-16,x+half+5,y+16];
   if(z>=(raised?12.65:14.05)&&!overlaps(box)){
    g.beginPath();g.roundRect(x-half,y-11,half*2,22,7);
    g.lineWidth=3;g.strokeStyle='#ffffffea';g.stroke();g.fillStyle=raised?c:'#fff';g.fill();
    g.lineWidth=1.3;g.strokeStyle=c;g.stroke();g.fillStyle=raised?'#fff':c;g.fillText(title,x,y+.5);
    hits.push({pt:[u,v],w:half+3,h:14,ctx:w});taken.push(box);
   }else if(!overlaps([x-5,y-5,x+5,y+5])){
    g.beginPath();g.arc(x,y,raised?4.6:2.8,0,2*Math.PI);
    g.fillStyle=c;g.fill();g.lineWidth=1.65;g.strokeStyle='white';g.stroke();
    hits.push({pt:[u,v],w:10,h:10,ctx:w});
   }
  }
  g.restore();
 }
 const gbaCaution='The October 2026 maps were published for consultation. Map offsets, missed lines and approximate pins can change this reading. Verify the survey boundary and any later notice before relying on it.';
 function pairCaption(w){
  const idx=db.gba.widths.indexOf(w),count=db.gba.widths.filter(isLarger).length;
  if(idx<0||idx>=count)return '';
  const col=idx%5,row=Math.floor(idx/5),rows=Math.ceil(count/5);
  return '<figure class="gbaPair"><div role="img" aria-label="Source excerpts of the BDA '+w[4]+' m and GBA '+w[0]+' m symbols" style="background-size:500% '+rows*100+'%;background-position:'+col*25+'% '+(row*100/Math.max(1,rows-1))+'%"></div><figcaption><span>BDA 2015 · '+w[4]+' m</span><span>GBA 2026 · '+w[0]+' m</span></figcaption></figure>';
 }
 function gbaHTML(x,y,picked){
  const t=readGba(x,y);
  const w=picked||(t.di<=maxWarn?t.increase:t.mark);
  const dist=w?Math.hypot(w[2]-x,w[3]-y)*metres(y):Infinity;
  const outside=!t.covered?note('Outside the estimated area covered by these sheets. Nearby symbols may be inside it. Gaps cannot rule out a proposal.'):'';
  const route=t.line?'<article class="planRecord" style="--inkRoad:'+inkGba[t.line[0]]+'"><div class="planTag">October 2026 · proposal</div><h3>'+nameGba[t.line[0]]+'</h3><p class="copy">Traced line '+rounded(t.d)+'. '+
   (t.line[0]===1?'The route here falls beyond the 40 m comparison band around the older network. A street may already exist.':
    t.line[0]===2?'This trace leaves and returns to the 2015 network. It may be a parallel road or a difference between drawings.':
    'The trace follows or crosses a BDA line. Check both sheets for changes.')+'</p><div class="planRefs">'+gbaSource(t.line[1])+pdf(t.line[3])+'</div></article>':
    note('No traced proposal line within 500 m. Some proposals appear only as width symbols.');
  let width='';
  if(w){
   width='<article class="planRecord" style="--inkRoad:'+(isLarger(w)?widerInk:'#537693')+'"><div class="planTag">'+(picked?'Selected symbol':'Width symbol · '+rounded(dist))+'</div><h3>'+
    (isLarger(w)?'Possible increase of '+(w[0]-w[4])+' m':w[0]+' m proposed width')+'</h3>'+
    (isLarger(w)?pairCaption(w)+note('The two printed positions are '+(w[8]<10?'under 10 m':'about '+Math.round(w[8]/5)*5+' m')+' apart. Check that they refer to the same stretch. The difference is in total planned width.'):note('We could not establish an increase for this symbol.'))+
    '<div class="planRefs">'+gbaSource(w[1])+(isLarger(w)?pdf(w[5]):'')+'</div></article>';
  }
  return outside+(picked||t.di<=maxWarn||dist<t.d?width+route:route+width)+note('Distances refer to the selected point. The nearest symbol may be on a different street. These plans cannot tell you how much land a plot might lose.')+
   note(gbaCaution)+'<div class="planRefs">'+link(gazette,'GBA notification')+link(portal,'All GBA sheets')+'</div>'+switches(['roads','widen']);
 }
 function gbaKey(){
  return '<p class="copy">Tap a line or width to check both plans. The dotted outline estimates the area covered by the scans.</p>'+
  '<div class="gbaGuide">'+[1,2,3].map(v=>'<div class="roadSample"><i style="border-width:3px;border-color:'+inkGba[v]+'"></i>'+nameGba[v]+'</div>').join('')+
  '<div class="roadSample"><i style="border-top:2px dashed #695e7f"></i>BDA 2015 reference</div>'+
  '<div class="roadSample"><i class="gbaSample">+</i>Possible width increase</div></div>'+
  note('Clay dots open paired width symbols. Zoom in to see metres. A possible realignment needs a manual check for parallel roads.')+
  '<div class="planJump"><button data-gba-demo="width">See a width change</button><button data-gba-demo="shift">See a possible shift</button><button data-gba-demo="new">See a new proposal</button></div>'+
  note(gbaCaution)+switches(['roads','widen'])+'<div class="planRefs">'+link(portal,'GBA sheets')+link(gazette,'GBA notification')+pdf()+'</div>';
 }
 async function demoGba(which){
  const d=await ensure('gba');
  if(!d||mode!=='gba')return;
  const w=which==='width'&&d.widths.find(w=>w[2]===33579&&w[3]===3767&&isLarger(w));
  const t=!w&&d.tracks.find(t=>which==='shift'?t[0]===2&&t[1]===415:t[0]===1&&t[1]===415&&t[2].length>=8);
  if(!w&&!t)return say('This example is unavailable.');
  const p=w?w.slice(2,4):t[2].slice(2*Math.floor(t[2].length/4),2*Math.floor(t[2].length/4)+2);
  const ll=toPoint(...p);
  if(which==='shift'&&!baseline){baseline=true;legend($('legend'))}
  map.setView(ll,15.2,{animate:false});
  probe(ll,w||null);
 }

 function drawRoads(options){
  if(mode==='gba')return drawGba(options);
  const {g,z,k,X,Y,scan,visible,drawLine,overlaps,taken}=options;
  hits=[];
  if(!db[kind(mode)])return;
  const widening=mode==='widen';
  g.save();g.lineJoin='round';g.lineCap='round';
  if(!widening){
   const sets=[[],[],[],[],[]];
   for(const [pen,page,pts] of db.roads.tracks){
    if((z<11.5&&pen===1)||(z<10.8&&pen===2)||!scan(pts))continue;
    sets[pen].push(pts);
   }
   for(let pen=1;pen<=4;pen++){
    const w=[0,1,1.6,2.2,3.25][pen]*Math.max(.58,Math.min(2.25,2**((z-13.8)*.28)));
    g.lineWidth=w;g.strokeStyle=roadInk[pen];g.globalAlpha=pen===1?.69:pen===2?.78:.88;
    g.beginPath();
    for(const path of sets[pen])drawLine(path);
    g.stroke();
   }
  }else{
   for(const rec of db.widen){
    for(const p of rec.paths){
     if(!scan(p))continue;
     g.beginPath();drawLine(p);
     g.setLineDash([]);g.strokeStyle='rgba(255,255,255,.94)';g.lineWidth=z>13.5?8:5;g.stroke();
     g.strokeStyle=traceInk[rec.source];g.lineWidth=z>13.5?5:3;g.setLineDash(z>13.5?[9,5]:[6,3]);g.stroke();
    }
   }
   g.setLineDash([]);
  }
  g.globalAlpha=1;g.textAlign='center';g.textBaseline='middle';g.font='650 12px Inter,Arial,sans-serif';
  const labels=[];
  const badge=(pt,title,c,ctx,withText,allowDot)=>{
   const x=X(pt[0]),y=Y(pt[1]);if(!visible(x,y,28))return;
   const w=14+Math.ceil(g.measureText(title).width),h=21;
   const extra=widening?6:z<14.8?25:10;
   const box=[x-w/2-extra,y-16,x+w/2+extra,y+16];
   // The printed symbol can repeat several times on a short stretch.
   const repeated=!widening&&labels.some(([n,u,v])=>n===title&&Math.hypot(u-x,v-y)<(z<15?122:98));
   if(withText&&!repeated&&!overlaps(box)){
    labels.push([title,x,y]);
    g.fillStyle='#fff';g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,7);
    g.lineWidth=4;g.strokeStyle='#ffffffd9';g.stroke();g.fill();
    g.strokeStyle=c;g.lineWidth=1.3;g.stroke();
    g.fillStyle=c;g.fillText(title,x,y+.75);taken.push(box);
    hits.push({pt,w:w/2+4,h:h/2+5,ctx});
   }else if(allowDot&&(widening||!overlaps([x-4,y-4,x+4,y+4]))){
    const rad=widening?5.5:2.5;
    g.beginPath();g.arc(x,y,rad,0,Math.PI*2);
    g.fillStyle=c;g.fill();g.strokeStyle='white';g.lineWidth=1.65;g.stroke();
    hits.push({pt,w:10,h:10,ctx});
   }
  };
  if(widening){
   for(const r of db.widen.slice().reverse())if(r.anchor){
    badge(r.anchor,r.width+' m',traceInk[r.source],r,z>=12.8,true);
   }
  }else if(z>=13){
   for(const a of db.roads.widths){
    const [n,page,x,y]=a;
    if(!visible(X(x),Y(y))||z<13.9&&n<24)continue;
    badge([x,y],n+' m','#553d69',a,true,z>=15.5);
   }
  }
  g.restore();
 }
 const matchName=['No comparison','Similar broad use','Different mapped use'];
 const chip=(name,c)=>'<span class="landChip"><i style="--land:'+c+'"></i>'+esc(name)+'</span>';
 const note=s=>'<p class="small planNote">'+s+'</p>';
 const folder=(label,html)=>'<details class="planFold"><summary>'+esc(label)+'</summary>'+html+'</details>';
 const switches=keys=>'<div class="planJump">'+keys.map(k=>'<button type="button" data-plan="'+k+'">'+icon(k==='roads'||k==='gba'?'streets':k==='diff'?'split':k==='widen'?'widen':'land')+esc(k==='land'?'Land use':modes[k])+'</button>').join('')+'</div>';
 const keyGrid=()=>'<div class="landKey">'+zones.slice(1).map(([name,c])=>chip(name,c)).join('')+chip('No reading','#efefec')+'</div>';
 const diffGrid=()=>'<div class="diffKey">'+chip('Different categories',changed)+chip('Similar categories',aligned)+chip('No comparison','#efefec')+'</div>';
 const caution='Compare the parcel’s survey number with the source sheet and later notifications. The pin and overlay can be offset. Neither confirms permission to build.';
 const sourceNote='BDA Revised Master Plan 2015 · printed colours sampled every 4.6 m. This is a reconstruction of that edition. Later changes may apply.';
 function comparisonHTML(x,y){
  const {z,o,comparison:v,page}=cell(x,y);
  const nearEdge=z&&[[16,0],[-16,0],[0,16],[0,-16]].some(([dx,dy])=>(value(x+dx,y+dy)&31)!==z);
  return '<div class="planBox result'+v+'"><b>'+matchName[v]+'</b>'+
    '<div><span>BDA · 2015</span>'+chip(zones[z][0],zones[z][1])+'</div>'+
    '<div><span>Mapped use</span>'+(z?'<strong>'+osm[o]+'</strong>':Surfaces.pointHTML(toPoint(x,y)))+'</div></div>'+
    note((v===2?'Different categories can reflect the map dates, mixed use or an imprecise boundary. This alone does not show a violation.':
     v===1?'These broad categories are similar. A match cannot confirm approval.':
     !z?'This cell is blank, outside the plan or has no clear zone colour.':
     z===16?'The plan marks this cell as unclassified.':
     !o?'No OpenStreetMap land use at this sample.':'The tags overlap or do not support a clear comparison.')+
    (nearEdge?' A zone edge is within about 10 m of this sample.':''))+
    '<div class="planRefs">'+pdf(page)+'</div>';
 }
 function roadHTML(x,y,mark){
  const pick=nearRoad(x,y),w=mark||pick.width;
  const cls=pick.line?.[0];
  let body=cls?'<div class="planBox"><b>'+roadNames[cls]+'</b><p>Nearest RMP line · '+distanceLabel(pick.d)+'</p></div>':note('No extracted RMP line within 500 m of this point.');
  if(w)body+='<div class="planBox roadBox"><b>'+num(w[0])+' m proposed width</b><p>'+(mark?'Selected width symbol':('Nearest width symbol · '+distanceLabel(pick.dw)))+'</p></div>';
  else body+=note('No printed width symbol within 300 m.');
  body+=note('Width applies at the printed symbol. The closest symbol can be on another road. A plan line can follow an existing street. It does not establish widening or land acquisition.')+
    '<div class="planRefs">'+pdf(w?.[1]||pick.line?.[1])+(w&&pick.line&&w[1]!==pick.line[1]?pdf(pick.line[1]):'')+'</div>';
  return body;
 }
 function recordCard(rec,locate=false,d=null){
  const {title,source:s,desc,old,width,id,paths,anchor}=rec;
  const text=paths.length?'Approximate street match · partial stretch':anchor?'Area reference only':'No reliable location';
  return '<article class="planRecord" style="--inkRoad:'+traceInk[s]+'"><div class="planTag">'+esc(category[s])+(s===0?' · historical':s===1?' · 2026–27':' · '+(s===2?'2013':'2024'))+'</div>'+
   '<h3>'+esc(title)+'</h3><p class="copy">'+esc(desc)+'</p>'+
   '<div class="roadFigures">'+(old?'<div><span>At publication</span><b>'+old+' m</b></div>':'')+'<div><span>Proposed width</span><b>'+width+' m</b></div></div>'+
   note(text+(d===null?'':' · reference '+distanceLabel(d)))+
   '<div class="planRefs">'+link(sources[s][1],sources[s][0]+(!s?' · row '+id:''))+'</div>'+
   (locate&&anchor?'<button class="findRoad" data-locate="'+id+'">'+icon('focus')+'Show on map</button>':'')+'</article>';
 }
 const wideningNote='This collection includes historical records and budget proposals. A recorded width may have changed. The map does not establish the project’s current status or the impact on any plot.';
 function wideningHTML(x,y,focus){
  const nearest=nearby(x,y);
  const cards=(focus?[recordCard(focus)]:[]).concat(nearest.filter(a=>a.item!==focus).slice(0,focus?1:3).map(a=>recordCard(a.item,false,a.d)));
  return (cards.length?cards.join(''):note('No matching record within 1.2 km. Coverage is partial.'))+
    note(wideningNote)+'<button class="findRoad" data-directory>'+icon('list')+'Browse all '+db.widen.length+' records</button>';
 }
 function inline(x,y,kindName){
  if(!db[kind(kindName)])return note(waiting(kindName));
  if(kindName==='gba')return gbaHTML(x,y);
  return kindName==='widen'?wideningHTML(x,y):kindName==='roads'?roadHTML(x,y):comparisonHTML(x,y);
 }
 const sourceExtra=()=>note('Use GBA roads to check the October 2026 proposals against these BDA lines.');

 function drawKey(k){
  if(k==='gba')return gbaKey();
  if(k==='bda')return '<p class="copy">Tap the map to compare an RMP zone with mapped use at the same point.</p>'+keyGrid()+switches(['diff','land'])+note(sourceNote+' '+caution)+'<div class="planRefs">'+pdf()+'</div>';
  if(k==='diff')return '<p class="copy">Tap any coloured area for the two classifications. Clay marks a difference between BDA zoning and the saved OpenStreetMap land use.</p>'+diffGrid()+switches(['bda','land'])+
    note('We compare broad categories. For example, shops and housing both count as similar in a mixed residential zone. Unclassified zones, overlapping or missing data, and ambiguous tags stay grey.')+
    note('Differences can come from map dates, generalised boundaries or mixed use. They do not establish unauthorised use.')+note(sourceNote)+'<div class="planRefs">'+pdf()+'</div>';
  if(k==='roads')return '<p class="copy">Lines follow the road hierarchy printed in the BDA plan, including roads that already existed. Zoom in to see proposed widths in metres. Tap a line or a width to see the source sheet.</p>'+
    '<div class="diffKey">'+roadNames.slice(1).reverse().map((n,i)=>'<span class="roadSample"><i style="border-width:'+(4-i)+'px;border-color:'+roadInk[4-i]+'"></i>'+n+'</span>').join('')+'</div>'+
    switches(['gba','widen'])+note('Line thickness shows hierarchy. Widths appear only where we could read a symbol. No present road width, setback or acquisition is inferred.')+
    '<div class="planRefs">'+pdf()+'</div>'+sourceExtra();
  return '<p class="copy">Dashed lines mark parts of streets matched by name. Dots locate a street, locality or landmark. Tap one to read its record.</p>'+
    '<div class="diffKey">'+chip('Notification',traceInk[2])+chip('Budget proposal',traceInk[1])+chip('Historical TDR list',traceInk[0])+'</div>'+
    switches(['gba','roads'])+note(wideningNote)+note('36 records have a street match, six have an area reference and 12 are listed without a position. TDR means transferable development rights.');
 }
 function directory(){
  const root=$('planRecords');
  if(!root||!db.widen)return;
  root.innerHTML='<div class="planFilter"><input type="search" aria-label="Filter widening records" placeholder="Find a road or locality" maxlength="100"><select aria-label="Widening source"><option value="all">All sources</option><option value="budget">Budget</option><option value="notice">Notices</option><option value="old">Archive</option></select></div><p class="small" id="foundRoads" aria-live="polite"></p><div id="recordList"></div>';
  const input=root.querySelector('input'),select=root.querySelector('select');
  function search(){
   const q=normalize(input.value),s=select.value;
   const records=db.widen.filter(r=>(s==='all'||(r.source===0?'old':r.source===1?'budget':'notice')===s)&&normalize(r.title+' '+r.desc).includes(q))
     .sort((a,b)=>(a.source===1?0:a.source===0?2:1)-(b.source===1?0:b.source===0?2:1)||a.title.localeCompare(b.title));
   $('foundRoads').textContent=records.length+' of '+db.widen.length+' records';
   $('recordList').innerHTML=records.map(r=>recordCard(r,true)).join('')||note('Try a shorter name or a different source.');
  }
  input.oninput=select.onchange=search;search();
 }
 function explain(){
  const k=mode;
  hideMenu();hideTip();closeDot();shownAd=null;active=null;
  sheet('Map key','<h1>'+modes[k]+'</h1><div class="planIntro">'+drawKey(k)+'</div>'+(k==='widen'?'<div id="planRecords">'+note(waiting(k))+'</div>':''));
  if(k==='widen')ensure('widen').then(directory);
  paintPins();
 }
 // Look up the cited feature in the same data used to draw it.
 async function showExample(k){
  if(k==='gba')return demoGba('width');
  if(k!=='roads'&&k!=='widen')return;
  const bundle=await ensure(k);
  if(mode!==k)return;
  const feature=k==='roads'?bundle?.widths.find(([w,s,x,y])=>w===45&&s===75&&x===29513&&y===19622):
    bundle?.find(r=>r.source===2&&r.title==='Vajarahalli Main Road');
  const point=Array.isArray(feature)?feature.slice(2):feature?.anchor;
  if(!point)return say('This example could not be located. Check the linked document in the guide.');
  probe(toPoint(...point),feature);
 }
 function markPoint(ll,picked){
  closeDot();
  if(picked){
   const rmp=Array.isArray(picked),n=rmp?picked[0]:picked.width;
   const increased=mode==='gba'&&isLarger(picked),size=increased?94:58;
   const cls=mode==='gba'?increased?'largerWidth':'gbaWidth':rmp?'rmpWidth':'widenWidth';
   const icon=L.divIcon({className:'selectedWidth '+cls,iconSize:[size,28],iconAnchor:[size/2,14],html:esc((increased?picked[4]+' → ':'')+n+' m')});
   placeDot=L.marker(ll,{icon,planWidth:true,interactive:false,keyboard:false,zIndexOffset:500}).addTo(map);
  }else{
   placeDot=L.circleMarker(ll,{radius:6,color:'white',opacity:1,fillColor:'#243c49',fillOpacity:1,weight:2,interactive:false}).addTo(map);
  }
  recenter(ll);
 }
 function probe(ll,record=null){
  const k=mode;
  hideTip();hideMenu();shownAd=null;active=null;closeDot();
  let point=toWorld(...ll),picked=record;
  if(!record&&(k==='roads'||k==='widen'||k==='gba')){
   const zoomScale=2**(map.getZoom()-14)/16;
   const hit=hits.filter(h=>Array.isArray(h.ctx)===(k!=='widen')&&Math.abs(point[0]-h.pt[0])*zoomScale<=h.w&&Math.abs(point[1]-h.pt[1])*zoomScale<=h.h)
    .sort((a,b)=>Math.hypot(a.pt[0]-point[0],a.pt[1]-point[1])-Math.hypot(b.pt[0]-point[0],b.pt[1]-point[1]))[0];
   if(hit){point=hit.pt;picked=hit.ctx;ll=toPoint(...point)}
  }
  const caution=(k==='bda'||k==='diff')?'Verify zoning and permitted use against the survey number with the planning authority.':'A nearby road line cannot confirm land acquisition or how much of a plot is affected.';
  sheet(modes[k],'<h1>'+(k==='gba'?'Road proposals here':k==='roads'?'RMP road plan':k==='widen'?'Widening records':'Land use at this point')+'</h1><p class="subtitle">'+ll.map(v=>v.toFixed(5)).join(', ')+'</p>'+buyerCheck(caution)+'<div id="planPoint">'+note(waiting(k))+'</div>');
  const el=$('planPoint');
  if(record)map.setView(ll,15.2,{animate:false});
  markPoint(ll,picked);paintPins();
  ensure(k).then(()=>{
   if(!el.isConnected||mode!==k)return;
   if(!db[kind(k)]){el.innerHTML=note('The map file could not be loaded. Tap the map again to retry.');return}
   const [x,y]=point;
   if(k==='gba')el.innerHTML=gbaHTML(x,y,picked);
   else if(k==='roads')el.innerHTML=roadHTML(x,y,picked)+switches(['gba','widen'])+sourceExtra();
   else if(k==='widen')el.innerHTML=wideningHTML(x,y,picked)+switches(['gba','roads']);
   else{
    el.innerHTML=comparisonHTML(x,y)+switches(k==='bda'?['diff','land']:['bda','land'])+
     '<details class="planFold"><summary>Use within 500 m</summary><div class="sampleUse"></div></details>'+
     note(caution)+folder('Read the colours',k==='bda'?keyGrid():diffGrid());
    const d=el.querySelector('.planFold');
    d.ontoggle=()=>{if(d.open)study(d.querySelector('.sampleUse'),circleAt(x,y))};
   }
  });
 }
 const circleAt=(x,y)=>Array.from({length:64},(_,i)=>[x+Math.cos(i*Math.PI/32)*500/metres(y),y+Math.sin(i*Math.PI/32)*500/metres(y)]);
 async function study(el,ring){
  el.textContent='Reading BDA zones…';await ensure('bda');if(!el.isConnected)return;
  if(!db.bda){el.textContent='BDA zones unavailable';return}
  const flat=ring.flat(),xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
  const l=Math.min(...xs),t=Math.min(...ys),dx=(Math.max(...xs)-l)/32,dy=(Math.max(...ys)-t)/32;
  const counts=new Map();let n=0,both=0,diff=0;
  for(let i=0;i<32;i++)for(let j=0;j<32;j++){
   const x=l+(i+.5)*dx,y=t+(j+.5)*dy;if(!Surfaces.contains(flat,x,y))continue;
   const {z,comparison:v}=cell(x,y);n++;
   counts.set(z,(counts.get(z)||0)+1);if(v)both++;if(v===2)diff++;
  }
  if(!n){el.textContent='No samples within this outline';return}
  const rows=[...counts.entries()].sort((a,b)=>b[1]-a[1]);
  el.innerHTML='<b>BDA zoning · 2015</b><div class="useBar">'+rows.map(([z,c])=>'<i style="background:'+zones[z][1]+';width:'+100*c/n+'%"></i>').join('')+'</div>'+
   rows.map(([z,c])=>'<div>'+chip(...zones[z])+'<b>'+(c/n<.005?'&lt;1':Math.round(100*c/n))+'%</b></div>').join('')+
   note(both?diff+' of '+both+' comparable samples differ. '+(n-both)+' of '+n+' samples had no clear comparison.':'No comparison possible across '+n+' samples.')+note('Approximate area shares on a sample grid. Gaps include roads and unreadable zones.');
 }
 function parcel(a){
  if(!a.lat)return mode==='gba'?note('No pin available. Tap a known point on the map to check the GBA proposal.'):'';
  const chosen=isPlan()?mode:'bda';
  if(fuzzy(a)||a.pinWarning)return section('Planning at this pin','land',note('This pin is too approximate for a planning check. Adjust it or inspect a point directly on the map.'));
  const panels=[chosen,...['gba','bda','roads','widen'].filter(s=>s!==kind(chosen))];
  return section('Planning at this pin','land','<div data-plan-ll="'+a.lat+','+a.lon+'">'+panels.map((s,i)=>'<details class="planFold" data-read="'+s+'" '+(i===0&&isPlan()?'open':'')+'><summary>'+(kind(s)==='bda'?'BDA zoning vs mapped use':modes[s])+'</summary><div class="readBody"></div></details>').join('')+'</div>'+note(caution));
 }
 function bind(){
  bindWarning();
  for(const box of $('detail').querySelectorAll('[data-plan-ll]')){
   const point=toWorld(...box.dataset.planLl.split(',').map(Number));
   for(const d of box.querySelectorAll('[data-read]')){
    const k=d.dataset.read,el=d.querySelector('.readBody');
    const run=async()=>{
     if(!d.open)return;
     el.innerHTML=note(waiting(k));await ensure(k);
     if(el.isConnected)el.innerHTML=inline(...point,k);
    };
    d.ontoggle=run;if(d.open)run();
   }
  }
 }
 const keyLabel=k=>({bda:'Zone key',diff:'Compare',gba:'GBA 2026',roads:'Road key',widen:'54 records'})[k];
 function legend(el){
  const k=mode,other=({bda:'diff',diff:'bda',roads:'widen',widen:'roads'})[k];
  const title=({bda:'Differences',diff:'BDA zoning',roads:'Widening',widen:'Road plan'})[k];
  hits=[];
  el.innerHTML='<div class="planLegend"><button type="button" aria-label="About '+modes[k]+'" class="planExplain"><i class="swatch-'+k+'"></i><span id="planStatus">'+(db[kind(k)]?keyLabel(k):'Loading…')+'</span>'+icon('info')+'</button><button type="button" data-plan="'+other+'">'+title+'</button></div>';
  if(k==='gba'){
   const button=el.querySelector('[data-plan]');
   button.removeAttribute('data-plan');
   button.className='gbaBaseline';
   const update=()=>{
    button.setAttribute('aria-pressed',String(baseline));
    button.innerHTML=(baseline?icon('check'):'')+'BDA 2015';
    button.title=baseline?'Hide the dashed 2015 reference':'Show the dashed 2015 reference';
    if(baseline)ensure('roads').then(d=>{if(!d&&button.isConnected){button.textContent='Retry BDA 2015';baseline=false;button.setAttribute('aria-pressed','false')}});
   };
   button.onclick=()=>{baseline=!baseline;update();atlas.request()};
   update();
  }
  el.querySelector('.planExplain').onclick=()=>{
   if(errors.has(kind(k))){$('planStatus').textContent='Loading…';ensure(k);return}
   explain();
  };
  ensure(k);
 }
 function init(){
  $('stage').addEventListener('click',e=>{
   const demo=e.target.closest('[data-gba-demo]');
   if(demo){demoGba(demo.dataset.gbaDemo);return}
   const b=e.target.closest('[data-plan],[data-directory],[data-locate]');
   if(!b)return;
   if(b.hasAttribute('data-directory')){mode='widen';refresh();explain();return}
   if(b.dataset.locate){
    const rec=db.widen?.find(r=>r.id===+b.dataset.locate);
    if(rec?.anchor)probe(toPoint(...rec.anchor),rec);
    return;
   }
   const ll=placeDot?.getLatLng();
   const next=b.dataset.plan;
   if(!isPlan(next)&&next!=='land')return;
   if(shownAd&&isPlan(next)){
    const ad=shownAd,group=backGroup;mode=next;hideMenu();refresh();openAd(ad,group,false,true);return;
   }
   mode=next;hideMenu();closeDetail();refresh();
   if(ll)(mode==='land'?Surfaces.probe:probe)([ll.lat,ll.lng]);
  });
 }
 return {warn,readGba,gbaText,signal,init,drawGrid,drawRoads,legend,probe,showExample,isPlan,fact,parcel,bind,study,decode,cell,value,status,indexRoads,nearRoad,nearby,db,zones};
})();

