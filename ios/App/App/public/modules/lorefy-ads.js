/* Rewarded ads for Ink. The app never credits Ink itself: Google calls the admob-reward edge function,
   which checks Google's signature and pays the reader passed as the server-side verification user id. */
(function(root){
  'use strict';
  const UNIT='ca-app-pub-4140244527815835/8325438803',TESTING=false;
  let ready=null;
  function plugin(){const c=root.Capacitor;return c&&c.isNativePlatform&&c.isNativePlatform()&&c.Plugins&&c.Plugins.AdMob||null;}
  function account(){const b=root.LorefyBackend;return b&&b.mode==='live'&&b.user&&b.user.id||'';}
  // Consent first (Google's message for EEA/UK readers, set up in AdMob), then the SDK, once per app run.
  function prepare(ad){
    ready=ready||(async()=>{
      let info=await ad.requestConsentInfo();
      if(info.status==='REQUIRED'&&info.isConsentFormAvailable)info=await ad.showConsentForm();
      if(!info.canRequestAds)throw Object.assign(new Error('ADS_CONSENT'),{code:'ADS_CONSENT'});
      await ad.initialize({});
    })().catch(error=>{ready=null;throw error;});
    return ready;
  }
  // Resolves when the reader earned the reward; Ink arrives a few seconds later through the server callback.
  async function watch(){
    const ad=plugin(),owner=account();
    if(!ad||!owner)throw Object.assign(new Error('ADS_UNAVAILABLE'),{code:'ADS_UNAVAILABLE'});
    await prepare(ad);
    await ad.prepareRewardVideoAd({adId:UNIT,isTesting:TESTING,ssv:{userId:owner}});
    if(account()!==owner)throw Object.assign(new Error('ADS_ACCOUNT_CHANGED'),{code:'ADS_ACCOUNT_CHANGED'});
    return ad.showRewardVideoAd();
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
    await ad.showPrivacyOptionsForm();
    ready=null; // the reader may have withdrawn consent: check again before the next ad
  }
  root.LorefyAds={available:()=>!!plugin()&&!!account(),watch,privacyChoicesRequired,showPrivacyChoices};
})(typeof window!=='undefined'?window:globalThis);
