// A public GA4 web stream ID is the only configuration value. Empty disables analytics.
(() => {
  'use strict';
  const measurementId = 'G-D2G4PEH3QP';
  if (!/^G-[A-Z0-9]{6,18}$/.test(measurementId)) return;
  const base = new URL('./', document.currentScript.src);
  if (base.origin !== location.origin || base.hostname !== 'pramodhkp.github.io') return;
  const key = 'bengaluru-map:visit-statistics:v1';
  const read = () => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const isCounter = location.pathname === base.pathname + 'visit.html';
  if (isCounter) {
    // Load Google's library in a separate document. Map interactions, titles, search
    // inputs, linked listings and map URL parameters are absent from this document.
    if (window.parent === window || read() !== 'allowed' || location.hash ||
        !['?map','?guide'].includes(location.search)) return;
    let firstParty = false;
    try { firstParty = window.parent.location.origin === location.origin; } catch { return; }
    if (!firstParty) return;
    const guide = location.search === '?guide';
    const page = new URL(guide ? 'info/' : './',base);
    window.dataLayer = [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js', new Date());
    gtag('config',measurementId,{
      send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
      cookie_domain:'none',cookie_path:base.pathname,cookie_prefix:'bpmvisits',
      cookie_flags:'Secure;SameSite=Lax',cookie_expires:15552000,
      page_location:page.href,page_title:guide?'Bengaluru Property Map guide':'Bengaluru Property Map',
      page_referrer:''
    });
    gtag('event','page_view',{send_to:measurementId});
    const tag=document.createElement('script');
    tag.async=true;
    tag.referrerPolicy='no-referrer';
    tag.src='https://www.googletagmanager.com/gtag/js?id='+measurementId;
    document.head.appendChild(tag);
    return;
  }
  const root=document.documentElement;
  let frame=null,notice=null;
  const guide=document.getElementById('root')?.dataset.guide==='true';
  const forget=()=>{
    if(frame){
      try {frame.contentWindow['ga-disable-'+measurementId]=true;} catch {}
      frame.remove();
      frame=null;
    }
    for(const part of document.cookie.split(';')){
      const name=part.trim().split('=')[0];
      if(/^bpmvisits[_a-zA-Z0-9-]*$/.test(name)){
        document.cookie=name+'=; Path='+base.pathname+'; Max-Age=0; Secure; SameSite=Lax';
      }
    }
  };
  function apply(value){
    const state=value==='allowed'||value==='declined'?value:'undecided';
    root.dataset.visitStats=state;
    window.dispatchEvent(new Event('map-analytics-change'));
    notice?.remove();
    notice=null;
    if(state==='allowed'&&read()==='allowed'){
      if(frame)return;
      frame=document.createElement('iframe');
      frame.hidden=true;
      frame.setAttribute('aria-hidden','true');
      frame.tabIndex=-1;
      frame.title='Visit statistics';
      frame.referrerPolicy='no-referrer';
      frame.src=new URL('visit.html'+(guide?'?guide':'?map'),base).href;
      document.body.appendChild(frame);
      return;
    }
    forget();
    if(state!=='undecided')return;
    notice=document.createElement('aside');
    notice.id='visitChoice';
    notice.setAttribute('aria-label','Optional visit statistics');
    notice.innerHTML='<p>Allow Google Analytics cookies to count visits? <a>Privacy</a></p><div><button type="button">Decline</button><button type="button">Allow</button></div>';
    const link=notice.querySelector('a');
    link.href=guide?'#guide-limits':'#info/guide-limits';
    link.onclick=()=>{
      let tries=0;
      const expand=()=>{
        const info=document.getElementById('mapPrivacy');
        if(info){info.open=true;info.scrollIntoView({block:'center'});info.querySelector('summary')?.focus({preventScroll:true});}
        else if(++tries<40)requestAnimationFrame(expand);
      };
      requestAnimationFrame(expand);
    };
    const [no,yes]=notice.querySelectorAll('button');
    no.onclick=()=>choose('declined');
    yes.onclick=()=>choose('allowed');
    document.body.appendChild(notice);
  }
  function choose(value){
    try {localStorage.setItem(key,value);}catch {value='declined';}
    apply(value);
  }
  window.addEventListener('map-analytics-toggle',()=>choose(root.dataset.visitStats==='allowed'?'declined':'allowed'));
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(read());});
  window.addEventListener('pageshow',e=>{if(e.persisted)apply(read());});
  apply(read());
})();
