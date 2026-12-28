'use strict';
const $=k=>document.getElementById(k);
const glyphs={
 bus:'<rect x="4" y="3" width="16" height="16" rx="4"/><path d="M4 12h16M8 19v2m8-2v2M8 15.5h.2m7.6 0h.2M4 7h16"/>',
 split:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 2v20M3 13l5-4 4 4m0 3 5-5 4 3"/>',
 streets:'<path d="M8 3 3 21M16 3l5 18M12 4v2m0 5v2m0 5v2"/>',
 widen:'<path d="M8 3v18m8-18v18M2 12h5m-2-3-3 3 3 3m12-3h5m-3-3 3 3-3 3"/>',
 draw:'<path d="M5 6l12-2 3 13-12 3-3-14"/><g fill="white"><circle cx="5" cy="6" r="2.4"/><circle cx="17" cy="4" r="2.4"/><circle cx="20" cy="17" r="2.4"/><circle cx="8" cy="20" r="2.4"/></g>',
 land:'<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16M3 12l6-2m6 3 6-2"/>',
 heat:'<circle cx="12" cy="12" r="2"/><path d="M6 14c-3-4 1-9 6-8s9 7 5 10-9 3-11-2ZM2 15C0 8 6 1 13 2s11 9 8 14S5 25 2 15Z"/>',
 undo:'<path d="m8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12h-3"/>',
 waves:'<path d="M2 6q3-3 5 0t5 0 5 0 5 0M2 12q3-3 5 0t5 0 5 0 5 0M2 18q3-3 5 0t5 0 5 0 5 0"/>',
 drop:'<path d="M12 2c-2 4-7 8-7 13a7 7 0 0 0 14 0c0-5-5-9-7-13Z M9 14a3 3 0 0 0 3 3"/>',
 train:'<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M9 15h.1m5.9 0h.1M9 18l-3 4m9-4 3 4M12 3v8"/>',
 build:'<path d="M3 21h18M7 21V3l4 3v15M3 7h18l-4-3H7M18 7v6m0 0a2 2 0 1 1-2 2M7 9l4 4-4 4"/>',
 scale:'<path d="M4 20V10h3v10zM11 20V4h3v16zM18 20v-7h3v7z"/>',
 news:'<path d="M6 20V4h15v14q0 2-2 2H5q-2 0-2-2V8h3M10 8h7m-7 4h7m-7 4h4"/>',
 search:'<circle cx="10.4" cy="10.4" r="6.9"/><path d="m16 16 5 5"/>',
 x:'<path d="M5 5l14 14M5 19 19 5"/>',
 sliders:'<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
 home:'<path d="M3.5 9.5 12 2.8l8.5 6.7V20a1 1 0 0 1-1 1h-5v-7h-5v7h-5a1 1 0 0 1-1-1z"/>',
 stack:'<path d="M3 21h18M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17m0-11h4.5V21M8 7h.5M11.5 7h.5m-4 4h.5m3 0h.5M8 15h.5m3 0h.5M10 21v-2"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 focus:'<path d="M12 2v3m0 14v3M2 12h3m14 0h3"/><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.3"/>',
 plus:'<path d="M4 12h16m-8-8v16"/>',minus:'<path d="M4 12h16"/>',
 layers:'<path d="M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 check:'<path d="m5 12 4.5 4.5L19.5 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
 map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
 location:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 terrain:'<path d="M2 19 10 4l5 9 3-5 5 11zM7 10l3 2 3-2"/>',
 villa:'<path d="m2 12 7-7 7 7m-12-2v10h10V10m-6 10v-5h3v5m8-4v5"/><path d="M16 9c0-3 1.5-6 3-6s3 5 3 7c0 3-1 5-3 5a3 3 0 0 1-2-1"/>',
 plot:'<path d="m3 16 7-11 11 3-4 12zM10 5v6l9 3m-9-3-7 5"/>',
 office:'<path d="M4 21V9m16 0v12M2 21h20m-20-12 3-6h14l3 6c0 3-4 4-5 1-1 3-4 3-5 0-1 3-4 3-5 0-1 3-5 2-5-1Zm7 12v-6h6v6"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 link:'<path d="m10 14 4-4m-7 1-2 2a4.4 4.4 0 0 0 6 6l2-2m-2-10 2-2a4.4 4.4 0 0 1 6 6l-2 2"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4"/>',
 notes:'<path d="M8 19H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-7l-5 3zM7 9h10M7 14h6"/>',
 list:'<path d="M9 6h12m-12 6h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
 price:'<path d="M6 4h12M6 9h12M8 4c8 0 8 10 0 10H6l8 7"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(glyphs[id]||glyphs.home)+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const esc=s=>String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const num=(v,n=0)=>Number(v).toLocaleString('en-IN',{maximumFractionDigits:n});
const price=(n,compact=false)=>n?'₹'+(n>=1e7?num(n/1e7,compact?2:4)+' Cr':num(n/1e5,2)+' L'):'Price unavailable';
const date=s=>s?new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}):'Unknown';
const link=(url,text)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+'</a>';
const mobile=()=>matchMedia('(max-width:760px)').matches;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const kindIcons={'All properties':'grid',Apartment:'stack',Plot:'plot',House:'home',Villa:'villa',Villament:'villa',Commercial:'office'};
const plural={'All properties':'All properties',Apartment:'Apartments',Plot:'Plots',House:'Houses',Villa:'Villas',Villament:'Villaments',Commercial:'Commercial'};
const asType=a=>(a.bhk?a.bhk+(/RK/.test(a.bhk)?' ':' BHK '):'')+a.category.toLowerCase();
const usable=a=>a.asking&&a.pricing!=='conflict';
const showsPrice=a=>usable(a)?price(a.asking):a.pricing==='conflict'?'Check price':'Price unavailable';
const size=a=>a.area?num(a.area)+' sq ft':'Size unavailable';
const normalize=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9\u0C80-\u0CFF]+/g,' ').trim();
const allType='All properties';
const mapCenter=[12.968,77.609];
const areaLabels={'NPKL':'Kempegowda Layout','Corridor':'Mysuru Road'};
const aliases={'Rajarajeshwari Nagar':'RR Nagar RR nagar Rajarajeshvari Nagar','JP Nagar':'J P Nagar Jayaprakash Nagar','HSR Layout':'H S R Layout','Electronic City':'Electronics City E City','Basavanagudi':'Basavangudi ಬಸವನಗುಡಿ','Indiranagar':'Indira Nagar','Jayanagar':'Jaya Nagar ಜಯನಗರ','Vijayanagar':'Vijaya Nagar','Kengeri':'ಕೆಂಗೇರಿ','Uttarahalli':'Uttarhalli','NPKL':'Nadaprabhu Kempegowda Layout'};
const friendly=a=>areaLabels[a]||a;
const stale=a=>data.today&&Date.parse(data.today)-Date.parse(a.day)>30*86400000;
const fuzzy=a=>!a.customPin&&/block|locality|landmark/i.test(a.precision);

let pinUnit='rate';
let data,map,atlas,markers,locations=[],active=null,stack=[],menu='',current='',type=allType,
 options={min:null,max:null,only:false,archive:false},selection=[],mode='ads',busy=false,selectedNode=null,placeDot=null;
let queue=[],timer=0,hover=-1;
const areaKey='no-position';
const areaCoordinate=[12.90791,77.47658];
const groupId=a=>a.lat?[a.lat.toFixed(5),a.lon.toFixed(5)].join('/'):areaKey;
function inBounds(a,o=options,t=type){
 if(!o.archive&&(a.state!=='unconfirmed'||stale(a)))return false;
 if(t===allType?a.category==='Commercial':t!==a.category)return false;
 if(o.only&&!a.lat)return false;
 if(o.precise&&(!a.lat||fuzzy(a)||a.pinWarning))return false;
 if(o.matchesOnly&&!a.matchSet)return false;
 if(o.basis&&(a.basis||'unspecified')!==o.basis)return false;
 if(a.repeatOf&&!o.repeats&&(!o.basis||a.matchSet?.some(m=>m.id===a.repeatOf&&m.basis===o.basis)))return false;
 if(o.min!=null||o.max!=null){
  if(!usable(a)||(o.min!=null&&a.asking<o.min*1e5)||(o.max!=null&&a.asking>o.max*1e5))return false;
 }
 return true;
}
function matches(a,q){
 if(!q)return true;
 if(q===a.scope||q===friendly(a.scope))return true;
 const key=normalize([a.name,a.category,plural[a.category],a.category==='Apartment'?'flat flats':'',a.source,a.scope,a.locality,friendly(a.scope),aliases[a.scope],
 a.name.startsWith('NPKL')?'Nadaprabhu Kempegowda Layout':'',a.category==='Plot'?'sites':'',a.bhk?asType(a):'',a.external_id, a.area, a.channel,
 a.locality||'',a.project||'',a.matchSet?.map(m=>m.source).join(' '),a.source==='Housing.com'?'housingcom':'',a.precision,a.category==='Apartment'? 'apartments':'',a.lat? '':'unpinned'].join(' '));
 return normalize(q).split(' ').every(w=>key.includes(w));
}
function filtered(o=options,t=type,q=current){return data.ads.filter(a=>inBounds(a,o,t)&&matches(a,q))}
const activity=a=>a.state==='unconfirmed'&&!stale(a);
function groupAds(list){
 let sets=new Map();
 for(const a of list){
  const key=groupId(a);
  if(!sets.has(key))sets.set(key,{key,ll:a.lat?[a.lat,a.lon]:areaCoordinate,unplaced:!a.lat,kind:'ad',area:!a.lat||fuzzy(a),list:[]});
  sets.get(key).list.push(a);
 }
 for(const g of sets.values()){
  g.list.sort((a,b)=>Number(activity(b))-Number(activity(a))||Number(!!usable(b))-Number(!!usable(a))||(a.asking||0)-(b.asking||0));
  g.primary=g.list[0];
  g.name=g.unplaced?'Unpinned listings':new Set(g.list.map(a=>a.name)).size>1?'Nearby listings':g.primary.name;
 }
 return Array.from(sets.values());
}
// Keep a moving, two-finger anchor. A completed gesture takes exactly one
// zoomDelta in the chosen direction, just like a click on the zoom controls.
function matchPinchToButtons(m){
 const touch=m.touchZoom;
 if(!touch?._onTouchMove||!touch._onTouchEnd)return;
 const move=touch._onTouchMove,end=touch._onTouchEnd;
 const threshold=Math.log(1.06),full=Math.log(1.22);
 touch._onTouchMove=function(event){
  if(!this._zooming||event.touches?.length!==2||!this._startDist)return;
  const get=m.getScaleZoom;
  // Leaflet computes finger separation and recentres the map inside move().
  // Interpolate only while the gesture is live. Ignore small two-finger drifts.
  m.getScaleZoom=(scale,from)=>{
   const change=Math.log(scale),magnitude=Math.abs(change);
   const step=Math.sign(change)*m.options.zoomDelta;
   this._buttonTarget=from+(magnitude>=threshold?step:0);
   return from+step*Math.min(1,magnitude/full);
  };
  try{return move.call(this,event)}finally{m.getScaleZoom=get}
 };
 touch._onTouchEnd=function(event){
  if(this._zooming&&this._moved&&this._buttonTarget!=null){
   const target=m._limitZoom(event.type==='touchcancel'?this._startZoom:this._buttonTarget);
   if(m.options.touchZoom!=='center'&&this._center&&target!==this._zoom){
    // Preserve the same geographic point below the gesture midpoint on release.
    const anchor=this._pinchStartLatLng;
    const offset=m.project(anchor,this._zoom).subtract(m.project(this._center,this._zoom));
    this._center=m.unproject(m.project(anchor,target).subtract(offset),target);
   }
   this._zoom=target;
  }
  this._buttonTarget=null;
  return end.call(this,event);
 };
}
let footprints=null,hovered=null,linger=0,tipDelay=0,touchAnchor=null;
function hideTip(){
 clearTimeout(linger);clearTimeout(tipDelay);
 if(hovered){hovered.removeAttribute('aria-describedby');hovered.closest('.pinWrap')?.classList.remove('previewing')}
 hovered=null;touchAnchor=null;
 footprints?.focus(null);
 $('preview').hidden=true;
}
function leaveTip(){clearTimeout(tipDelay);clearTimeout(linger);linger=setTimeout(hideTip,165)}
function previewContent(g,byTouch){
 const a=g.primary,many=g.list.length>1,v=Lens.layer(),r=Lens.rates(g);
 const name=g.name;
 const rate=r.value?'₹'+num(r.value)+'<small>/sq ft</small>':'Rate unavailable';
 const summary=many?(r.count?r.count+' of '+g.list.length+' ads with rates':g.list.length+' ads without rates'):
  [asType(a),size(a)].join(' · ');
 const basis=r.basis||(many?'':a.pricing==='conflict'?'Conflicting price':!usable(a)?'Missing asking price':'Missing area');
 return '<div class="previewRate">'+rate+(many&&r.count?'<em>Median</em>':'')+'</div>'+
  '<strong>'+esc(name)+'</strong><span>'+esc(summary)+(basis?'<br>'+esc(basis):'')+'</span>'+
  Evidence.preview(g)+
  (mode!=='ads'?'<div class="contextFact">'+icon(v[1])+'<span>'+esc(Lens.layerFact(g))+'</span></div>':'')+
  (byTouch?'<button type="button" class="openPreview">'+(many?'View listings':'View property')+'</button>':'');
}
function preview(g,btn,byTouch=false){
 if(menu||Zones.isBusy()||!btn.isConnected||map._animatingZoom)return;
 hideTip();hovered=btn;footprints?.focus(g.key);
 if(byTouch)touchAnchor=btn;
 btn.closest('.pinWrap')?.classList.add('previewing');
 const el=$('preview'),bounds=btn.getBoundingClientRect();
 el.innerHTML=previewContent(g,byTouch);
 el.classList.toggle('touchPreview',byTouch);el.classList.remove('tight');el.scrollTop=0;
 el.hidden=false;
 if(byTouch){
  el.querySelector('button').onclick=()=>choosePin(g);
  el.setAttribute('role','dialog');
 }else{el.setAttribute('role','tooltip');btn.setAttribute('aria-describedby','preview')}
 const right=innerWidth-panelSpace(),top=mobile()?119:bounds.left<630?83:10;
 el.style.maxHeight=Math.max(155,innerHeight-top-18)+'px';
 const floor=mobile()&&!$('detail').hidden?$('detail').getBoundingClientRect().top:innerHeight;

 if(mobile()&&el.offsetHeight+22>Math.max(bounds.top-top,floor-bounds.bottom))el.classList.add('tight');
 const x=Math.min(right-el.offsetWidth-9,Math.max(9,bounds.left+bounds.width/2-el.offsetWidth/2));
 // Keep the card outside the highlighted positions whenever space permits.
 let upper=bounds.top,lower=bounds.bottom;
 for(const p of g.points||[]){
  const {y}=map.latLngToContainerPoint(toPoint(...p));
  upper=Math.min(upper,y-16);lower=Math.max(lower,y+16);
 }
 const y=upper-el.offsetHeight-13;
 el.style.left=Math.max(8,x)+'px';
 const below=lower+12;
 const above=y>=top||(below+el.offsetHeight>floor-12&&upper-top>=floor-lower);
 let py=Math.max(8,Math.min(floor-el.offsetHeight-12,above?y:below));
 if(py<top||py<bounds.bottom&&py+el.offsetHeight>bounds.top){
  const side=bounds.left-el.offsetWidth-18>=8?bounds.left-el.offsetWidth-18:bounds.right+el.offsetWidth+18<=right-8?bounds.right+18:null;
  if(side!=null){el.style.left=side+'px';py=Math.max(top,Math.min(floor-el.offsetHeight-10,bounds.top-el.offsetHeight/2))}
  else{
   const roomAbove=bounds.top-top-12,roomBelow=floor-bounds.bottom-24;
   el.style.maxHeight=Math.max(155,Math.max(roomAbove,roomBelow))+'px';
   py=roomAbove>roomBelow?Math.max(top,bounds.top-el.offsetHeight-12):Math.max(top,Math.min(floor-el.offsetHeight-10,bounds.bottom+12));
  }
 }
 el.style.top=py+'px';
 el.onmouseenter=()=>clearTimeout(linger);el.onmouseleave=()=>{if(!byTouch)leaveTip()};
 if(mode==='flood')Lens.loadLows().then(()=>{if(hovered===btn)el.querySelector('.contextFact span').textContent=Lens.layerFact(g)});
}
function choosePin(g){
 hideTip();hideMenu();closeDot();active=g;stack=[];openGroup(g,true);
}
function wirePin(btn,g){
 btn.onpointerenter=e=>{if(e.pointerType==='mouse'&&!menu){clearTimeout(linger);clearTimeout(tipDelay);tipDelay=setTimeout(()=>preview(g,btn),120)}};
 btn.onpointerleave=e=>{if(e.pointerType==='mouse')leaveTip()};
 btn.onpointerdown=e=>{btn.dataset.touch=e.pointerType==='touch'||e.pointerType==='pen'?'yes':'no'};
 btn.onfocus=()=>{if(btn.matches(':focus-visible')&&btn.dataset.touch!=='yes')preview(g,btn)};
 btn.onblur=()=>{if(hovered===btn&&!touchAnchor)leaveTip()};
 btn.onclick=e=>{
  e.stopPropagation();
  if(Zones.select(g))return;
  if(btn.dataset.touch==='yes'&&e.detail!==0&&touchAnchor!==btn&&$('detail').hidden){hideMenu();preview(g,btn,true);return}
  choosePin(g);
 };
 btn.onmousedown=e=>e.stopPropagation();
 if(!btn.dataset.ready){
  // Single taps on a badge belong to the badge. Let two fingers reach the map.
  L.DomEvent.disableClickPropagation(btn);
  L.DomEvent.off(btn,'touchstart',L.DomEvent.stopPropagation);
  btn.addEventListener('touchstart',event=>{if(event.touches.length===1)event.stopPropagation()},{passive:true});
  btn.dataset.ready='true'
 }
}
function initZoom(){
 const w=innerWidth,h=innerHeight;
 return mobile()?(innerHeight<780?11.05:11.25):Math.min(12.15,Math.max(11.25,Math.log2(Math.min(w*1.405/.48,h*1.37/.36))));
}
const cityBounds=L.latLngBounds([12.716,77.30],[13.215,77.91]);
function panelSpace(){
 return mobile()||$('detail').hidden?0:map.getSize().x-$('detail').offsetLeft;
}
function bottomSpace(){
 return mobile()&&!$('detail').hidden?$('detail').offsetHeight+$('credits').offsetHeight:0;
}
function syncMapBounds(){
 // Keep the whole city reachable in the visible portion of the map when
 // a side panel or a phone sheet obscures the rest of the viewport.
 const east=cityBounds.getEast()+panelSpace()*360/map.options.crs.scale(map.getZoom());
 const below=bottomSpace(),sw=cityBounds.getSouthWest(),bounds=map.options.maxBounds;
 const south=below?map.unproject(map.project(sw).add([0,below])).lat:sw.lat;
 if(bounds.getEast()!==east||bounds.getSouth()!==south)
  map.setMaxBounds([[south,sw.lng],[cityBounds.getNorth(),east]]);
}
function onViewport(){requestAnimationFrame(()=>{map.invalidateSize();syncMapBounds();if(!busy)paintPins()})}
function loadApp(){
 map=L.map('map',{attributionControl:false,zoomControl:false,minZoom:10.35,maxZoom:18,zoomSnap:.05,zoomDelta:.8,zoomAnimation:!reduced,markerZoomAnimation:!reduced,
   wheelPxPerZoomLevel:66,bounceAtZoomLimits:false,scrollWheelZoom:true,preferCanvas:true,maxBounds:cityBounds,maxBoundsViscosity:.94,worldCopyJump:false,keyboard:true
 }).setView(mapCenter,initZoom(),{animate:false});
 matchPinchToButtons(map);Lens.init();
 atlas=new paintMap().addTo(map);
 markers=L.layerGroup().addTo(map);
 footprints=Areas.renderer(map);Zones.init();Plan.init();
 names.labels.forEach(([cls,x,y,n])=>{if(x> -16384&&x<98304&&y> -40960&&y<49152&&['metro','suburb','village','neighbourhood','quarter','lake','station','university','hospital','park','mall'].includes(cls))locations.push([n,cls,toPoint(x,y)])});
 data.ads.forEach((a,i)=>a.index=i);data.projects.forEach((p,i)=>p.index=i);
 map.on('movestart',hideTip);
 map.on('moveend',()=>{if(!busy)paintPins()});
 map.on('zoomstart',()=>{$('map').classList.add('zooming')});
 map.on('zoomend',()=>{
  syncMapBounds();$('map').classList.remove('zooming');
  if(active&&!active.saved&&!active.unplaced&&!shownAd&&!$('detail').hidden){
   const now=Areas.groups(filtered(),map.getZoom()).find(g=>g.key===active.key);
   if(!now){hideSheet();active=null;stack=[]}
  }
 });
 map.on('click',e=>{
  if(Zones.tap(e.latlng))return;
  if(menu)hideMenu();
  else if(touchAnchor)hideTip();
  else if(Plan.isPlan())Plan.probe([e.latlng.lat,e.latlng.lng]);
  else if(mode==='land')Surfaces.probe([e.latlng.lat,e.latlng.lng]);
  else closeDetail();
 });
 map.on('dragstart',()=>{if(menu)hideMenu()});
 map.on('popupopen',hideMenu);
 window.addEventListener('resize',onViewport);
 $('in').onclick=()=>map.zoomIn(map.options.zoomDelta);$('out').onclick=()=>map.zoomOut(map.options.zoomDelta);
 MyLocation.init();
 refresh();setupControls();
 $('loading').hidden=true;
 window.addEventListener('atlas-show-layer',e=>applyLayer(e.detail?.key,e.detail?.example));
 const params=new URLSearchParams(location.search);
 if(params.has('layer'))applyLayer(params.get('layer'),params.get('example')==='1');
}
function say(msg,reset=false){
 const el=$('message');clearTimeout(timer);el.textContent=msg;
 if(reset){
  const b=document.createElement('button');b.textContent='Reset';b.onclick=resetAll;el.appendChild(b);
 }
 el.hidden=false;timer=setTimeout(()=>{el.hidden=true},reset?7500:3600);
}
function closeDot(){if(placeDot){placeDot.remove();placeDot=null}}
function fitAll(){
 closeDot();let groups=groupAds(filtered());
 if(!groups.length){say('No results for these filters.',true);return}
 const pts=groups.filter(g=>!g.unplaced).map(g=>g.ll);
 if(!pts.length){active=groups[0];openGroup(active,false);return}
 if(pts.length===1){map.setView(pts[0],15,{animate:!reduced});return}
 const bounds=L.latLngBounds(pts);
 map.fitBounds(bounds,{paddingTopLeft:mobile()?[62,142]:[106,112],paddingBottomRight:mobile()?[58,112]:[100,95],maxZoom:16,animate:false});
}
function markerDesign(g,z){
 const n=g.list.length,a=g.primary;
 if(g.unplaced)return {text:n+' unpinned',title:n+' unpinned',cls:'unplaced',width:126};
 const amount=Lens.amount(g),band=Lens.band(amount),perFoot=pinUnit==='rate';
 const t=perFoot?(amount?'₹'+num(amount):'No rate'):amount?price(amount,true):a.pricing==='conflict'?'Check price':'No price';
 const unit=perFoot&&amount;
 const kind=n>1?(perFoot?'Median rate':g.overview?'Median ask':'Lowest ask'):a.precision;
 const title=g.name+' · '+t+(unit?'/sq ft':'')+(n>1?' · '+n+' ads':'')+' · '+kind;
 const cls='tone'+band+(g.area?' area':'')+(n>1?' multi':'');
 const text='<span>'+esc(t)+(unit?'<small>/ft²</small>':'')+'</span>'+(n>1?'<b>'+n+'</b>':'')+Lens.newsGlyph(g);
 const width=23+t.length*(mobile()?7.6:8.6)+(unit?23:0)+(n>1?(n>=100?34:28):0);
 return {text,title,cls,width};
}
function typical(group) {
 const values=group.list.filter(a=>usable(a)&&activity(a)).map(a=>a.asking).sort((a,b)=>a-b);
 const m=values.length>>1;
 return values.length?(values.length%2?values[m]:Math.round((values[m-1]+values[m])/2)):null;
}
const tipSet=new Map();
function paintPins(){
 if(!map||!markers)return;
 const z=map.getZoom();
 $('in').disabled=z>=map.getMaxZoom();$('out').disabled=z<=map.getMinZoom();
 const results=filtered();
 Surfaces.sync(results);
 const groups=Areas.groups(results,z,$('detail').hidden?null:shownAd);
 selection=groups;
 const area=groups.find(g=>g.unplaced);
 const free=$('unplaced');
 free.hidden=!area||!$('detail').hidden||mode!=='ads';
 if(!free.hidden){
   const str=area.list.length+' unpinned';
   if(free.textContent!==str)free.innerHTML=icon('list')+str;
   free.setAttribute('aria-label',str+' ads');
   free.onclick=()=>{hideMenu();closeDot();active=area;openGroup(area,false)};
 }
 const avoid=[],s=map.getSize(),mapped=[];
 const covered=panelSpace(),right=s.x-covered-(covered?6:0);
 const sheetSpace=bottomSpace(),bottom=s.y-sheetSpace;
 const chosen=g=>active&&g.key===active.key;
 const visible=p=>p.x>=0&&p.x<=right&&p.y>=0&&p.y<=bottom;
 for(const group of groups){
  if(group.unplaced)continue;
  let anchor=group.ll,xy=map.latLngToContainerPoint(anchor);
  // At the edge use a visible constituent as the tether without changing membership.
  if(!visible(xy)){
   if(!group.mixed)continue;
   const positions=group.points.map(p=>toPoint(...p)).map(ll=>({ll,xy:map.latLngToContainerPoint(ll)})).filter(v=>visible(v.xy));
   if(!positions.length)continue;
   const best=positions.reduce((a,b)=>a.xy.distanceTo(xy)<b.xy.distanceTo(xy)?a:b);
   anchor=best.ll;xy=best.xy;
  }
  mapped.push({...group,xy,anchor});
 }
 mapped.sort((a,b)=>Number(!!chosen(b))-Number(!!chosen(a))||Number(!!a.area)-Number(!!b.area)||Number(!!b.unplaced)-Number(!!a.unplaced)||Number(!!usable(b.primary))-Number(!!usable(a.primary))||b.list.length-a.list.length);
 let placed=[];
 const here=MyLocation.point();
 const position=here?{...map.latLngToContainerPoint(here),w:22,h:22}:null;
 if(position)avoid.push([position.x-14,position.y-14,position.x+14,position.y+14]);
 let widthLabel;
 if(placeDot?.options.busIndex!=null){
   const {x,y}=map.latLngToContainerPoint(placeDot.getLatLng());
   widthLabel={x,y,w:38,h:38};
 }
 if(placeDot?.options.planWidth){
   const {x,y}=map.latLngToContainerPoint(placeDot.getLatLng());
   widthLabel={x,y,w:58,h:28};
   avoid.push([x-33,y-18,x+33,y+18]);
 }
 const close=(a,b,dx=mobile()?13:8,dy=mobile()?12:8)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+dx&&Math.abs(a.y-b.y)<(a.h+b.h)/2+dy;
 for(const g of mapped){
  const {x,y}=g.xy;if(x<0||y<0||x>right||y>bottom)continue;
  let slot;
  const d=markerDesign(g,z);
  const h=mobile()?32:35;
  const candidates=[[0,0],[0,45],[0,-43],[-35,-27],[35,-27],[-39,30],[39,30],[-64,0],[64,0]];
  const border=6+d.width/2;
  const gutter=mobile()?7:10;
  const offsetX=Math.round(Math.max(border,Math.min(x,right-border))-x);
  const offsetY=y<h+gutter+6?h+gutter+6-y:y>bottom-24?bottom-24-y:0;
  const shifts=[[offsetX,offsetY],...candidates];
  for(const dy of [50,-50,78,-78,104,-104,132,-132]){
   for(const dx of [0,-47,47,-90,90])shifts.push([dx+offsetX,dy+offsetY]);
  }
  for(const [dx,dy] of shifts){
    const c={x:x+dx,y:y+dy-h/2-5,w:d.width,h,dx,dy};
    if(c.x-c.w/2<3||c.x+c.w/2>right-3||c.y-h/2<3||c.y+h/2>bottom-(sheetSpace?4:16))continue;
    if(sheetSpace&&c.y-h/2<72)continue;
    if(mobile()&&!sheetSpace&&!chosen(g)&&(c.y<76||c.y<126&&c.x-c.w/2<185||c.y>s.y-95&&c.x-c.w/2<193||c.y>s.y-265&&c.x+c.w/2>s.x-65))continue;
    if(!chosen(g)&&c.y>s.y-265&&c.x+c.w/2>right-70)continue;
    if(!mobile()&&!chosen(g)&&c.y<94&&(c.x-c.w/2<623||c.x+c.w/2>right-210))continue;
    if(mobile()&&!sheetSpace&&!chosen(g)&&c.y<132&&c.x+c.w/2>right-180)continue;
    if(!chosen(g)&&c.y>s.y-98&&c.x-c.w/2<270)continue;
    if((position&&close(position,c))||(widthLabel&&close(widthLabel,c))||placed.some(q=>close(q.slot,c)))continue;
    slot=c;break;
  }
  // Never fold another area into this price just to make a label fit.
  // A tighter second pass is useful on narrow phones or near a map edge.
  if(!slot){
   for(let row=0;row<8&&!slot;row++)for(const sign of [1,-1]){
    const ty=y-h/2-5+sign*row*(h+8);
    if(ty<(sheetSpace?92:mobile()?137:104)||ty>bottom-(sheetSpace?25:59))continue;
    const minX=border,maxX=right-border-(ty>s.y-265?66:0);
    let best=Infinity;
    for(let tx=minX;tx<=maxX;tx+=10){
     const c={x:tx,y:ty,w:d.width,h,dx:tx-x,dy:ty-y+h/2+5};
     const cost=Math.hypot(c.dx,c.dy);
     if(cost>180||cost>=best||(position&&close(position,c,4,5))||(widthLabel&&close(widthLabel,c,4,5))||placed.some(q=>close(q.slot,c,4,5)))continue;
     if(ty>s.y-99&&tx-c.w/2<243)continue;
     best=cost;slot=c;
    }
    if(slot)break;
   }
  }
  if(!slot)continue;
  placed.push({g,slot,d});
 }
 const keep=new Set();
 for(const placedPin of placed){
   const {slot,g,d}=placedPin;
   keep.add(g.key);
   avoid.push([slot.x-slot.w/2-4,slot.y-slot.h/2-3,slot.x+slot.w/2+4,slot.y+slot.h/2+7]);
   const dx=slot.dx,dy=slot.dy-5;
   let lead='';
   if((dx||slot.dy)&&!g.unplaced){
    const endY=dy-slot.h/2,len=Math.hypot(dx,endY),angle=Math.atan2(endY,dx);
    lead='<span class="tether" style="width:'+len+'px;transform:rotate('+angle+'rad)"></span><span class="target"></span>';
   }
   const contents=lead+'<button class="bubble '+d.cls+(dx||slot.dy?' moved':'')+'" aria-label="'+esc(d.title)+'" style="left:'+dx+'px;top:'+dy+'px">'+d.text+'</button>';
   let item=tipSet.get(g.key);
   if(!item){
    const marker=L.marker(g.anchor,{keyboard:false,bubblingMouseEvents:false,interactive:false,icon:L.divIcon({className:'pinWrap',html:contents,iconSize:[0,0],iconAnchor:[0,0]})}).addTo(markers);
    item={marker,contents};tipSet.set(g.key,item);
   }
   if(!item.marker.getLatLng().equals(g.anchor))item.marker.setLatLng(g.anchor);
   const el=item.marker.getElement();if(contents!==item.contents){el.innerHTML=contents;item.contents=contents}
   el.classList.toggle('selected',!!chosen(g));
   const btn=el.querySelector('button');
   btn.dataset.coverage=g.key;wirePin(btn,g);
 }
 for(const [key,val] of tipSet)if(!keep.has(key)){markers.removeLayer(val.marker);tipSet.delete(key)}
 if(hovered&&!hovered.isConnected)hideTip();
 footprints.paint(placed.map(v=>v.g),z,active?.key,hovered?.dataset.coverage);
 BMTC.paint(avoid,right,bottom);
 atlas.avoid=avoid;atlas.request();
 $('live').textContent=groups.reduce((n,g)=>n+g.list.length,0)+' advertisements';
}
function recenter(ll){
 if(!ll)return;
 const s=map.getSize();
 // Centre the selected area between the controls and the listing details.
 const offset=mobile()?L.point(0,46-bottomSpace()/2):L.point(-panelSpace()/2,12);
 const dest=map.unproject(map.project(ll).subtract(offset));
 map.panTo(dest,{animate:!reduced,duration:.27});
}
function resetAll(){
 MyLocation.clear();
 type=allType;mode='ads';pinUnit='rate';options={min:null,max:null,only:false,archive:false};current='';$('query').value='';
 hideMenu();closeDetail();closeDot();$('message').hidden=true;map.setView(mapCenter,initZoom(),{animate:false});refresh();
}
function refresh(doFit=false){
 $('typeTitle').textContent=plural[type];
 $('type').querySelector('span').innerHTML=icon(type===allType?'home':kindIcons[type]);
 $('type').classList.toggle('filtered',type!==allType);
 $('tune').classList.toggle('changed',Object.values(options).some(t=>t!==null&&t!==false));
 $('erase').hidden=!$('query').value;
 atlas.terrain=mode==='elevation';
 Lens.legend();
 $('query').placeholder=mode==='connect'?'Search area, project or stop':'Search an area or project';
 $('query').setAttribute('aria-label','Search by place, project, bus stop or source');
 if(doFit)fitAll();paintPins();
}
function displayMenu(id){
 if(id)hideTip();
 menu=id;
 for(const [key,btn] of [['filters','tune'],['types','type'],['results','query'],['layerMenu','layers']]){
   $(key).hidden=key!==id;$(btn).setAttribute('aria-expanded',String(key===id));
 }
 $('stage').classList.toggle('haspopup',id==='results'||id==='filters');
 if(id)$(id).scrollTop=0;
}
function hideMenu(){
 displayMenu('');
 if(document.activeElement===$('query'))$('query').blur();
}
function types(){
 if(menu==='types'){hideMenu();return}
 const comparing=Zones.isOpen();closeDetail();closeDot();
 const keys=Object.keys(plural);
 $('types').innerHTML=keys.map(t=>'<button class="option '+(t===type?'selected':'')+'" data-kind="'+esc(t)+'">'+icon(kindIcons[t])+esc(plural[t])+'<span class="suffix">'+(t===type?icon('check'):filtered(options,t).length)+'</span></button>').join('');
 displayMenu('types');
 $('types').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{type=btn.dataset.kind;hideMenu();refresh(!comparing);if(comparing)Zones.open(true)});
}
function layers(){
 if(menu==='layerMenu'){hideMenu();return}
 hideTip();
 $('layerMenu').innerHTML=Lens.menuHTML();
 displayMenu('layerMenu');
 $('layerMenu').querySelector('.close').onclick=hideMenu;
 $('layerMenu').querySelectorAll('.readGuide,.indexLink').forEach(a=>a.onclick=()=>{hideMenu();$('layers').focus({preventScroll:true})});
 $('layerMenu').querySelectorAll('[data-unit]').forEach(el=>el.onclick=()=>{
  pinUnit=el.dataset.unit;
  hideMenu();refresh();
  $('live').textContent=pinUnit==='rate'?'Pins show rupees per square foot':'Pins show total asking prices';
  $('layers').focus({preventScroll:true});
 });
 $('layerMenu').querySelector('.guideBtn').onclick=()=>{hideMenu();Lens.explainPrice()};
 $('layerMenu').querySelectorAll('[data-layer]').forEach(el=>el.onclick=()=>applyLayer(el.dataset.layer));
}
function applyLayer(next,example=false){
 if(!Lens.hasLayer(next))return;
 if(Zones.isBusy()){say('Finish or cancel the current map edit first.');return}
 hideMenu();
 if(next!==mode){
   mode=next;refresh();
   if(!$('detail').hidden&&active){
    if(shownAd)openAd(shownAd,backGroup||active,false,true);
    else if(active.list)openGroup(active,false);
   }else if(!$('detail').hidden&&!Zones.isOpen())closeDetail();
   $('live').textContent=Lens.layer()[2]+' · prices unchanged';
 }
 if(example){if(next==='connect')BMTC.example();else Plan.showExample(next)}
}
function filters(){
 if(menu==='filters'){hideMenu();return}
 const comparing=Zones.isOpen();closeDetail();closeDot();
 const presets=[['Up to ₹1 Cr',null,100],['₹1–2 Cr',100,200],['₹2–3 Cr',200,300],['₹3 Cr+',300,null]];
 $('filters').innerHTML='<div class="head"><h2>Filters</h2><button class="iconBtn close" aria-label="Close filters">'+icon('x')+'</button></div><p class="boxTitle">Total asking price in ₹ lakh</p><div class="flex"><label class="field">₹<input type="number" id="min" min="0" inputmode="decimal" aria-label="Minimum price in lakh" placeholder="Min" value="'+(options.min??'')+'"></label><span>–</span><label class="field">₹<input type="number" min="0" id="max" inputmode="decimal" aria-label="Maximum price in lakh" placeholder="Max" value="'+(options.max??'')+'"></label></div><div class="chips" style="margin-top:10px">'+presets.map(([n],i)=>'<button data-preset="'+i+'">'+n+'</button>').join('')+'</div><div class="checks"><label><input id="only" type="checkbox" '+(options.only?'checked':'')+'> Hide unpinned ads</label><label><input id="archive" type="checkbox" '+(options.archive?'checked':'')+'> Include older, inactive and sold ads</label></div><div class="actions"><button class="textbtn" id="resetFilters">Clear</button><button class="solid" id="apply">Apply</button></div>';
 const check=(key,label)=>'<label><input type="checkbox" id="'+key+'" '+(options[key]?'checked':'')+'> '+label+'</label>';
 const group=$('filters').querySelector('.checks');
 group.insertAdjacentHTML('beforebegin','<label class="measure">Area measurement<select id="basis"><option value="">All measurements</option>'+
    ['plot','carpet','built-up','super built-up','covered','saleable','unspecified'].map(k=>'<option value="'+k+'" '+(options.basis===k?'selected':'')+'>'+k[0].toUpperCase()+k.slice(1)+'</option>').join('')+'</select></label>');
 group.insertAdjacentHTML('afterbegin',check('precise','Hide broad or disputed pins')+check('repeats','Show possible repeats separately')+check('matchesOnly','Only possible cross-portal repeats'));
 displayMenu('filters');
 const val=id=>$(id).value===''?null:Number($(id).value);
 const parse=()=>({min:val('min'),max:val('max'),basis:$('basis').value,precise:$('precise').checked,repeats:$('repeats').checked,matchesOnly:$('matchesOnly').checked,only:$('only').checked,archive:$('archive').checked});
 const update=()=>{
  const o=parse(),n=filtered(o).length;
  $('apply').disabled=o.min<0||o.max<0||(o.min!=null&&o.max!=null&&o.min>o.max);
  $('apply').textContent=$('apply').disabled?'Check price range':'Show '+n+(n===1?' ad':' ads');
  $('filters').querySelectorAll('[data-preset]').forEach(el=>{const [,a,b]=presets[+el.dataset.preset];el.classList.toggle('selected',a===o.min&&b===o.max)});
 };
 $('filters').querySelector('.close').onclick=hideMenu;
 $('filters').querySelectorAll('input,select').forEach(el=>el.oninput=update);
 $('filters').querySelectorAll('[data-preset]').forEach(el=>el.onclick=()=>{const [,a,b]=presets[+el.dataset.preset];$('min').value=a??'';$('max').value=b??'';update()});
 $('apply').onclick=()=>{options=parse();hideMenu();refresh(!comparing);if(comparing)Zones.open(true)};
 $('resetFilters').onclick=()=>{$('min').value=$('max').value='';$('basis').value='';$('only').checked=$('archive').checked=$('precise').checked=$('repeats').checked=$('matchesOnly').checked=false;update()};
 update();
}
function hideSheet(){
 $('detail').hidden=true;$('stage').classList.remove('hassheet');$('detail').classList.remove('tall');$('detail').style.height='';syncMapBounds();
}
function closeDetail(){
 hideTip();
 shownAd=null;hideSheet();active=null;stack=[];closeDot();paintPins();
}
function buyerCheck(text){
 return '<p class="small buyerCheck">'+esc(text)+' <a href="#info/guide-limits">Disclaimer</a></p>';
}
function sheet(label,body,prev=null){
 hideTip();
 const root=$('detail');
 root.innerHTML='<button class="dragHandle" aria-label="Expand or collapse details"></button><div class="topline">'+(prev?'<button class="viewAll">'+icon('list')+esc(prev.label)+'</button>':'<span class="label">'+icon('location')+esc(label)+'</span>')+'<button class="iconBtn close" id="closeDetail" aria-label="Close details">'+icon('x')+'</button></div><div class="scroll" tabindex="0">'+body+'</div>';
 root.hidden=false;$('stage').classList.add('hassheet');syncMapBounds();
 $('closeDetail').onclick=closeDetail;
 if(prev)root.querySelector('.viewAll').onclick=prev.fn;
 const layerSummary=root.querySelector('.layerSummary');
 const isKey=label==='Map key'||label==='Bengaluru · Local reports'||label===Lens.layer()[2];
 if(layerSummary||isKey){
   const a=document.createElement('a');
   a.className='layerMethod';
   a.href='#info/layer-'+mode;
   a.innerHTML=icon('info')+'How this layer works';
   const target=layerSummary||root.querySelector('.scroll h1');
   if(target)target.insertAdjacentElement('afterend',a);
 }
 const grip=root.querySelector('.dragHandle');
 let y=0,h=0,moved=false;
 function toggle(v){root.style.height='';root.classList.toggle('tall',v)}
 grip.onclick=()=>{if(!moved)toggle(!root.classList.contains('tall'));moved=false};
 grip.onpointerdown=e=>{y=e.clientY;h=root.offsetHeight;moved=false;grip.setPointerCapture(e.pointerId)};
 grip.onpointermove=e=>{if(!grip.hasPointerCapture(e.pointerId))return;let dy=y-e.clientY;if(Math.abs(dy)>6)moved=true;if(moved)root.style.height=Math.max(120,h+dy)+'px'};
 grip.onpointerup=e=>{
  if(!moved)return;
  if(e.clientY-y>94&&!root.classList.contains('tall')){closeDetail();return}
  toggle(e.clientY<y);
 };
 root.querySelector('.scroll').scrollTop=0;
 $('live').textContent=root.querySelector('h1').textContent;
 root.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>BMTC.fromProperty(+b.dataset.stop));
 root.querySelectorAll('[data-stop-example]').forEach(b=>b.onclick=BMTC.example);
 root.querySelectorAll('[data-ad]').forEach(b=>b.onclick=()=>openAd(data.ads[+b.dataset.ad],active,false));
 root.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>{
  const ad=shownAd,group=backGroup||active;
  openProject(data.projects[+b.dataset.project],null,true,ad?{label:'Back to property',fn:()=>{active=group;openAd(ad,group,true)}}:null);
 });
 paintPins();
}
function section(name,ico,content){return '<section class="section"><h2>'+icon(ico)+esc(name)+'</h2>'+content+'</section>'}
function dl(rows){return '<dl>'+rows.filter(r=>r[1]!==null&&r[1]!==undefined&&r[1]!=='').map(([a,b])=>'<dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd>').join('')+'</dl>'}
function openGroup(g,pan){
 shownAd=null;
 if(g.list.length===1){
  if(g.kind==='reg')openProject(g.primary,g,pan);else openAd(g.primary,g,pan);
  return;
 }
 const reg=g.kind==='reg';
 let content='<h1>'+esc(g.name)+'</h1><p class="subtitle">'+g.list.length+(reg?' registrations':' ads')+(g.unplaced?' without a reliable map position':g.overview?' in this area':g.mixed?' near this point':reg?' here':' at this approximate location')+'</p>';
 if(g.unplaced)content+='<p class="small" style="margin-top:9px">These ads have no reliable location. Search by area to narrow the list.</p>';
 if(!reg)content+=buyerCheck('Prices reflect asking amounts. Multiple ads can describe the same home or plot.');
 if(!reg&&!g.unplaced&&g.points)content+='<p class="areaNote">'+icon('location')+esc(g.points.length>1?g.points.length+' mapped locations · approximate coverage':'One approximate location')+'</p>';
 if(!reg&&!g.unplaced&&!g.saved&&g.points?.length)content+='<button id="lockArea" class="saveBoundary">'+icon('draw')+'Save area to compare</button>';
 if(!reg)content+=Evidence.expanded(g.list);
 if(g.overview&&typical(g))content+='<p class="small" style="margin-top:8px"><b>'+esc(price(typical(g)))+' median ask</b> across priced ads with a map position. These search results can include neighbouring areas.</p>';
 if(!reg&&!g.unplaced){
  const areaList=Lens.scopes(g);
  const selected=mode==='infra'||mode==='flood'||mode==='water'?mode:'news';
  if(mode!=='ads')content+='<div class="layerSummary">'+icon(Lens.layer()[1])+'<span>'+esc(Lens.layerFact(g))+'</span></div>';
  if(['infra','news','water','flood'].includes(mode))content+=Lens.storySection(areaList,selected,1);
  else if(Lens.stories(areaList,'news').length)content+='<details><summary>Area news · '+Lens.stories(areaList,'news').length+'</summary>'+Lens.storySection(areaList,'news',2)+'</details>';
 }
 if(g.mixed&&!g.unplaced)content+='<button id="zoomGroup" class="viewGroup">'+icon('focus')+'Zoom to these '+(reg?'projects':'listings')+'</button>';
 content+='<div class="rows">'+g.list.map(a=>reg?'<button class="groupRow" data-project="'+a.index+'"><span class="rowIco">'+icon('stack')+'</span><span class="rowText"><b>'+esc(a.project_name)+'</b><small>'+esc(a.promoter_name)+'</small></span></button>':
 '<button class="groupRow" data-ad="'+a.index+'"><span class="rowIco">'+icon(kindIcons[a.category])+'</span><span class="rowText"><b>'+esc(g.unplaced||g.mixed?a.name:asType(a))+'</b><small>'+esc((g.unplaced||g.mixed?asType(a)+' · ':'')+size(a))+'</small><small>'+esc(friendly(a.scope))+' · '+esc(a.source)+(a.matchSet?' · Possible repeat':'')+(a.state!=='unconfirmed'?' · '+esc(a.state):'')+'</small></span><span class="amount">'+esc(usable(a)?price(a.asking,true):a.pricing==='conflict'?'Review':'No price')+(Lens.rate(a)?'<small>₹'+num(Lens.rate(a))+'/sq ft</small>':'')+'</span></button>').join('')+'</div>';
 sheet(reg?'Project registry':g.unplaced?'Unpinned ads':'Property listings',content,g.saved?{label:'Compare areas',fn:()=>Zones.open()}:null);
 if($('lockArea'))$('lockArea').onclick=()=>Zones.lock(g);
 if($('zoomGroup'))$('zoomGroup').onclick=()=>{
  hideMenu();closeDetail();closeDot();
  const previousZoom=map.getZoom();
  const points=g.list.map(a=>reg?[a.latitude,a.longitude]:[a.lat,a.lon]);
  map.fitBounds(points,{animate:false,maxZoom:18,paddingTopLeft:mobile()?[45,130]:[92,112],paddingBottomRight:[60,109]});
  if(map.getZoom()<=previousZoom)map.setView(g.ll,Math.min(map.getMaxZoom(),previousZoom+map.options.zoomDelta),{animate:false});
 };
 if(pan&&!g.unplaced)recenter(g.ll);
}
function sourceBody(a){
 const sourceLink='<a class="source" href="'+esc(a.url)+'" rel="noreferrer noopener" target="_blank"><span class="badge">'+icon('link')+'</span>View on '+esc(a.source)+'</a>';
 const facts=dl([['Evidence',({'search result':'Search result only','detail':'Listing page','review':'Reviewed lead','agency feed':'Agency feed','broker':'Broker listing'})[a.evidence]||a.evidence],
 ['Posted',a.posted?date(a.posted):null],['Updated',a.updated&&a.updated!==a.posted?date(a.updated):null],['Source date',a.evidence_day?date(a.evidence_day):null],['First seen',date(a.first_seen||a.day)],['Last seen',date(a.day)],['Availability',activity(a)?'Unconfirmed':a.state==='unconfirmed'?'Older ad':a.state==='sold out'?'Marked sold out':'Marked inactive']]);
 let more='<details><summary>Ad ID and price history</summary><p class="small">'+esc(a.external_id)+' · '+esc(a.channel)+'</p>'+
 (a.history||[a]).map(h=>'<div class="history"><span>'+date(h.day)+'</span><b>'+esc(h.pricing==='conflict'?'Conflicting values':price(h.asking))+'</b></div>').join('')+'</details>';
 return sourceLink+facts+more;
}
function notesHTML(rows){
 if(!rows.length)return '';
 return section('Community reports','notes','<p class="small">Unverified comments about the wider project or layout. These may refer to other phases.</p>'+rows.map(r=>'<div class="each">'+Lens.feedback(r.sign||0,r.topic)+'<p class="copy">'+esc(r.summary)+'</p>'+link(r.url,r.platform)+' · <span class="small">'+esc(r.date?date(r.date):'Undated')+'</span></div>').join(''));
}
function registerHTML(p){
 const flags=['primary','secondary','lakes_existing','wetlands','parks'].map((k,i)=>p[k+'_within_300m']?['Primary drain','Secondary drain','Lake','Wetland','Park'][i]:'').filter(Boolean);
 return dl([['Promoter',p.promoter_name],['RERA ID',p.reg_number],['Registered',p.registration_date?date(p.registration_date):null],['Units',p.total_units||null],['Ward',p.ward],['Authority',p.approving_authority]])+
 (flags.length?'<p class="copy" style="margin-top:10px">Mapped within about 300 m of the project point · '+esc(flags.join(', '))+'</p><p class="small">Proximity alone does not establish risk.</p>':'')+
 '<p class="small" style="margin-top:10px">'+link('https://rera.karnataka.gov.in/','Check Karnataka RERA')+' · '+link('https://github.com/Vonter/karnataka-rera-projects','Registry source')+'</p>';
}
let shownAd=null,backGroup=null;
function openAd(a,group,pan,keepView=false){
 closeDot();shownAd=a;backGroup=group;
 let part='<h1>'+esc(a.name)+'</h1><p class="subtitle">'+esc([asType(a),a.area?size(a):null].filter(Boolean).join(' · '))+'</p>';
 part+='<div class="headline"><span class="price">'+esc(showsPrice(a))+'</span>'+(usable(a)?'<span class="muted">'+(a.pricing==='from rate'?'Calculated total':'Asking price')+'</span>':'')+'</div>';
 part+=buyerCheck(a.pricing==='from rate'?'This estimate may exclude other charges. Confirm the total with the seller.':'Confirm the current price, area and availability with the seller.');
 if(a.pricing==='conflict'&&a.note?.includes('review range'))part+='<p class="note">The source advertises '+esc(price(a.asking))+'. Its rate per square foot looks unusual. Excluded from comparisons.</p>';
 else if(a.pricing==='conflict')part+='<p class="note">'+(a.alternate?esc(price(a.asking)+' and '+price(a.alternate)+' both appear for this ad. '):'The area or price is inconsistent. ')+'Excluded from price comparisons.</p>';
 if(stale(a)&&a.state==='unconfirmed')part+='<p class="note">Last observed more than 30 days ago. Current availability is unknown.</p>';
 if(a.state!=='unconfirmed')part+='<p class="note">This ad is marked '+esc(a.state)+'. The price is historical.</p>';
 const rate=Lens.rate(a);
 const single={list:[a],primary:a,ll:[a.lat,a.lon],unplaced:!a.lat};
 if(mode!=='ads')part+='<div class="layerSummary">'+icon(Lens.layer()[1])+'<span>'+esc(Lens.layerFact(single))+'</span></div>';
 part+=Plan.warn(a);
 part+=dl([['Property',a.category],['Area',a.area?size(a)+(a.basis!=='unspecified'?' · '+a.basis:''):null],['Rate',rate?'₹'+num(rate)+'/sq ft'+(!a.basis||a.basis==='unspecified'?' · basis unclear':''):'Unavailable']]);
 part+='<a class="directListing" target="_blank" rel="noopener noreferrer" href="'+esc(a.url)+'">'+icon('link')+'View on '+esc(a.source)+'</a>';
 if(Plan.isPlan())part+=Plan.parcel(a);
 part+=Evidence.adInfo(a);
 if(['infra','news','water','flood'].includes(mode))part+=Lens.storySection([a.scope],mode,2);
 part+=Lens.belowPrice(a);
 part+=Lens.locationBody(a);
 part+=Surfaces.parcel(a);
 if(!Plan.isPlan())part+=Plan.parcel(a);
 part+=Lens.registration(a);
 if(mode!=='news')part+=Lens.storySection([a.scope],'news',2,['water','flood','infra'].includes(mode)?mode:null);
 const reports=data.notes.filter(r=>{
   const n=normalize(a.name),label=normalize(r.mention);
   if(n.includes('sunworth'))return label.includes('sunworth');
   if(n.includes('malhar'))return label.includes('malhar');
   if(n.includes('npkl')||n.includes('nadaprabhu'))return /npkl|nadaprabhu/i.test(label);
   if(label.includes('avillion farms')&&!n.includes('avillion farms'))return false;
   return label===n||['brigade panorama','brigade horizon','gopalan olympia','good earth cadence'].some(s=>n.includes(s)&&label.includes(s));
 });
 part+=notesHTML(reports)||'<details><summary>Community reports</summary><p class="small">No reports matched this project in the current collection.</p></details>';
 if(a.note)part+=section('Listing notes','info','<p class="copy">'+esc(a.note)+'</p>');
 part+=section('Source and price history','link',sourceBody(a));
 sheet(a.category+' · '+(a.scope==='NPKL'?'Kempegowda Layout':a.scope==='Corridor'?'Mysuru Road':a.scope),part,
 group?.saved&&group.list.length===1?{label:'Compare areas',fn:()=>Zones.open()}:group&&group.list.length>1?{label:group.list.length+' listings',fn:()=>{
  if(group.zoom!=null&&map.getZoom()!==group.zoom)map.setView(group.ll,group.zoom,{animate:false});
  active=group;openGroup(group,!!group.mixed);
 }}:null);
 Surfaces.bindVicinity();Plan.bind();
 if($('adjustPoint'))$('adjustPoint').onclick=()=>Zones.start('correct',a);
 if($('restorePoint'))$('restorePoint').onclick=()=>Zones.fix(idOf(a),null);
 if(a.lat&&!keepView&&(pan||group?.mixed)){
  if(map.getZoom()<13.7)map.setView([a.lat,a.lon],14.6,{animate:false});
  active=groupAds([a])[0];recenter([a.lat,a.lon]);paintPins();
 }
}
function openProject(p,g,pan,prev=null){
 shownAd=null;active=null;
 const body='<h1>'+esc(p.project_name)+'</h1><p class="subtitle">'+esc(p.project_type||'Registered project')+'</p>'+section('Project record','stack',registerHTML(p)+Lens.builder(p))+
 section('Location','map',dl([['Position',p.position_method],['Surface',p.surface_m?'About '+num(p.surface_m)+' m':null]])+'<p class="small" style="margin-top:10px">The registry describes a project or phase. It does not establish whether homes are for sale.</p>');
 sheet('Karnataka RERA',body,prev);
 if(pan||g?.mixed){closeDot();placeDot=L.circleMarker([p.latitude,p.longitude],{radius:9,color:'white',fillOpacity:1,fillColor:'#34536B',weight:3}).addTo(map);if(map.getZoom()<13)map.setView([p.latitude,p.longitude],14.8,{animate:false});recenter([p.latitude,p.longitude])}
}
// The guide uses the same collection as the map, including the local baseline.
function reportCoverage(){
 if(!document.querySelector('#guideOverlay[open]'))return;
 const ads=data.ads.filter(a=>a.category!=='Commercial'&&activity(a));
 const sources={};
 for(const a of ads)sources[a.source]=(sources[a.source]||0)+1;
 const mapped=ads.filter(a=>a.lat);
 window.dispatchEvent(new CustomEvent('atlas-coverage',{detail:{
  all:ads.length,mapped:mapped.length,priced:mapped.filter(a=>Lens.rate(a)).length,
  projects:data.projects.length,day:data.day,offline:!!data.offline,sources,checks:data.checks||[]
 }}));
}
window.addEventListener('atlas-guide',()=>{if(data?.projects){hideMenu();hideTip();reportCoverage()}});
function showSearch(){
 const raw=$('query').value.trim(),q=normalize(raw),box=$('results');
 if($('detail').hidden===false)closeDetail();
 $('erase').hidden=!raw;
 queue=[];hover=-1;
 let html='';
 function row(ic,title,subtitle,amount,fn){
   const i=queue.push(fn)-1;
   html+='<button class="searchRow" data-hit="'+i+'"><span class="rowIco">'+icon(ic)+'</span><span class="rowText"><b>'+esc(title)+'</b><small>'+esc(subtitle)+'</small></span>'+(amount?'<span class="amount">'+esc(amount)+'</span>':'')+'</button>';
 }
 const ads=filtered(options,type,raw),projs=data.projects.filter(p=>!q||normalize([p.project_name,p.promoter_name,p.reg_number].join(' ')).includes(q));
 const chosenAds=ads;
 const total=chosenAds.length;
 const typeName=type===allType?'listings':plural[type].toLowerCase();
 if(total){
  row('map',q?'Show '+total+' on the map':'Show all '+typeName,total+' '+typeName+' in the current filters',null,()=>{
    current=raw;hideMenu();closeDot();refresh(true);
    
  });
 }
 {
   const byArea=new Map();
   for(const a of ads)byArea.set(a.scope,(byArea.get(a.scope)||0)+1);
   const areas=[...byArea].filter(([n])=>!q||normalize([n,friendly(n),aliases[n]].join(' ')).includes(q))
      .sort(([a],[b])=>friendly(a).localeCompare(friendly(b)));
   if(areas.length)html+='<p class="sectionLabel">Search areas</p>';
   for(const [area,count] of areas){
    row('location',friendly(area),count+' matching '+(count===1?'ad':'ads'),null,()=>{
     current=area;$('query').value=friendly(area);hideMenu();closeDetail();closeDot();refresh(true)
    })
   }
 }
 if(!q){
   const unpinned=ads.filter(a=>!a.lat);
   if(unpinned.length)row('list','Unpinned listings',unpinned.length+' ads with no precise location',null,()=>{
    current='';$('query').value='';hideMenu();closeDot();refresh();active=groupAds(unpinned)[0];openGroup(active,true)
   });
 }
 let found=q?locations.filter(([n,cls])=>q?normalize(n+' '+cls).includes(q):['Kengeri','Kengeri Satellite Town','Nadaprabhu Kempegowda Layout'].includes(n)&&['metro','suburb','neighbourhood'].includes(cls)):[];
 if(found.length){
  html+='<p class="sectionLabel">Places</p>';
  for(const [name,cls,ll] of found.slice(0,q?5:3)){
    row('location',name,cls==='metro'?'Metro station':cls[0].toUpperCase()+cls.slice(1),null,()=>{
      current='';$('query').value=name;hideMenu();closeDetail();refresh();
      map.setView(ll,14.9,{animate:false});
      placeDot=L.circleMarker(ll,{radius:8,fillColor:'#34536B',color:'white',weight:3,fillOpacity:1}).addTo(map);
    });
  }
 }
 const busResults=BMTC.search(q);
 if(busResults.length){
   html+='<p class="sectionLabel">BMTC bus stops</p>';
   for(const s of busResults)row('bus',s.name,[s.dir,'Stop '+s.code].filter(Boolean).join(' · '),null,()=>{
    current='';$('query').value=s.name;hideMenu();refresh();BMTC.open(s.index)
   });
 }
 if(ads.length){
   html+='<p class="sectionLabel">'+(q?'Matching properties':'Properties')+'</p>';
   const sorted=[...ads].sort((a,b)=>Number(!!b.lat)-Number(!!a.lat)||Number(!!usable(b))-Number(!!usable(a))||a.name.localeCompare(b.name));
   for(const a of sorted.slice(0,75)){
    row(kindIcons[a.category],a.name,[asType(a),a.area?size(a):null,a.source].filter(Boolean).join(' · '),usable(a)?price(a.asking,true):'',()=>{
     current='';$('query').value=a.name;hideMenu();closeDetail();refresh();
     active=groupAds(filtered()).find(g=>g.key===groupId(a))||groupAds([a])[0];
     if(a.lat)map.setView([a.lat,a.lon],Math.max(map.getZoom(),14.6),{animate:false});
     else map.setView(mapCenter,initZoom(),{animate:false});
     openAd(a,active,true)
    });
   }
 }
 if(q&&projs.length){
  html+='<p class="sectionLabel">Registered projects</p>';
  for(const p of projs.slice(0,60))row('stack',p.project_name,p.promoter_name,null,()=>{
   current='';$('query').value=p.project_name;hideMenu();closeDetail();refresh();
   active=null;map.setView([p.latitude,p.longitude],Math.max(map.getZoom(),14.9),{animate:false});openProject(p,active,true)
  });
 }
 if(!queue.length)html+='<div style="padding:18px">No matches in this snapshot.<p class="muted" style="margin:6px 0 0">Try a nearby area or clear the filters.</p><button class="textbtn" id="clearSearch">Clear filters</button></div>';
 box.innerHTML=html;
 box.querySelectorAll('[data-hit]').forEach(b=>b.onclick=()=>queue[+b.dataset.hit]());
 if($('clearSearch'))$('clearSearch').onclick=resetAll;
 displayMenu('results');
}
function setupControls(){
 $('type').onclick=types;$('layers').onclick=layers;$('tune').onclick=filters;
 $('query').onfocus=showSearch;$('query').oninput=showSearch;
 $('query').onclick=()=>{if(menu!=='results')showSearch()};
 $('erase').onclick=()=>{current='';$('query').value='';$('erase').hidden=true;hideMenu();closeDetail();refresh(true)};
 $('search').onsubmit=e=>{e.preventDefault();if(menu!=='results')showSearch();if(queue.length)queue[hover<0?0:hover]()};
 $('query').onkeydown=e=>{
 if(['ArrowDown','ArrowUp'].includes(e.key)&&queue.length){
  e.preventDefault();const els=$('results').querySelectorAll('.searchRow');els[hover]?.classList.remove('high');
  hover=e.key==='ArrowDown'?(hover+1)%queue.length:hover<=0?queue.length-1:hover-1;
  els[hover].classList.add('high');els[hover].scrollIntoView({block:'nearest'});
 }};
 document.addEventListener('pointerdown',e=>{
   if(menu&&!e.target.closest('#tools,#layerMenu,#layers'))hideMenu();
   if(hovered&&!e.target.closest('#preview,.bubble'))hideTip();
 });
 document.addEventListener('keydown',e=>{
   if(document.querySelector('#guideOverlay[open]'))return;
 if(Zones.key(e))return;
 if(e.key==='Escape'){if(hovered)hideTip();else if(menu)hideMenu();else if(!$('detail').hidden)closeDetail();else if(!$('locationInfo').hidden)MyLocation.clear();else if(current||$('query').value)$('erase').click()}
 });
}
const idOf=a=>a.source+'|'+a.external_id;
function combine(existing,additions){
 const records=new Map(existing.map(a=>[idOf(a),a]));
 for(const a of additions){
   const id=idOf(a),old=records.get(id);
   if(old&&a.day<old.day)continue;
   const history=new Map((old?.history||[]).map(h=>[h.day,h]));
   for(const h of a.history||[{day:a.day,asking:a.asking,area:a.area,state:a.state,pricing:a.pricing}])history.set(h.day,h);
   const first=[old?.first_seen,a.first_seen,a.day].filter(Boolean).sort()[0];
   records.set(id,{...a,first_seen:first,history:[...history.values()].sort((x,y)=>y.day.localeCompare(x.day))});
 }
 return [...records.values()];
}
function resetEvidence(){
 data.ads=Evidence.prepare(data.original,[...data.projects,...data.extra]);
 data.ads.forEach((a,i)=>{a.index=i;if(a.day>data.day)data.day=a.day});
}
let syncing=false;
async function refreshStore(){
 if(syncing)return;
 syncing=true;
 try{
  let cursor='',checks=[],today,rows=[],updates=[];
  do{
    const res=await fetch('/bengaluru-map/recent.bin',{cache:'no-store'});
    if(!res.ok)throw Error('Listing service unavailable');
    const part=await readPackedAsset(res);
    if(!cursor){checks=part.checks;today=part.today;updates=part.updates||[]}
    rows.push(...part.ads);cursor=part.next;
  }while(cursor);
  data.offline=false;data.today=new Date(Date.now()+19800000).toISOString().slice(0,10);data.checks=checks;
  data.original=combine(data.original,rows);
  data.reports=updates;resetEvidence();Lens.update(updates);paintPins();
 }catch{data.offline=true}finally{syncing=false;reportCoverage()}
}
Promise.all([bootAtlas,fetch('/bengaluru-map/records.json').then(r=>r.json()),unpack('/bengaluru-map/registry.bin'),unpack('/bengaluru-map/first.bin'),document.fonts.load('550 15px Inter'),Lens.startup]).then(([,snapshot,projects,first])=>{
 data=snapshot;
 const polarity=[1,-1,-1,0,0,1,0,1,0,1,0,0,0,-1,-1,0,-1,0,1,0];
 data.notes.forEach((r,i)=>r.sign=polarity[i]||0);
 data.projects=projects;
 data.original=combine(data.ads,first.rows);
 data.day=first.day;data.today=new Date(Date.now()+19800000).toISOString().slice(0,10);
 Evidence.loadPins();resetEvidence();loadApp();reportCoverage();refreshStore();
 setInterval(()=>{if(!document.hidden)refreshStore()},30*60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshStore()});
}).catch(e=>{
 console.error(e);$('loading').innerHTML='<div>Could not load the map. <button class="textbtn" onclick="location.reload()">Try again</button></div>'
});
