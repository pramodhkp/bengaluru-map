'use strict';
// Coordinates use the same projected grid as the locally stored atlas.
const Lens=(()=>{
 const ramps=['#DAE9D4','#AACDB7','#79ACA9','#42777D','#34536B','#282E4A'];
 const scales={
  rate:{name:'Asking rate per sq ft',cut:[8000,11000,14000,18000,24000,Infinity],ticks:['₹8k','11k','14k','18k','24k'],
    labels:['Under ₹8,000','₹8,000–11,000','₹11,000–14,000','₹14,000–18,000','₹18,000–24,000','₹24,000 and up']},
  total:{name:'Total asking price',cut:[1e7,1.5e7,2e7,3e7,5e7,Infinity],ticks:['₹1','1.5','2','3','5 Cr'],
    labels:['Under ₹1 Cr','₹1–1.5 Cr','₹1.5–2 Cr','₹2–3 Cr','₹3–5 Cr','₹5 Cr and up']}
 };
 const scale=()=>scales[pinUnit];
 const layers=[
  ['ads','map','Streets','Asking prices on a quiet street map'],
  ['heat','heat','Price heatmap','Smooth asking prices, fading in sparse areas'],
  ['land','land','Land use','OpenStreetMap · mapped uses and cover'],
  ['bda','grid','BDA zoning','RMP 2015 · tap a zone to see the source'],
  ['diff','split','Use differences','Compare mapped use with BDA zoning'],
  ['gba','streets','GBA roads · 2026','Proposals, route changes and wider sections'],
  ['roads','streets','BDA roads · 2015','RMP network and printed widths'],
  ['widen','widen','Road widening','Municipal notices, budget and archive'],
  ['elevation','terrain','Elevation','Estimated surface height in metres'],
  ['flood','waves','Flood exposure','Lower terrain, drains and reported flooding'],
  ['water','drop','Water availability','Ward consumption and borewell coverage'],
  ['connect','train','Connectivity','BMTC bus stops, Metro stations and major roads'],
  ['infra','build','Infrastructure','Projects, milestones and reported timelines'],
  ['compare','scale','Price comparison','Asking rates against similar nearby ads'],
  ['news','news','Area news','Local developments and concerns']
 ];
 const hasLayer=key=>layers.some(row=>row[0]===key);
 const layer=()=>layers.find(v=>v[0]===mode)||layers[0];
 const band=(n,unit=pinUnit)=>n?scales[unit].cut.findIndex(x=>n<x):-1;
 const med=a=>{if(!a.length)return null;const v=a.slice().sort((x,y)=>x-y),i=v.length>>1;return v.length%2?v[i]:(v[i-1]+v[i])/2};
 // Use individual ratios, never the ratio of a group's price and area statistics.
 function rate(a){
  return usable(a)&&Number.isFinite(a.asking)&&a.asking>0&&Number.isFinite(a.area)&&a.area>0?a.asking/a.area:null;
 }
 function rates(g){
  const valid=g.list.filter(a=>rate(a)!=null);
  const v=med(valid.map(rate));
  const bases=new Set(valid.map(a=>a.basis||'unspecified'));
  const basis=bases.size>1?'Mixed area types':!bases.size?'':bases.has('unspecified')?'Area basis unclear':valid[0].basis+' area';
  return {value:v==null?null:Math.round(v),count:valid.length,basis};
 }
 function amount(g,unit=pinUnit){
  if(unit==='rate')return rates(g).value;
  return g.overview?typical(g):usable(g.primary)?g.primary.asking:null;
 }
 const dist=v=>v==null?'Unknown':v<50?'under 50 m':v<1000?num(Math.round(v/50)*50)+' m':num(v/1000,1)+' km';
 const showDay=t=>t.length===7?new Date(t+'-01').toLocaleDateString('en-IN',{month:'short',year:'numeric'}):date(t);
 const waterURL='https://github.com/VishwasPrabhakara/bwssb-borewell-dashboard';
 const drainURL='https://mod-foundation.github.io/download_center/';
 const rampHTML=()=>'<div class="keyRamp">'+ramps.map((c,i)=>'<i style="background:'+c+'" title="'+scale().labels[i]+'"></i>').join('')+'</div><div class="keyTicks">'+scale().ticks.map((v,i)=>'<span style="left:'+((i+1)*100/6)+'%">'+v+'</span>').join('')+'</div>';
 const priceKey=()=>'<div class="menuKey"><strong>'+scale().name+'</strong>'+rampHTML()+'</div>';
 let ctx=null,low=null,lowMap=null,benchmark=null,lowPromise,reports=[],manual=[],auto=[],stations=[],routes=[],geoCache=new Map(),peers=new Map(),projectIndex=new Map(),promoters=new Map(),catalog=[],areaCenters=new Map(),adBuckets=new Map();
 const idKey=s=>normalize(s).replaceAll(' ','');
 const bucket=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 const keyXY=(x,y)=>Math.floor(x/4096)+'/'+Math.floor(y/4096);
 const index=new Map();
 function indexShape(kind,str,coords,ref){
  const path=coords[0];
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(let i=0;i<path.length;i+=2){l=Math.min(l,path[i]);t=Math.min(t,path[i+1]);r=Math.max(r,path[i]);b=Math.max(b,path[i+1])}
  const f={kind,str,coords,ref,l,t,r,b};
  for(let i=Math.floor(l/4096);i<=Math.floor(r/4096);i++)for(let j=Math.floor(t/4096);j<=Math.floor(b/4096);j++)bucket(index,i+'/'+j,f);
 }
 const startup=Promise.all([unpack('/bengaluru-map/context.bin').catch(()=>null),fetch('/bengaluru-map/updates.json').then(r=>r.json()).catch(()=>[]),BMTC.startup]).then(([bundle,items])=>{
  manual=items;ctx=bundle;
  if(ctx){
   for(const w of ctx.wards)indexShape('ward',w[0],w[4],w);
   for(const [type,n,paths] of ctx.hydro)indexShape(type,n,paths);
  }
 });
 function loadLows(){
  if(!lowPromise)lowPromise=fetch('/bengaluru-map/map/low.bin').then(async r=>{
   if(!r.ok)throw Error();
   let bytes=new Uint8Array(await r.arrayBuffer());
   if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
   if(bytes.length!==2016*1584)throw Error();
   low=new Int8Array(bytes.buffer);
   lowMap=document.createElement('canvas');lowMap.width=2016;lowMap.height=1584;
   const c=lowMap.getContext('2d'),pixels=c.createImageData(2016,1584);
   for(let i=0;i<low.length;i++){
    const j=i*4;pixels.data[j]=46;pixels.data[j+1]=117;pixels.data[j+2]=165;
    pixels.data[j+3]=low[i]<=-5?Math.min(170,60+(-low[i]-5)*9):0;
   }
   c.putImageData(pixels,0,0);atlas.request();
  }).catch(()=>{lowPromise=null;if(mode==='flood')say('Terrain detail unavailable. Showing recorded drains and area reports.')});
  return lowPromise;
 }
 function terrainAt(x,y){
  const i=Math.floor((x/8192+2)*144),j=Math.floor((y/8192+5)*144);
  return low&&i>=0&&j>=0&&i<2016&&j<1584?low[j*2016+i]:null;
 }
 function init(){
  const stops=names.labels.filter(v=>v[0]==='metro');
  // Schematic connections between public station points. Interchanges share a point.
  const lines=[
   ['Purple','#785E8B',[18,16,17,14,15,10,11,12,4,13,5,6,7,8,62,61,40,39,38,43,42,45,44,47,46,49,48,51,50,53,52,97,96,98,99,101,100]],
   ['Green','#3D765F',[79,80,81,70,71,73,75,74,72,78,77,76,59,58,57,60,62,63,66,65,64,69,68,67,55,54,56,3,2,1,0,9]],
   ['Yellow','#AD8128',[67,22,21,29,28,27,30,32,31,35,34,33,36,37,20,19]],
   ['Pink','#A86078',[26,24,25,23,21,41]]
  ];
  routes=lines.map(([title,color,ids])=>({title,color,pts:ids.map(i=>stops[i]).filter(Boolean)}));
  stations=[...new Set(routes.flatMap(r=>r.pts))].map(s=>({x:s[1],y:s[2],name:s[3].replace(/ metro station$/i,''),lines:routes.filter(r=>r.pts.includes(s)).map(r=>r.title).join(' / ')}));
  const regional=fields.get('region');
  for(const k of ['motorway','trunk','primary'])for(const line of regional[k]||[])indexShape('road',k,[line]);
  catalog=[...new Map([...data.projects,...data.extra].map(p=>[p.reg_number,p])).values()];
  for(const p of catalog){
    bucket(projectIndex,idKey(p.project_name),p);
    if(p.promoter_name)bucket(promoters,idKey(p.promoter_name),p);
  }
  for(const list of promoters.values())list.sort((a,b)=>(b.registration_date||'').localeCompare(a.registration_date||''));
  update([]);
 }
 function update(incoming){
  auto=incoming||[];
  reports=[...manual,...auto.filter(u=>!manual.some(r=>r.topic===u.topic&&r.areas.some(v=>u.areas.includes(v))&&Math.abs(Date.parse(r.day)-Date.parse(u.day))<2*864e5))]
    .sort((a,b)=>b.day.localeCompare(a.day)||Number(!!a.auto)-Number(!!b.auto));
  peers.clear();adBuckets.clear();areaCenters.clear();benchmark=null;
  const byArea=new Map();
  for(const a of data.ads){
   if(!a.lat||!activity(a)||a.category==='Commercial')continue;
   bucket(byArea,a.scope,a);
   if(comparable(a))bucket(adBuckets,a.category+'/'+a.basis,a);
  }
  for(const [key,list] of byArea)areaCenters.set(key,[med(list.map(a=>a.lat)),med(list.map(a=>a.lon))]);
 }
 function inside(ring,x,y){
  let hit=false;
  for(let k=0,j=ring.length-2;k<ring.length;j=k,k+=2){
   const u=ring[k],v=ring[k+1],a=ring[j],b=ring[j+1];
   if((v>y)!==(b>y)&&x<(a-u)*(y-v)/(b-v)+u)hit=!hit;
  }
  return hit;
 }
 function pathDist(path,x,y){
  let best=Infinity;
  for(let j=2;j<path.length;j+=2){
   const ax=path[j-2],ay=path[j-1],dx=path[j]-ax,dy=path[j+1]-ay;
   const f=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
   best=Math.min(best,(ax+f*dx-x)**2+(ay+f*dy-y)**2);
  }
  return Math.sqrt(best);
 }
 function geo(ll){
  const key=ll.join('|');
  if(geoCache.has(key))return geoCache.get(key);
  const [x,y]=toWorld(...ll),m=.597164*Math.cos(ll[0]*Math.PI/180);
  const info={x,y,metro:null,bus:BMTC.access(ll),road:null,water:null,drain:null,ward:null};
  for(const s of stations){
    const d=Math.hypot(x-s.x,y-s.y)*m;
    if(!info.metro||info.metro.d>d)info.metro={...s,d};
  }
  const used=new Set();
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   for(const f of index.get(keyXY(x+i*4096,y+j*4096))||[]){
     if(used.has(f))continue;used.add(f);
     const group=f.kind==='ward'?'ward':f.kind==='road'?'road':'ps'.includes(f.kind)?'drain':'water';
     const minD=Math.hypot(Math.max(0,f.l-x,x-f.r),Math.max(0,f.t-y,y-f.b))*m;
     if(group==='ward'){
       if(!minD&&f.coords.reduce((insideNow,path)=>insideNow!==inside(path,x,y),false))info.ward=f.ref;
       continue;
     }
     if(minD>Math.min(2000,info[group]?.d??Infinity))continue;
     const d=group==='water'&&inside(f.coords[0],x,y)?0:m*pathDist(f.coords[0],x,y);
     if(d<=2000&&(!info[group]||d<info[group].d))info[group]={d,kind:f.kind,name:f.str};
   }
  }
  geoCache.set(key,info);return info;
 }
 function comparable(a){return !!(!a.repeatOf&&!a.basisConflict&&!a.pinWarning&&a.lat&&!fuzzy(a)&&usable(a)&&a.basis&&a.basis!=='unspecified'&&a.area&&activity(a)&&a.evidence!=='search result')}
 function comparison(a){
  if(peers.has(a))return peers.get(a);
  let result=null;
  if(comparable(a)){
    const list=adBuckets.get(a.category+'/'+a.basis)||[];
    const seen=new Set(),values=[];
    for(const b of list){
     if(a===b||idOf(b)===idOf(a)||Math.abs(b.area/a.area-1)>.35||Math.abs(b.lat-a.lat)>.033||Math.abs(b.lon-a.lon)>.034)continue;
     if((b.project&&b.project===a.project)||(idKey(b.name)===idKey(a.name)&&b.category!=='Plot'&&b.category!=='House')||groupId(b)===groupId(a))continue;
     if(map.distance([a.lat,a.lon],[b.lat,b.lon])>3500)continue;
     const k=[groupId(b),b.area,b.asking].join('/');
     if(!seen.has(k)){values.push(b.asking/b.area);seen.add(k)}
    }
    if(values.length>=3){
     const median=med(values);result={median,n:values.length,pct:Math.round((a.asking/a.area/median-1)*100)};
    }
  }
  peers.set(a,result);return result;
 }
 const relative=p=>p===0?'At the median':Math.abs(p)+'% '+(p>0?'above':'below')+' median';
 const similar=g=>g.list.map(comparison).filter(Boolean);
 const instant=g=>g.list.length===1?comparison(g.primary)?.pct:med(similar(g).map(a=>a.pct));
 function scopes(g){return [...new Set(g.list.map(a=>a.scope))]}
 function stories(areas,which=mode){
  return reports.filter(r=>r.areas.some(s=>areas.includes(s))&&(which==='infra'?!!r.status:which==='flood'?['Flooding','Drains'].includes(r.topic):which==='water'?r.topic==='Water':true));
 }
 function recordMatches(a){
  const found=projectIndex.get(idKey(a.project||a.name))||[];
  return found.filter(p=>a.project||!a.lat||!p.latitude||map.distance([a.lat,a.lon],[p.latitude,p.longitude])<=3500);
 }
 function builder(p){
  const refs=promoters.get(idKey(p.promoter_name))||[];
  if(!refs.length)return '';
  const dates=refs.map(v=>v.registration_date).filter(Boolean);
  const base=dl([['Local registrations',num(refs.length)],['First in snapshot',dates.length?date(dates[dates.length-1]):null],['Latest in snapshot',dates.length?date(dates[0]):null]]);
  const other=refs.filter(v=>v!==p&&v.reg_number!==p.reg_number&&v.index!=null).slice(0,5);
  return '<details class="builder"><summary>Promoter record · '+num(refs.length)+' registered '+(refs.length===1?'phase':'phases')+'</summary>'+base+
   '<p class="small">Counts include phases in the Bengaluru registry snapshot. Delivery dates, disputes and completion are unverified.</p>'+
   other.map(v=>'<button class="textbtn projectMatch" data-project="'+v.index+'">'+esc(v.project_name)+'</button>').join('')+'</details>';
 }
 function registration(a){
  const rows=recordMatches(a),p=rows[0];
  const ref=a.name==='Provident Sunworth'?'<p class="copy">'+link('https://www.providenthousing.com/projects/bangalore/provident-sunworth-city/','Provident Housing · Sunworth City')+' · phase unconfirmed</p>':'';
  let html=ref;
  if(rows.length===1)html+='<p class="small">Possible name match to '+esc(p.project_name)+'. Check the exact phase and registration ID with the seller.</p>'+registerHTML(p)+builder(p);
  else if(rows.length>1)html+='<p class="copy">Multiple possible registrations. Confirm the phase.</p>'+rows.filter(p=>p.index!=null).map(p=>'<button class="projectMatch textbtn" data-project="'+p.index+'">'+esc(p.project_name)+' · '+esc(p.reg_number)+'</button>').join('');
  else html+='<p class="copy">No reliable project match in this snapshot. Registration status is unknown.</p><p class="small">'+link('https://rera.karnataka.gov.in/','Search Karnataka RERA')+' by project or promoter.</p>';
  html+='<div class="evidence">'+dl([['Title and ownership','Unverified'],['Approvals',p&&rows.length===1&&p.approving_authority?'Authority listed · documents unchecked':'Documents unchecked']])+'</div>';
  return section('Builder and RERA','stack',html);
 }
 function compareBody(a){
  const result=comparison(a);
  return result?'<div class="feature"><b>'+relative(result.pct)+'</b>₹'+num(a.asking/a.area)+'/sq ft here · ₹'+num(result.median)+'/sq ft nearby</div><p class="small">'+result.n+' comparable ads within 3.5 km, same type and area basis, within 35% of this size. Asking prices may include repeat ads.</p>':'<p class="small">'+(!a.lat||fuzzy(a)?'A more precise location is needed.':!comparable(a)?'A recent, consistent price and area basis are needed.':'Fewer than three similar ads within 3.5 km. No premium calculated.')+'</p>';
 }
 // Independent percentiles have a named reference set and direction.
 // They measure proximity and consumption, never projected returns or safety.
 function metrics(a,pos){
  if(fuzzy(a)||a.pinWarning||!ctx)return '';
  if(!benchmark){
   const points=new Map(),wards=new Map();
   for(const b of data.ads)if(activity(b)&&b.lat&&!fuzzy(b)&&!b.pinWarning&&b.category!=='Commercial')points.set(groupId(b),b);
   const list=[...points.values()].map(b=>geo([b.lat,b.lon]));
   for(const w of ctx.wards)if(w[1])wards.set(w[0],w[1]);
   benchmark={bus:list.map(d=>d.bus?.d).filter(Number.isFinite),metro:list.map(d=>d.metro?.d).filter(Number.isFinite),drain:list.filter(d=>d.ward&&d.drain).map(d=>d.drain.d),water:[...wards.values()]};
  }
  const metric=(label,value,values,invert,caption)=>{
   if(!Number.isFinite(value)||!values.length)return '';
   const pct=Math.round(100*values.filter(v=>invert?v>value:v<value).length/values.length);
   return '<div class="metric"><div><b>'+label+'</b><strong>'+pct+'%</strong></div><div class="track"><i style="width:'+pct+'%"></i></div><p class="small">'+caption+' '+pct+'% of '+num(values.length)+(invert?' mapped pins.':' wards with readings.')+'</p></div>';
  };
  const content=metric('Metro proximity',pos.metro?.d,benchmark.metro,true,'Closer to a station than')+
   metric('Bus stop proximity',pos.bus?.d,benchmark.bus,true,'Closer to a stop than')+
   (pos.ward&&pos.drain?metric('Drain proximity',pos.drain.d,benchmark.drain,true,'Closer to a drain than'):'')+
   metric('Ward consumption',pos.ward?.[1],benchmark.water,false,'Reported use per connection exceeds');
  return content?'<details class="metrics" open><summary>How this location compares</summary>'+content+
   '<p class="small">Separate comparisons using distinct project and advertiser pins. Bus comparisons require a mapped stop within 2 km. Drain comparisons require a mapped drain within 2 km and ward coverage. A higher percentage means closer or more use. It does not indicate safety or service quality.</p></details>':'';
 }
 const feedback=(s,t)=>'<span class="tone '+(s>0?'good':s<0?'bad':'mixed')+'"><b aria-hidden="true">'+(s>0?'+':s<0?'−':'±')+'</b> '+esc(t|| (s>0?'Positive':s<0?'Concern':'Mixed'))+'</span>';
 function cards(rows){
  return rows.map(r=>'<article class="story"><div>'+feedback(r.sign,r.topic)+'<time>'+esc(showDay(r.day))+'</time></div><b>'+esc(r.title)+'</b>'+
    (r.status?'<p class="milestone">'+esc(r.status)+'</p>':'')+
    '<p class="copy">'+esc(r.auto?'Automatically tagged from a news feed. Open the report to confirm its impact.':r.detail)+'</p>'+
    '<div class="storyMeta">'+link(r.url,r.source)+'<span>'+esc(r.areas.map(friendly).join(' · '))+'</span></div></article>').join('');
 }
 function storySection(areas,which='news',limit=2,skip=null){
  const omit=skip?new Set(stories(areas,skip)):new Set();
  const items=stories(areas,which).filter(x=>!omit.has(x));
  if(!items.length)return '';
  const heading=which==='infra'?'Infrastructure':which==='water'?'Water reports':which==='flood'?'Flood and drain reports':'Area news';
  const body='<p class="small">Wider area · + potential benefit, − concern. Reports do not establish conditions at this property.</p>'+cards(items.slice(0,limit))+(items.length>limit?'<details><summary>Show '+(items.length-limit)+' more</summary>'+cards(items.slice(limit))+'</details>':'');
  return section(heading,which==='infra'?'build':'news',body);
 }
 function layerFact(g,selected=mode){
  const a=g.primary,overview=g.mixed||g.overview,many=g.list.length>1;
  if(Plan.isPlan(selected))return Plan.fact(g,selected);
  if(selected==='land')return Surfaces.fact(g);
  if(selected==='heat')return Surfaces.heatFact(g);
  const at=selected==='ads'?null:g.ll&&!g.unplaced?geo(g.ll):null;
  if(['news','infra'].includes(selected)){
    const list=stories(scopes(g),selected);
    return list.length?(list[0].sign>0?'+ ':'− ')+list[0].title+(selected==='infra'?' · '+list[0].status:' · '+showDay(list[0].day)):'No matching local reports';
  }
  if(selected==='compare'){
    const n=instant(g);
    return n==null?'Too few comparable ads':(many?'Typical difference · ':'')+relative(Math.round(n));
  }
  if(selected==='ads'){
   const values=rates(g);
   return values.value?'₹'+num(values.value)+'/sq ft'+(many?' · median of '+values.count+(values.count===1?' ad':' ads'):' · '+values.basis):'Rate unavailable';
  }
  if(!at)return 'No reliable map position';
  const approx=overview?'Group centre':fuzzy(a)?'Area estimate':'At pin';
  if(selected==='elevation'){
   const m=overview?med(g.list.map(a=>a.alt).filter(Boolean)):a.alt;
   return m?'≈ '+num(m)+' m '+(overview?'· median at mapped ads':fuzzy(a)?'· broad area estimate':'at this pin'):'Height unavailable';
  }
  if(selected==='water')return at.ward?.[1]?at.ward[0]+' · '+num(at.ward[1])+' L/connection/day · May 2026':'No ward readings here';
  if(selected==='connect'){
   if(!overview&&(fuzzy(a)||a.pinWarning))return 'Area marker · precise pin needed for transit distances';
   const bus=at.bus?'Bus · '+at.bus.stop.name+' · '+dist(at.bus.d):BMTC.ready()?'No mapped stop within 2 km':'Bus data unavailable';
   const rail=at.metro?'Metro · '+at.metro.name+' · '+dist(at.metro.d):'No mapped station';
   return (overview?'Group centre · ':'')+bus+' / '+rail;
  }
  if(selected==='flood'){
    const delta=terrainAt(at.x,at.y);
    return approx+' · '+(at.drain?'drain '+dist(at.drain.d)+' away':'no mapped drain within 2 km')+(delta<=-5?' · lower terrain':'');
  }
  return '';
 }
 function relativeSurface(delta){
  if(delta==null)return 'Unavailable';
  return delta===0?'Near local mean':Math.abs(delta)+' m '+(delta<0?'below':'above')+' local mean';
 }
 function locationBody(a){
  const broad=fuzzy(a)||a.pinWarning,approx=a.precision==='Advertiser map'?'Approximate advertiser pin':a.precision;
  let body=dl([['Search area',friendly(a.scope)],['Location',a.lat?approx:'No reliable pin']]);
  if(!a.lat)return section('Location and buyer checks','map',body+'<p class="small">Get a precise pin before checking water, flood exposure, bus and Metro access or comparable properties.</p>');
  const pos=geo([a.lat,a.lon]),w=pos.ward,delta=terrainAt(pos.x,pos.y);
  if(!broad&&delta==null&&!low)loadLows().then(()=>{
   const root=$('detail');
   if(shownAd!==a||root.hidden)return;
   const value=root.querySelector('[data-terrain] dd:last-child');
   if(value)value.textContent=relativeSurface(terrainAt(pos.x,pos.y));
   const summary=root.querySelector('.layerSummary span');
   if(mode==='flood'&&summary)summary.textContent=layerFact({primary:a,ll:[a.lat,a.lon],list:[a]},'flood');
  });
  const warning=broad?'This is a general area marker. Distances to a specific property are unknown.':'Distances are straight-line estimates from an approximate pin. Confirm the building entrance.';
  body+='<p class="small">'+warning+' '+(a.location_source?link(a.location_source,'Location source'):'')+'</p>';
  body+=dl([['Surface estimate',a.alt?'≈ '+num(a.alt)+' m':'Unknown'],['Metro',!broad&&pos.metro?pos.metro.name+' · '+dist(pos.metro.d):null],['Major road',broad?null:pos.road?dist(pos.road.d):'No match within 2 km']]);
  if(!broad&&pos.metro)body+='<p class="small">'+esc(pos.metro.lines)+' Line · schematic network. Check '+link('https://english.bmrc.co.in/','BMRCL')+' for service and walking access.</p>';
  if(!broad)body+=BMTC.detail(pos.bus);
  const drainage=!ctx?'Drain data unavailable':broad?'Precise pin needed':pos.drain?dist(pos.drain.d)+' to mapped drain':'No drain mapped within 2 km';
  const drainageDetail=pos.water?(pos.water.name|| (pos.water.kind==='w'?'Wetland':'Lake'))+' · '+dist(pos.water.d):'No match within 2 km';
  return section('Location and access','map',body+metrics(a,pos))+
   section('Flood exposure','waves','<div data-terrain>'+dl([['Drainage',drainage],['Lake or wetland',broad||!ctx?null:drainageDetail],['Relative surface',broad?null:low?relativeSurface(delta):'Loading…']])+'</div>'+
    '<p class="small">Lower terrain and nearby drains warrant a site check. These indicators cannot predict flooding. Review access after rain, basement history and site levels. '+link(drainURL,'Drain and lake maps')+'</p>')+
   section('Water availability','drop',(w?dl([['Legacy ward',w[0]],['May 2026 use',w[1]?num(w[1])+' L/connection/day':'No comparable data'],['Connections',w[2]?num(w[2]):null],['Monitored borewells',w[3]?num(w[3])+' in ward':'No readings in snapshot']]):'<p class="copy">Outside the available ward data.</p>')+
   '<p class="small">Ward use is a consumption measure. Piped supply, borewell yield and tanker dependence are unverified here. Ask for summer bills. '+link(waterURL,'BWSSB dashboard data')+'</p>');
 }
 function belowPrice(a){
  let msg='';
  const h=(a.history||[]).filter(usable).sort((a,b)=>a.day.localeCompare(b.day)),first=h[0];
  if(usable(a)&&first&&first.asking!==a.asking){
   const rise=a.asking>first.asking;
   msg='<p class="priceChange">'+(rise?'Up ':'Down ')+num(Math.abs(a.asking/first.asking-1)*100,1)+'% since '+date(first.day)+' · '+price(first.asking,true)+'</p>';
  }
  return msg+section('Nearby asking rates','scale',compareBody(a));
 }
 function viewStories(which=mode){
  const visible=[...areaCenters].filter(([k,ll])=>map.getBounds().contains(ll)).map(([k])=>k);
  const here=[...new Set([...visible,...selection.filter(g=>!g.unplaced&&map.getBounds().contains(g.ll)).flatMap(scopes)])];
  const rows=stories(here,which);
  hideMenu();hideTip();shownAd=null;active=null;closeDot();
  const rest=stories([...areaCenters.keys()],which).filter(s=>!rows.includes(s));
  sheet('Bengaluru · Local reports','<h1>'+(which==='infra'?'Infrastructure':'Area news')+'</h1><p class="subtitle">'+rows.length+' in this view · '+(which==='infra'?'Status at the report date':'Potential benefits and concerns')+'</p>'+
   '<p class="small">Reports cover wider neighbourhoods. + indicates a potential benefit and − a concern. Dates and proposals can change.</p>'+cards(rows)+(rest.length?'<details '+(!rows.length?'open':'')+'><summary>Elsewhere in Bengaluru · '+rest.length+'</summary>'+cards(rest)+'</details>':''));
 }
 const guide={
   heat:['Price heatmap','Each eligible position contributes its median asking rate or total, according to the pin setting. Nearby positions carry more weight, fading to zero at about 1.2 km. Broad estimates, disputed pins and inactive ads are excluded. Colour is strongest where observations cluster. Unshaded areas have little or no evidence.'],
   land:['Land use','Tap any map point to inspect it. The colours show mapped use and cover, which can overlap. A conservation tag is a mapping label. This layer cannot establish the permitted use, boundary or approval of a particular property.'],
   ads:['Reading price pins','Pins keep the same units and colours when you switch layers. By default they show the asking rate per square foot. Groups show the median of the available rates. Each outline encloses mapped locations. Zoom in to split groups and out to combine them. The count includes all ads in the group. A dotted edge means the position is approximate. Choose Total price in Layers for the median area price or the lowest asking price in a street-level group.'],
   elevation:['Surface height','Estimated heights from Copernicus WorldDEM-30 include roofs and trees. A group summary uses the median of the mapped ads’ heights. Terrain shading does not establish slope or drainage on a plot.'],
   water:['Water availability','Darker wards show higher recorded use per connection in May 2026, across household and other connections. A connection may serve many homes. Grey means data is missing. Counts of monitored borewells reflect reporting, not whether a building has water.'],
   flood:['Flood exposure','Blue shading marks surface points at least 5 m below the average across the surrounding kilometre. Blue lines follow mapped drains. Blue rings indicate areas with flood or drainage reports. These are separate screening indicators. A blank map cannot rule out flooding.'],
   connect:['Connectivity','Tap blue bus symbols for BMTC routes. Coloured paths connect Metro stations schematically. Ochre highlights major roads. Distances are straight lines. Verify the walk, direction and current service.'],
   compare:['Relative asking rates','Teal marks rates at least 10% below comparable ads. Clay marks rates at least 10% above. Grey marks rates in between. A circle summarises available comparisons near its centre. An unshaded location has too few matches. We compare price per sq ft within 3.5 km for the same property type and area basis, within 35% of the size. Each comparison needs at least three other ads. Repeat listings are possible.']
 };
 function explainPrice(){
  const previous=mode;
  try{mode='ads';explain()}finally{mode=previous;paintPins()}
 }
 function explain(){
  if(mode==='infra'||mode==='news'){viewStories();return}
  hideMenu();hideTip();shownAd=null;active=null;
  const [heading,desc]=guide[mode];closeDot();
  let extra=mode==='flood'?link(drainURL,'MOD Foundation · drains, wetlands and lakes'):mode==='water'?link(waterURL,'BWSSB borewell dashboard'):mode==='connect'?link('https://english.bmrc.co.in/','BMRCL · service details'):'';
  if(mode==='land')extra+='<div class="planJump"><button data-plan="bda">BDA zoning</button><button data-plan="diff">Use differences</button></div>'+Surfaces.landKey()+Surfaces.refs();
  if(mode==='heat')extra+='<div class="heatKey">'+Surfaces.heatLegend().replace('id="heatCount"','')+'</div><p class="small">Prices blend smoothly between the endpoints. Choose one property type and area measurement for a more consistent comparison.</p>';
  if(mode==='water')extra+='<div class="legendRows">'+['Under 600','600 to under 800','800 to under 1,000','1,000 or more'].map((t,i)=>'<div class="bandLegend"><i style="background:'+['#BFDBDC','#89BCC6','#649CB8','#44729B'][i]+'"></i>'+t+' L/connection/day</div>').join('')+'</div>';
  if(mode==='connect')extra+=routes.map(r=>'<div class="bandLegend"><i style="background:'+r.color+'"></i>'+r.title+' Line</div>').join('')+BMTC.keyInfo();
  sheet('Map key','<h1>'+heading+'</h1><p class="copy" style="margin:14px 0">'+desc+'</p>'+extra+
   (mode==='flood'||mode==='water'?storySection([...areaCenters.keys()],mode):'')+
   section(scale().name,'price',scale().labels.map((label,i)=>'<div class="bandLegend"><i class="tone'+i+'"></i>'+label+'</div>').join('')+
    '<p class="small">Each range includes its lower limit. Grey means the selected figure is unavailable. A count is the number of ads, which may include repeated properties.</p>'));
 }
 function legend(){
  const v=$('legend'),cta=mode==='infra'||mode==='news',k=layer();
  const content={
   ads:'',land:'<i class="useKey"></i> Land key',heat:mode==='heat'?Surfaces.heatLegend():'',elevation:'730 m <i class="heightScale"></i> 1,005 m',
   water:'Use <i class="waterScale"></i> L/connection/day',flood:'<i class="inkLine"></i> Drains · lower terrain',
   infra:'Project updates',news:'<span class="good">+</span><span class="bad">−</span> Local reports',
   compare:'<span class="cheap">−10%</span> Nearby rate <span class="premium">+10%</span>'
  };
  $('layers').innerHTML=icon('layers')+'<span>'+k[2]+'</span>'+icon('down');
  $('layers').setAttribute('aria-label','Map layers · '+k[2]);
  const guide=$('about'),title=mode==='ads'?'How this map works':'How this layer works · '+k[2];
  guide.href=mode==='ads'?'#info':'#info/layer-'+mode;
  guide.setAttribute('aria-label',title);
  guide.title=title;
  v.hidden=mode==='ads';
  if(Plan.isPlan())return Plan.legend(v);
  if(mode==='connect')return BMTC.legend(v,explain);
  v.innerHTML='<button type="button" aria-label="'+esc(cta?'Browse '+k[2]:'About '+k[2])+'">'+content[mode]+icon(cta?'list':'info')+'</button>';
  v.querySelector('button').onclick=explain;
  if(mode==='flood')loadLows();
  if(mode==='land')Surfaces.ensure();
 }
 function tint({g,z,k,X,Y,visible,scan,drawLine}){
  if(Plan.isPlan()||['ads','elevation','heat','land'].includes(mode))return;
  const ring=(x,y,r,fill,stroke,w=1)=>{
    if(!visible(x,y,r+5))return;
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
  };
  const coords=ll=>{const [u,v]=toWorld(...ll);return [X(u),Y(v)]};
  const path=(p,c,s,w)=>{
   if(!scan(p[0]))return;
   g.beginPath();for(const r of p){drawLine(r);if(c)g.closePath()}
   if(c){g.fillStyle=c;g.fill('evenodd')}
   if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}
  };
  g.save();g.lineJoin='round';g.lineCap='round';
  if(mode==='water'&&ctx){
   for(const [,liters,,,poly] of ctx.wards){
    const c=!liters?'#CCCFCF52':liters<600?'#BFDBDC86':liters<800?'#89BCC69A':liters<1000?'#649CB8A6':'#44729BA1';
    path(poly,c,'#587A8A99',1.2);
   }
  }else if(mode==='flood'){
   if(lowMap)g.drawImage(lowMap,X(-2*8192),Y(-5*8192),14*8192*k,11*8192*k);
   for(const [kind,,poly] of ctx?.hydro||[]){
    const drain=kind==='p'||kind==='s';
    path(poly,drain?null:'#5A9BC979',drain?(kind==='p'?'#316C9CCD':'#4C82AEAA'):'#4685B6BD',drain?Math.max(kind==='p'?1.9:1,Math.min(5,k*22)):1.4);
   }
  }else if(mode==='connect'){
   for(const {pts,color} of routes){
    const width=Math.max(3.2,Math.min(7,k*70));
    for(const stroke of [false,true]){
      g.beginPath();for(const [,x,y] of pts)g.lineTo(X(x),Y(y));
      g.strokeStyle=stroke?color:'#FFFFFF';g.lineWidth=width+(stroke?0:3);g.stroke()
    }
    for(const [,x,y] of pts)ring(X(x),Y(y),Math.min(7,Math.max(3,z-8)),'white',color,2.2);
   }
  }else if(mode==='compare'){
   // Group comparisons in map-anchored cells, never extend colour to unsampled neighbourhoods.
   const cells=new Map(),cell=2**Math.round(Math.log2(87/k));
   for(const a of filtered()){
    const value=comparison(a);
    if(!value)continue;
    const [x,y]=toWorld(a.lat,a.lon);
    if(!visible(X(x),Y(y),135))continue;
    bucket(cells,Math.floor(x/cell)+'/'+Math.floor(y/cell),[x,y,value.pct]);
   }
   for(const list of cells.values()){
    const mean=i=>list.reduce((n,v)=>v[i]+n,0)/list.length;
    const x=X(mean(0)),y=Y(mean(1)),d=med(list.map(a=>a[2]));
    const col=d<=-10?'#3C8B80':d>=10?'#B7735A':'#76828A';
    ring(x,y,Math.min(60,29+Math.sqrt(list.length)*7),col+'53',col+'C0',1.3);
   }
  }
  if(['flood','news','infra'].includes(mode)){
   for(const [area,ll] of areaCenters){
    const s=stories([area]);
    if(!s.length)continue;
    const [x,y]=coords(ll),c=mode==='flood'?'#3B75A1':mode==='infra'?'#796695':s.some(v=>v.sign!==s[0].sign)?'#946B3F':s[0].sign>0?'#398166':'#AA6149';
    g.setLineDash([5,5]);ring(x,y,Math.max(24,Math.min(105,k*1200)),c+'13',c+'AA',1.7);
   }
  }
  g.restore();
 }
 function newsGlyph(g){
  if(!['news','infra'].includes(mode))return '';
  const list=stories(scopes(g));
  if(!list.length)return '';
  const signs=new Set(list.map(r=>r.sign));
  return '<span class="signal '+(mode==='infra'?'works':signs.size>1?'mixed':signs.has(1)?'good':'bad')+'">'+(mode==='infra'?icon('build'):signs.size>1?'±':signs.has(1)?'+':'−')+'</span>';
 }
 function menuHTML(){
  return '<div class="head"><h2>Map layers</h2><a class="indexLink" href="#info/guide-layers">Layer guide</a><button class="iconBtn close" aria-label="Close">'+icon('x')+'</button></div>'+
   '<div class="unitChoice" role="group" aria-label="Price shown on pins">'+
    [['rate','₹ / sq ft'],['total','Total price']].map(([key,title])=>'<button type="button" aria-pressed="'+(pinUnit===key)+'" data-unit="'+key+'">'+title+'</button>').join('')+'</div>'+
   layers.map(([v,ic,n,sub])=>'<button class="option '+(mode===v?'selected':'')+'" data-layer="'+v+'" aria-pressed="'+(mode===v)+'">'+icon(ic)+'<span class="layerText"><strong>'+n+'</strong><small>'+sub+'</small></span>'+(mode===v?'<span class="suffix">'+icon('check')+'</span>':'')+'</button>').join('')+
   '<button type="button" class="guideBtn" aria-label="Price colour key">'+priceKey()+'</button>'+
   '<a href="#info" class="readGuide">'+icon('info')+'How this map works</a>';
 }
 return {startup,init,update,dist,layer,hasLayer,layerFact,band,amount,rate,rates,tint,legend,menuHTML,explainPrice,newsGlyph,stories,scopes,storySection,registration,belowPrice,locationBody,builder,explain,feedback,rampHTML,comparison,recordMatches,geo,terrainAt,loadLows};
})();
