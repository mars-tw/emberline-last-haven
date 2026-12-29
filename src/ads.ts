/**
 * 自選獎勵廣告的橋接。原生 App 的 index.html 會帶 #ad-config（平台與單元編號），
 * 網頁版沒有這段設定，supported() 永遠是 false，畫面上也就沒有任何廣告入口。
 */
export type AdResult='earned'|'cancel'|'nofill'|'offline'|'consent'|'unavailable'|'busy';
export type PrivacyResult='updated'|'notRequired'|'offline'|'unavailable'|'busy';
export type AdConfig={platform:'android'|'ios';unit:string};
type Consent={status?:string;canRequestAds?:boolean;isConsentFormAvailable?:boolean;privacyOptionsRequirementStatus?:string}|undefined;
type Plugin={
 requestConsentInfo():Promise<Consent>;showConsentForm():Promise<Consent>;showPrivacyOptionsForm?():Promise<unknown>;
 initialize(o:object):Promise<unknown>;prepareRewardVideoAd(o:object):Promise<{adUnitId?:string}|undefined>;
 showRewardVideoAd(o:object):Promise<{type?:string;amount?:number|string}|undefined>;
};
/** AdMob 後台設定的獎勵：supply × 1。 */
export const AD_REWARD={type:'supply',amount:1} as const;
const NEEDED=['requestConsentInfo','showConsentForm','initialize','prepareRewardVideoAd','showRewardVideoAd'] as const;

export function readAdConfig(doc:Pick<Document,'getElementById'>):AdConfig|null{
 try{const c=JSON.parse(doc.getElementById('ad-config')?.textContent??'null');return c&&['android','ios'].includes(c.platform)&&/^ca-app-pub-\d{16}\/\d{10}$/.test(c.unit)?{platform:c.platform,unit:c.unit}:null;}catch{return null;}
}
async function within<T>(work:Promise<T>,ms:number):Promise<T>{
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([work,new Promise<never>((_,no)=>{timer=setTimeout(()=>no(Error('逾時')),ms);})]);}finally{clearTimeout(timer);}
}
export type Ads=ReturnType<typeof createAds>;
export function createAds(win:any,config:AdConfig|null){
 let busy=false,started=false;
 function plugin():Plugin|null{
  try{
   const cap=win.Capacitor;
   if(!config||!cap?.isNativePlatform?.()||cap.getPlatform()!==config.platform||!cap.isPluginAvailable('AdMob'))return null;
   const ads=cap.Plugins?.AdMob;return NEEDED.every(k=>typeof ads?.[k]==='function')?ads:null;
  }catch{return null;}
 }
 const online=()=>win.navigator?.onLine!==false;
 /** wanted() 在每個等待點重新確認：玩家關掉視窗後，載好的廣告不會再跳出來。 */
 async function watch(wanted:()=>boolean):Promise<AdResult>{
  const ads=plugin();if(!ads||!config)return 'unavailable';
  if(busy)return 'busy';if(!online())return 'offline';
  busy=true;
  try{
   let consent=await within(ads.requestConsentInfo(),12000);
   if(!wanted())return 'cancel';
   if(consent?.status==='REQUIRED'&&consent.isConsentFormAvailable)consent=await ads.showConsentForm();
   if(consent?.canRequestAds!==true)return 'consent';
   if(!wanted())return 'cancel';
   if(!started){await within(ads.initialize({maxAdContentRating:'General',initializeForTesting:false}),12000);started=true;}
   if(!wanted())return 'cancel';
   let loaded;try{loaded=await within(ads.prepareRewardVideoAd({adId:config.unit,npa:true,isTesting:false}),20000);}catch{return online()?'nofill':'offline';}
   if(!wanted())return 'cancel';
   if(loaded?.adUnitId!==config.unit)return 'unavailable';
   // 外掛只在玩家拿到獎勵時 resolve。不另外監聽獎勵事件，免得同一支廣告發兩次。
   const reward=await ads.showRewardVideoAd({adId:config.unit});
   return reward?.type===AD_REWARD.type&&Number(reward.amount)===AD_REWARD.amount?'earned':'unavailable';
  }catch(e:any){return e?.code==='REWARDED_AD_CANCELLED'?'cancel':online()?'unavailable':'offline';}
  finally{busy=false;}
 }
 async function privacy():Promise<PrivacyResult>{
  const ads=plugin();if(!ads)return 'unavailable';
  if(busy)return 'busy';if(!online())return 'offline';
  busy=true;
  try{
   const info=await within(ads.requestConsentInfo(),12000);
   if(info?.privacyOptionsRequirementStatus==='NOT_REQUIRED')return 'notRequired';
   if(info?.privacyOptionsRequirementStatus!=='REQUIRED'||!ads.showPrivacyOptionsForm)return 'unavailable';
   await ads.showPrivacyOptionsForm();return 'updated';
  }catch{return online()?'unavailable':'offline';}
  finally{busy=false;}
 }
 return {supported:()=>!!plugin(),available:()=>!!plugin()&&online(),watch,privacy};
}
