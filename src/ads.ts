/** Offline distribution. Keep the same save and supplies rules without loading an ad SDK. */
export type AdResult='earned'|'cancel'|'nofill'|'offline'|'consent'|'unavailable'|'busy';
export type PrivacyResult='updated'|'notRequired'|'offline'|'unavailable'|'busy';
export const readAdConfig=(_doc:Document)=>null;
export const createAds=(_win:Window,_config:null)=>({
 available:()=>false,
 supported:()=>false,
 watch:async(_wanted?:unknown):Promise<AdResult>=>'unavailable',
 privacy:async():Promise<PrivacyResult>=>'unavailable'
});
export type Ads=ReturnType<typeof createAds>;
