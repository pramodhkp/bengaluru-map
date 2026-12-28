'use strict';
// A tap takes one reading, allowing a short time for a better fix. The precise
// coordinates live only in this map, separate from listings and saved pins.
const MyLocation=(()=>{
 const limit=20000,target=5;
 let request=null,dot=null,ring=null;
 const point=()=>dot?.getLatLng();
 function display(state,message='',openMap=false){
  const button=$('locate'),looking=state==='finding';
  $('locationTool').dataset.state=state;
  const title=looking?'Cancel location search':dot?'Refresh my location':'Locate me';
  button.title=title;
  button.setAttribute('aria-label',title);
  $('locationStatus').textContent=message;
  $('locationLink').hidden=!openMap;
  $('locationInfo').hidden=!message;
  $('clearLocation').title=looking||dot?'Clear location':'Dismiss';
  $('clearLocation').setAttribute('aria-label',$('clearLocation').title);
 }
 function stop(){
  const r=request;
  request=null;
  if(!r)return;
  clearTimeout(r.timer);
  if(r.id!=null)r.geo.clearWatch(r.id);
 }
 function clear(){
  stop();
  const changed=!!dot;
  dot?.remove();ring?.remove();dot=ring=null;
  display('idle');
  if(changed)paintPins();
 }
 function precision(m){
  return '±'+(m>=1000?num(Math.ceil(m/100)/10,1)+' km':num(Math.max(1,Math.ceil(m)))+' m');
 }
 function finish(r){
  if(request!==r)return;
  stop();
  if(!r.best){
   display('error','No location fix. Turn on device location, move to an open spot and try again.');
   return;
  }
  const {accuracy,time}=r.best,range=precision(accuracy);
  if(!dot){
   display('error','Your reading falls outside this Bengaluru map ('+range+').'+(accuracy>100?' Allow precise location and try again.':''));
   return;
  }
  const when=new Date(time).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});
  display('ready',accuracy>100?'Approximate at '+when+' · '+range+'. Allow precise location and try again.':'Located '+when+' · '+range);
 }
 function read(r,p){
  if(request!==r||!p?.coords)return;
  const {latitude:lat,longitude:lng,accuracy}=p.coords;
  if(![lat,lng,accuracy].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lng)>180||accuracy<=0)return;
  const time=p.timestamp??Date.now();
  if(!Number.isFinite(time)||time<r.start-10000||accuracy>=(r.best?.accuracy??Infinity))return;
  const ll=L.latLng(lat,lng);
  r.best={accuracy,time};
  if(cityBounds.contains(ll)){
   if(!dot){
    ring=L.circle(ll,{radius:accuracy,color:'#2667aa',weight:1.4,opacity:.58,fillOpacity:.11,interactive:false}).addTo(map);
    dot=L.marker(ll,{interactive:false,keyboard:false,zIndexOffset:7500,
     icon:L.divIcon({className:'myPosition',iconSize:[19,19],iconAnchor:[9.5,9.5],html:''})}).addTo(map);
   }else{
    ring.setLatLng(ll).setRadius(accuracy);
    dot.setLatLng(ll);
   }
   if(r.centre&&!Zones.isBusy()){
    // Scale to the device's uncertainty. Avoid zooming to one house for a neighbourhood fix.
    const size=map.getSize();
    const padding=L.point(Math.min(110,size.x*.35),Math.min(245,size.y*.45));
    const zoom=map.getBoundsZoom(ll.toBounds(2*accuracy),false,padding);
    r.moving=true;
    try{map.setView(ll,zoom,{animate:false})}finally{r.moving=false}
   }
   display('finding','Refining · '+precision(accuracy));
  }else{
   // Never clamp a reading to the nearest edge or leave the previous dot in place.
   dot?.remove();ring?.remove();dot=ring=null;
   display('finding','Outside the map · refining…');
  }
  paintPins();
  if(accuracy<=target||r.single)finish(r);
 }
 function denied(){
  clear();
  const embedded=window.top!==window;
  display('error',embedded?'Open the map in your browser and allow precise location.':
   'Allow location for this site and enable precise location for your browser. Then tap the crosshair again.',embedded);
 }
 function locate(){
  if(request){clear();return}
  if(Zones.isBusy())return;
  hideMenu();closeDetail();clear();
  const policy=document.permissionsPolicy||document.featurePolicy;
  if(policy?.allowsFeature?.('geolocation')===false){
   display('error','Location is blocked in this view. Open the map directly in your browser.',window.top!==window);
   return;
  }
  const geo=navigator.geolocation;
  if(!geo||!window.isSecureContext){
   display('error','Location is unavailable here. Open this map in a browser with location access.',window.top!==window);
   return;
  }
  const r=request={geo,start:Date.now(),centre:true,single:!geo.watchPosition};
  display('finding','Finding your location…');
  r.timer=setTimeout(()=>finish(r),limit);
  const options={enableHighAccuracy:true,maximumAge:0,timeout:limit};
  const receive=p=>read(r,p);
  const fail=e=>{
   if(request!==r)return;
   if(e?.code===1){denied();return}
   // A watch may report a transient lack of signal before the first GPS fix.
   if(e?.code===2&&!r.single)return;
   finish(r);
  };
  try{
   if(r.single)geo.getCurrentPosition(receive,fail,options);
   else{
    r.id=geo.watchPosition(receive,fail,options);
    if(request!==r&&r.id!=null)geo.clearWatch(r.id);
   }
  }catch{denied()}
 }
 function init(){
  $('locate').onclick=locate;
  $('clearLocation').onclick=()=>{clear();$('locate').focus({preventScroll:true})};
  // A deliberate pan, search or zoom takes priority over subsequent refinements.
  map.on('movestart',()=>{if(request&&!request.moving)request.centre=false});
  window.addEventListener('pagehide',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&request)clear()});
 }
 return {init,point,clear};
})();
