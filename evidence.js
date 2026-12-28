'use strict';
// Derive display records from the original observations on every refresh. An
// inferred coordinate must never become evidence for a later inference.
const Evidence=(()=>{
 const localKey='blr.adjusted.pins.v1';
 let userPins=new Map();
 function loadPins(){
  try{userPins=new Map(JSON.parse(localStorage.getItem(localKey)||'[]').filter(([id,pt])=>typeof id==='string'&&Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&cityBounds.contains(pt)))}catch{userPins=new Map()}
 }
 function setPin(id,ll){
  if(ll)userPins.set(id,ll);else userPins.delete(id);
  try{localStorage.setItem(localKey,JSON.stringify([...userPins]));return true}catch{return false}
 }
 const add=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 const distance=(a,b)=>Math.hypot((a.lat-b.lat)*111195,(a.lon-b.lon)*108400);
 function quantile(values,p){
  if(!values.length)return null;
  const idx=p*(values.length-1),l=Math.floor(idx),r=Math.ceil(idx);
  return Math.round(values[l]+(values[r]-values[l])*(idx-l));
 }
 function centre(rows){
  const median=k=>{const vals=rows.map(a=>a[k]).sort((a,b)=>a-b);return vals[Math.floor(vals.length/2)]};
  return {lat:median('lat'),lon:median('lon')};
 }
 const name=a=>normalize(a.project||a.name);
 function project(a){
  const key=name(a);
  return ['Apartment','Villa','Villament'].includes(a.category)&&key.length>=8&&key.split(' ').length>1&&
   key!==normalize(a.scope)&&key!==normalize(friendly(a.scope))&&key!==normalize(a.locality)&&
   !/\b(layout|block|phase \d+ [a-z]+ nagar|stage|sector|hobli|extension|village|sublocality|road|cross|main|colony|nagar|independent house)\b/.test(key);
 }
 function prepare(raw,registry){
  const list=raw.map(a=>({...a})),zones=new Map(),sites=new Map(),catalog=new Map(),offers=new Map();
  const seen=new Set();
  for(const p of registry){
   if(seen.has(p.reg_number))continue;
   seen.add(p.reg_number);add(catalog,normalize(p.project_name),p);
  }
  const siteKey=a=>[name(a),a.scope,a.category].join('|');
  // Keep source references separate so even a locally corrected ad cannot
  // move a neighbouring ad or validate another correction.
  for(const a of raw){
   if(!activity(a)||!a.lat||fuzzy(a))continue;
   add(zones,a.scope,a);
   if(project(a))add(sites,siteKey(a),a);
  }
  const centres=new Map([...zones].filter(([,v])=>v.length>=4).map(([k,v])=>[k,centre(v)]));
  for(const a of list){
   const own=userPins.get(idOf(a));
   if(own){
    a.previousPin=a.precision;a.precision='Your pin';[a.lat,a.lon]=own;
    a.location_source=null;a.alt=null;a.customPin=true;
   }
   if(!activity(a)||!project(a))continue;
   const vals=sites.get(siteKey(a))||[],records=catalog.get(name(a))||[];
   const p=records.length===1&&records[0].position_method==='project point'?records[0]:null;
   const reg=p&&p.latitude&&p.longitude?{lat:p.latitude,lon:p.longitude,alt:p.surface_m}:null;
   const near=centres.get(a.scope);
   const shared=vals.length>=2&&new Set(vals.map(a=>a.source)).size>=2&&vals.every(b=>distance(b,vals[0])<=180);
   const chosen=reg|| (shared?vals[0]:null);
   if(!own&&chosen&&near&&distance(chosen,near)<=5500&&(!a.lat||fuzzy(a))&&
     (!a.lat||distance(a,chosen)<3200)&&vals.every(v=>distance(v,chosen)<=350)){
    a.previousPin=a.precision||'Unpinned';
    a.lat=chosen.lat;a.lon=chosen.lon;a.alt=chosen.alt??null;
    a.precision='Project estimate';
    a.pinReason=reg?'Unique project name and nearby registry point · '+p.reg_number:'Matching project pins on '+[...new Set(vals.map(v=>v.source))].join(' and ');
    a.location_source=reg?'https://rera.karnataka.gov.in/':chosen.url;
   }else if(!own&&a.lat&&!fuzzy(a)&&reg&&distance(a,reg)>1000){
    a.pinWarning='The registry point for this name is over 1 km away. Check the project phase and entrance.';
   }
   if(Lens.rate(a)&&a.lat&&a.asking>0)add(offers,siteKey(a)+'|'+a.area+'|'+a.asking,a);
  }
  // Use complete linkage. One similar posting cannot join unrelated units
  // through a chain of partial matches. Never collapse repeated ads for plots.
  const rank=a=>(a.customPin?5:a.pinWarning?0:fuzzy(a)?1:a.precision==='Advertiser map'?4:a.pinReason?2:3);
  // Some catalogue fields drop half-bedrooms while their URL still says
  // e.g. resale-3-5-bhk. Treat disagreement as a reason to keep both ads.
  function bedrooms(a){
   const labels=new Set(a.bhk?[String(a.bhk)]:[]);
   const match=String(a.url||'').match(/(?:^|[\/-])(\d{1,2})(?:[.-](5))?-bhk(?:[/-]|$)/i);
   if(match)labels.add(match[1]+(match[2]?'.5':''));
   return [...labels];
  }
  const close=(a,b)=>a.source!==b.source&&new Set([...bedrooms(a),...bedrooms(b)]).size===1&&
   !a.pinWarning&&!b.pinWarning&&!(fuzzy(a)&&fuzzy(b))&&distance(a,b)<=125&&
   ((a.basis==='carpet')===(b.basis==='carpet'));
  for(const rows of offers.values()){
   if(rows.length<2)continue;
   const sets=[];
   for(const a of rows.sort((a,b)=>rank(b)-rank(a)||b.day.localeCompare(a.day)||idOf(a).localeCompare(idOf(b)))){
    const set=sets.find(group=>group.every(b=>close(a,b)));
    if(set)set.push(a);else sets.push([a]);
   }
   for(const set of sets)if(set.length>1){
    for(const a of set){
     a.matchSet=set.map(v=>({id:idOf(v),source:v.source,url:v.url,asking:v.asking,day:v.day,basis:v.basis,precision:v.precision}));
     a.basisConflict=new Set(set.map(a=>a.basis)).size>1;
     if(a!==set[0])a.repeatOf=idOf(set[0]);
    }
   }
  }
  return list;
 }
 function profile(list){
  const priced=list.filter(a=>Lens.rate(a)),values=priced.map(Lens.rate).sort((a,b)=>a-b);
  const n=priced.length,points=new Set(priced.filter(a=>a.lat).map(groupId)).size;
  const broad=priced.filter(a=>!a.lat||fuzzy(a)||a.pinWarning).length;
  const sources=new Set(priced.map(a=>a.source)).size;
  const types=new Map(),bases=new Map();
  for(const a of priced){add(types,a.category,a);add(bases,a.basis||'unspecified',a)}
  const split=m=>Array.from(m,([k,list])=>[k,list.length,Lens.rates({list}).value]).sort((a,b)=>b[1]-a[1]);
  const mixed=types.size>1||bases.size>1||bases.has('unspecified')||priced.some(a=>a.basisConflict);
  const confidence=!n?'No rates':n<5||points<3||broad>n/2||priced.some(a=>!activity(a))?'Limited':
   mixed?'Mixed':n>=12&&points>=5&&sources>=2&&broad<=n/4?'Strong':'Moderate';
  return {values,n,points,sources,broad,confidence,mixed,types:split(types),bases:split(bases),
    median:quantile(values,.5),low:quantile(values,.25),high:quantile(values,.75)};
 }
 const rupees=r=>r==null?'—':'₹'+num(r);
 const short=r=>r==null?'—':r<1000?rupees(r):'₹'+num(r/1000,1)+'k';
 function distribution(p){
  if(p.n<4)return '';
  const bars=Array(Math.min(18,Math.max(6,Math.round(1.6*Math.sqrt(p.n))))).fill(0);
  const first=Math.log(p.values[0]),last=Math.log(p.values[p.n-1]);
  const ratio=x=>last===first?.5:Math.max(0,Math.min(1,(Math.log(x)-first)/(last-first)));
  for(const v of p.values)bars[Math.round(ratio(v)*(bars.length-1))]++;
  const max=Math.max(...bars);
  return '<div class="rateSpread"><div class="sparkBars" aria-hidden="true">'+bars.map((n,i)=>{
   const rate=Math.exp(first+(last-first)*i/(bars.length-1));
   return '<i class="tone'+Lens.band(rate,'rate')+'" style="height:'+(n?Math.max(12,Math.round(n*100/max)):0)+'%"></i>';
  }).join('')+'<b style="left:'+Math.min(98,Math.max(2,100*ratio(p.median)))+'%"></b></div>'+
   '<div class="middleRange">Middle 50% <b>'+rupees(p.low)+' – '+rupees(p.high)+'</b></div></div>';
 }
 const confidence=p=>'<span class="qualityTag q'+p.confidence+'">'+p.confidence+' sample</span>';
 function breakdown(rows){
  return '<div class="rateRows">'+rows.map(([label,n,value])=>'<div><span>'+esc(label)+'</span><small>'+n+'</small><b>'+rupees(value)+'</b></div>').join('')+'</div>';
 }
 const pinLabel=a=>a.customPin?'Your pin':!a.lat?'No pin':a.pinWarning?'Pin conflict':fuzzy(a)?'Broad estimate':a.precision==='Advertiser map'?'Advertiser pin':a.precision==='Project estimate'?'Project estimate':'Approximate pin';
 function preview(g){
  const many=g.list.length>1,a=g.primary;
  if(!many)return '<div class="sampleLine"><span class="qualityTag">'+pinLabel(a)+'</span><span>'+esc(a.matchSet?a.matchSet.length+' portals':a.source)+'</span></div>';
  const p=profile(g.list),places=g.points?.length||1;
  const rows=p.types.length>1?p.types:p.bases.length>1?p.bases:[];
  return (p.n?distribution(p)+breakdown(rows.slice(0,4)):'')+
   '<div class="sampleLine">'+(p.n?confidence(p):'')+'<span>'+places+' location'+(places===1?'':'s')+' · '+new Set(g.list.map(a=>a.source)).size+' source'+(new Set(g.list.map(a=>a.source)).size===1?'':'s')+'</span></div>';
 }
 function expanded(list){
  const p=profile(list);
  if(!p.n)return '';
  const rows=p.types.length>1?p.types:p.bases;
  const repeats=list.filter(a=>a.matchSet&&!a.repeatOf).length;
  return '<div class="priceStudy"><div class="studyHead"><b>'+rupees(p.median)+'<small>/sq ft</small></b>'+confidence(p)+'</div>'+
   '<p class="small">'+p.n+' usable rate'+(p.n===1?'':'s')+' · '+p.points+' mapped position'+(p.points===1?'':'s')+' · '+p.sources+' source'+(p.sources===1?'':'s')+'</p>'+
   distribution(p)+'<div class="rateHead"><span>'+(p.types.length>1?'Type':'Area basis')+'</span><span>Ads</span><span>Median / ft²</span></div>'+breakdown(rows)+
   (p.types.length>1&&p.bases.length>1?'<details><summary>By area measurement</summary>'+breakdown(p.bases)+'</details>':'')+
   '<details><summary>What affects this sample?</summary><p class="small">'+p.broad+' of '+p.n+' rates have a broad, missing or disputed pin. '+(p.mixed?'It mixes property types or measurements, or has an unclear basis. Filter before comparing. ':'')+
   (repeats?repeats+' possible repeat group'+(repeats===1?'':'s')+'. ':'')+'Sample strength describes the available ads. It cannot verify a sale price.</p></details></div>';
 }
 function adInfo(a){
  const info=a.customPin?'Manually placed on this device. The original source is unchanged.':a.pinWarning||a.pinReason&&('Refined from '+a.previousPin+'. '+a.pinReason+'. Confirm the building and unit.')||
    (!a.lat?'No usable coordinates.':fuzzy(a)?'Only the surrounding area is known.':a.precision==='Advertiser map'?'The listing supplied this point. Verify the entrance.':'The pin is approximate.');
  return '<div class="adTrust"><div><b>'+pinLabel(a)+'</b><span>Seen '+esc(date(a.day))+'</span></div><p>'+esc(info)+'</p><div class="fixActions"><button id="adjustPoint">'+icon('location')+(a.lat?'Adjust pin':'Place pin')+'</button>'+(a.customPin?'<button id="restorePoint">Restore source</button>':'')+'</div></div>'+
    (a.matchSet?'<details class="twins" open><summary>Possible repeat · '+a.matchSet.length+' portals</summary><p class="small">Same named project, size and ask within 125 m. These could be different units. '+(a.basisConflict?'The area labels differ. ':'')+'Use Filters to show sources separately.</p>'+
     a.matchSet.map(m=>'<div>'+link(m.url,m.source)+'<small>'+esc(m.basis||'Basis unclear')+' · '+esc(price(m.asking,true))+'</small></div>').join('')+'</details>':'');
 }
 return {loadPins,setPin,prepare,profile,preview,expanded,adInfo,rupees,short,pinLabel};
})();
