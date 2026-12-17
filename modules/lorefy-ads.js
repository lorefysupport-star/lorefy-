/* Rewarded ads for Ink. The app never credits Ink itself: Google calls the admob-reward edge function,
   which checks Google's signature and pays the reader passed as the server-side verification user id. */
(function(root){
  'use strict';
  const UNIT='ca-app-pub-4140244527815835/8325438803',TESTING=false;
  let ready=null, readyOwner='', watching=false, changingPrivacy=false, privacyVersion=0;
  function adError(code){return Object.assign(new Error(code),{code});}
  function plugin(){const c=root.Capacitor;return c?.getPlatform?.()!=='android'&&c?.isNativePlatform?.()&&c.Plugins?.AdMob||null;}
  function account(){const b=root.LorefyBackend;return b&&b.mode==='live'&&b.user&&b.user.id||'';}
  // Consent first (Google's message for EEA/UK readers, set up in AdMob), then the SDK, once per app run.
  function prepare(ad){
    if(changingPrivacy)throw adError('ADS_CONSENT');
    const owner=account();
    if(ready && owner===readyOwner)return ready;
    readyOwner=owner;
    const request=(async()=>{
      let info=await ad.requestConsentInfo();
      if(info.status==='REQUIRED'&&info.isConsentFormAvailable)info=await ad.showConsentForm();
      if(!info.canRequestAds)throw Object.assign(new Error('ADS_CONSENT'),{code:'ADS_CONSENT'});
      await ad.initialize({});
    })().catch(error=>{if(ready===request)ready=null;throw error;});
    ready=request;
    return ready;
  }
  // Resolves when the reader earned the reward; Ink arrives a few seconds later through the server callback.
  async function watch(){
    const ad=plugin(),owner=account(),version=privacyVersion;
    if(!ad||!owner)throw adError('ADS_UNAVAILABLE');
    if(watching||changingPrivacy)throw adError('ADS_BUSY');
    function check(){
      if(account()!==owner)throw adError('ADS_ACCOUNT_CHANGED');
      if(version!==privacyVersion||changingPrivacy)throw adError('ADS_CONSENT');
    }
    watching=true;
    try{
      await prepare(ad);
      check();
      await ad.prepareRewardVideoAd({adId:UNIT,isTesting:TESTING,npa:true,ssv:{userId:owner}});
      check();
      return await ad.showRewardVideoAd();
    }finally{watching=false;}
  }
  // Google requires a way to change ad consent later wherever its consent message applies (EEA/UK).
  async function privacyChoicesRequired(){
    const ad=plugin();
    if(!ad)return false;
    try{return (await ad.requestConsentInfo()).privacyOptionsRequirementStatus==='REQUIRED';}catch(_){return false;}
  }
  async function showPrivacyChoices(){
    const ad=plugin();
    if(!ad)throw Object.assign(new Error('ADS_UNAVAILABLE'),{code:'ADS_UNAVAILABLE'});
    if(changingPrivacy)throw adError('ADS_BUSY');
    changingPrivacy=true;
    privacyVersion++;
    ready=null;
    try{await ad.showPrivacyOptionsForm();}
    finally{changingPrivacy=false;}
  }
  // Banner: AdMob adaptive banner, native only, and off until config sets LOREFY_ADS.bannerUnit.
  // It shows only on the tab screens (dock visible, nothing open on top) and sits just above the dock;
  // a spacer at the end of the scroll keeps the last row reachable.
  const banner={shown:false,busy:null,size:false};
  function bannerUnit(){return String(root.LOREFY_ADS&&root.LOREFY_ADS.bannerUnit||'');}
  function wantBanner(){
    const d=root.document,nav=d&&d.querySelector('.lf-bottom-nav');
    return !!(nav&&nav.getBoundingClientRect().height&&!d.querySelector('[aria-modal="true"],.lf-detail-page,.lf-author-page,.lf-reader-full'));
  }
  function syncBanner(){
    const ad=plugin(),d=root.document,want=!!bannerUnit()&&!!ad&&wantBanner();
    if(want===banner.shown||banner.busy)return;
    if(ad&&!banner.size){banner.size=true;ad.addListener('bannerAdSizeChanged',size=>{
      const height=Math.max(0,Math.round(size&&size.height||0));
      d.documentElement.style.setProperty('--lf-banner-height',height+'px');d.documentElement.classList.toggle('lf-has-banner',height>0);
    });}
    banner.shown=want;
    banner.busy=(want?prepare(ad).then(()=>{
      const nav=d.querySelector('.lf-bottom-nav'),margin=nav?Math.max(0,Math.round(root.innerHeight-nav.getBoundingClientRect().top)):0;
      return ad.showBanner({adId:bannerUnit(),adSize:'ADAPTIVE_BANNER',position:'BOTTOM_CENTER',margin,isTesting:TESTING,npa:true});
    }):ad.hideBanner().then(()=>d.documentElement.classList.remove('lf-has-banner')))
      .then(()=>{banner.busy=null;syncBanner();},()=>{
        // A denied consent request or an offline SDK must not create a retry loop.
        banner.shown=!want;banner.busy=null;
      });
    return banner.busy;
  }
  if(root.document&&root.MutationObserver){
    let queued=false;
    const boot=()=>{if(!plugin()||!bannerUnit())return;new root.MutationObserver(()=>{if(queued)return;queued=true;root.requestAnimationFrame(()=>{queued=false;syncBanner();});}).observe(root.document.body,{childList:true,subtree:true});syncBanner();};
    if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',boot);else boot();
  }
  root.LorefyAds={available:()=>!!plugin()&&!!account(),watch,privacyChoicesRequired,showPrivacyChoices,syncBanner};
})(typeof window!=='undefined'?window:globalThis);
