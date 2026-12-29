import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {VERSION,AD_DAILY,AD_SUPPLY,adSupplyLeft,adSupplyOpen,grantAdSupply,keepAdSupply,localDay,newCampaign,begin,upgrade,type Campaign} from '../src/campaign';
import {KEY,load,parse,save} from '../src/storage';
import {AD_REWARD,createAds,readAdConfig} from '../src/ads';
import {supplyBoxLabel} from '../src/supply-box';

const admob=JSON.parse(readFileSync('native/admob.json','utf8'));
const UNIT=admob.android.unit;
function report(){const c=newCampaign();begin(c);c.screen='report';return c;}
function store(){const m=new Map<string,string>(),writes:string[]=[];return {m,writes,getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{writes.push(k);m.set(k,v);}};}
const copy=(c:Campaign)=>JSON.parse(JSON.stringify(c));

describe('補給箱的數量與每日上限',()=>{
 it('一箱 3 份補給，一天 3 箱，第 4 箱不發',()=>{
  const c=report(),before=c.supplies;expect([AD_SUPPLY,AD_DAILY]).toEqual([3,3]);
  for(let i=1;i<=AD_DAILY;i++){expect(grantAdSupply(c,20261222)).toBe(true);expect(c.supplies).toBe(before+i*3);expect(adSupplyLeft(c,20261222)).toBe(AD_DAILY-i);}
  const full=copy(c);expect(grantAdSupply(c,20261222)).toBe(false);expect(c).toEqual(full);
 });
 it('只動補給、次數、防撞墊和行車紀錄，不碰車況、同行者、輪班或結算',()=>{
  const c=report(),before=copy(c);grantAdSupply(c,20261222);const after=copy(c);
  for(const k of ['supplies','adSupply','adArmor','log']){delete (before as any)[k];delete (after as any)[k];}
  expect(after).toEqual(before);expect(c.adArmor).toBe(1);expect(c.log.at(-1)).toBe('補給 8→11。第 2 段車體減傷 6％，不累加。今天還能搬 2 箱。');
 });
 it('一箱不夠單獨換一次整備升級',()=>{const c=report();c.supplies=0;grantAdSupply(c,20261222);expect(upgrade(c)).toBe(false);});
 it('隔天重新計算，時鐘往回撥不會多出次數',()=>{
  const c=report();for(let i=0;i<3;i++)grantAdSupply(c,20261222);
  expect(adSupplyLeft(c,20261221)).toBe(0);expect(grantAdSupply(c,20261221)).toBe(false);expect(adSupplyLeft(c,20250101)).toBe(0);
  expect(adSupplyLeft(c,20261223)).toBe(3);grantAdSupply(c,20261223);expect(c.adSupply).toEqual({day:20261223,count:1});
  grantAdSupply(c,20261222);expect(c.adSupply).toEqual({day:20261223,count:2});
 });
 it('日期用裝置當地的年月日',()=>{expect(localDay(new Date(2026,11,22,23,59))).toBe(20261222);expect(localDay(new Date(2027,0,1))).toBe(20270101);});
 it('只在段落之間和等待搶修時提供，行進中、開場、最後一站和結局都沒有',()=>{
  const c=report();expect(adSupplyOpen(c)).toBe(true);c.screen='stranded';expect(adSupplyOpen(c)).toBe(true);
  for(const s of ['intro','play','ending'] as const){c.screen=s;expect(adSupplyOpen(c)).toBe(false);}c.screen='report';c.segment=8;expect(adSupplyOpen(c)).toBe(false);
  expect(supplyBoxLabel(2)).toBe('看廣告・補給 +3（剩 2 次）');expect(supplyBoxLabel(0)).toBe('今天的補給箱已領完');
 });
});

describe('存檔',()=>{
 it('補給和次數寫進同一次存檔，重開後都在',()=>{
  const s=store(),c=report();save(c,s);s.writes.length=0;grantAdSupply(c);save(c,s);
  expect(s.writes.filter(k=>k===KEY)).toHaveLength(1);const again=load(s).campaign;expect([again.supplies,again.adSupply]).toEqual([11,{day:localDay(),count:1}]);
  const backup=parse(s.getItem(KEY+'.backup'))!;expect([backup.supplies,backup.adSupply.count]).toEqual([8,0]);
 });
 it.each(['0.19.0','0.18.4','0.17.0','0.11.4','0.8.0','0.5.0'])('%s 的舊存檔照樣讀得進來，次數從零開始',version=>{
  const c=copy(report());c.version=version;c.supplies=21;delete (c as any).adSupply;const loaded=parse(JSON.stringify(c))!;
  expect(loaded.version).toBe(VERSION);expect(loaded.supplies).toBe(21);expect(loaded.adSupply).toEqual({day:0,count:0});expect(grantAdSupply(loaded)).toBe(true);expect(parse(JSON.stringify(loaded))).toEqual(loaded);
 });
 it('裝置時鐘停在很早以前時，存下來的旅程仍讀得回來',()=>{const c=report();grantAdSupply(c,19700101);expect(parse(JSON.stringify(c))).toEqual(c);});
 it.each([null,[],{},{day:20261222},{day:'20261222',count:0},{day:20261222,count:-1},{day:20261222,count:1.5},{day:5,count:0},{day:20261222,count:1e6}])('壞掉的次數資料 %j 會被拒收',ad=>{const c:any=copy(report());c.adSupply=ad;expect(parse(JSON.stringify(c))).toBeNull();});
 it('目前版本缺少次數欄位視為損壞',()=>{const c:any=copy(report());delete c.adSupply;expect(parse(JSON.stringify(c))).toBeNull();});
 it.each([
  ['還沒看廣告時匯出的舊檔',{day:20261222,count:0}],['沒有次數紀錄的檔',{day:0,count:0}],['昨天的檔',{day:20261221,count:3}],['日期改到明天的檔',{day:20261223,count:0}]
 ])('匯入%s，剩餘次數不會變多',(_,ad)=>{
  const now=report();for(let i=0;i<3;i++)grantAdSupply(now,20261222);const file=report();file.adSupply=ad;file.supplies=40;
  const merged=keepAdSupply(now,file,20261222);expect(merged.supplies).toBe(40);expect(adSupplyLeft(merged,20261222)).toBe(0);expect(parse(JSON.stringify(merged))).not.toBeNull();
 });
 it('清掉資料再匯入當天的檔，已用的次數還在；隔天就恢復',()=>{
  const file=report();for(let i=0;i<3;i++)grantAdSupply(file,20261222);const merged=keepAdSupply(newCampaign(),file,20261222);
  expect(adSupplyLeft(merged,20261222)).toBe(0);expect(adSupplyLeft(merged,20261223)).toBe(3);
 });
});

describe('廣告橋接',()=>{
 const config={platform:'android',unit:UNIT} as const,yes=()=>true;
 function phone(over:any={},platform='android',onLine=true){
  const plugin={requestConsentInfo:vi.fn(async()=>({status:'NOT_REQUIRED',canRequestAds:true,privacyOptionsRequirementStatus:'NOT_REQUIRED'})),showConsentForm:vi.fn(async()=>({status:'OBTAINED',canRequestAds:true})),showPrivacyOptionsForm:vi.fn(async()=>{}),initialize:vi.fn(async()=>{}),prepareRewardVideoAd:vi.fn(async(o:any)=>({adUnitId:o.adId})),showRewardVideoAd:vi.fn(async():Promise<any>=>({type:'supply',amount:1})),...over};
  const win={navigator:{onLine},Capacitor:{isNativePlatform:()=>platform!=='web',getPlatform:()=>platform,isPluginAvailable:(n:string)=>n==='AdMob',Plugins:{AdMob:plugin}}};
  return {plugin,win,ads:createAds(win,config)};
 }
 it('網頁版、缺單元、平台不符或沒有外掛時都沒有入口',async()=>{
  expect(createAds({navigator:{onLine:true}},null).supported()).toBe(false);
  expect(createAds(phone().win,null).supported()).toBe(false);expect(phone({},'web').ads.supported()).toBe(false);expect(phone({},'ios').ads.supported()).toBe(false);
  expect(phone({showRewardVideoAd:undefined}).ads.supported()).toBe(false);expect(await createAds({navigator:{onLine:true}},null).watch(yes)).toBe('unavailable');
  expect(readFileSync('index.html','utf8')).not.toContain('ad-config');
 });
 it('設定只接受完整的平台與單元',()=>{
  const doc=(t:string|null)=>({getElementById:()=>t===null?null:{textContent:t}}) as any;
  expect(readAdConfig(doc(JSON.stringify(config)))).toEqual(config);
  for(const t of [null,'','x','{}',JSON.stringify({platform:'web',unit:UNIT}),JSON.stringify({platform:'ios',unit:'abc'})])expect(readAdConfig(doc(t))).toBeNull();
 });
 it('看完才算數：同意、初始化、載入、播放都用正式單元，且只請求非個人化廣告',async()=>{
  const {ads,plugin}=phone();expect(ads.available()).toBe(true);expect(await ads.watch(yes)).toBe('earned');expect(await ads.watch(yes)).toBe('earned');
  expect(plugin.initialize).toHaveBeenCalledTimes(1);expect(plugin.initialize).toHaveBeenCalledWith({maxAdContentRating:'General',initializeForTesting:false});
  expect(plugin.prepareRewardVideoAd).toHaveBeenCalledWith({adId:UNIT,npa:true,isTesting:false});expect(plugin.showRewardVideoAd).toHaveBeenCalledWith({adId:UNIT});
 });
 it('中途關閉、沒有庫存、未同意、獎勵不符、離線都不給',async()=>{
  const reject=(e:any)=>async()=>{throw e;};
  expect(await phone({showRewardVideoAd:reject(Object.assign(Error('x'),{code:'REWARDED_AD_CANCELLED'}))}).ads.watch(yes)).toBe('cancel');
  expect(await phone({prepareRewardVideoAd:reject(Error('no fill'))}).ads.watch(yes)).toBe('nofill');
  const no=phone({requestConsentInfo:async()=>({status:'REQUIRED',isConsentFormAvailable:true,canRequestAds:false}),showConsentForm:async()=>({status:'REQUIRED',canRequestAds:false})});
  expect(await no.ads.watch(yes)).toBe('consent');expect(no.plugin.initialize).not.toHaveBeenCalled();expect(no.plugin.prepareRewardVideoAd).not.toHaveBeenCalled();
  for(const reward of [undefined,{type:'coin',amount:1},{type:'supply',amount:0}])expect(await phone({showRewardVideoAd:async()=>reward}).ads.watch(yes)).toBe('unavailable');
  expect(await phone({prepareRewardVideoAd:async()=>({adUnitId:'other'})}).ads.watch(yes)).toBe('unavailable');
  const off=phone({},'android',false);expect([off.ads.supported(),off.ads.available()]).toEqual([true,false]);expect(await off.ads.watch(yes)).toBe('offline');expect(off.plugin.requestConsentInfo).not.toHaveBeenCalled();
 });
 it('需要同意時先出表單，同意後才載入',async()=>{
  const {ads,plugin}=phone({requestConsentInfo:async()=>({status:'REQUIRED',isConsentFormAvailable:true,canRequestAds:false})});
  expect(await ads.watch(yes)).toBe('earned');expect(plugin.showConsentForm).toHaveBeenCalledTimes(1);
 });
 it('連點只播一支；載入途中關掉視窗就不再播',async()=>{
  const {ads,plugin}=phone(),first=ads.watch(yes);expect(await ads.watch(yes)).toBe('busy');expect(await first).toBe('earned');expect(plugin.showRewardVideoAd).toHaveBeenCalledTimes(1);
  let open=true;const late=phone({prepareRewardVideoAd:async(o:any)=>{open=false;return {adUnitId:o.adId};}});expect(await late.ads.watch(()=>open)).toBe('cancel');expect(late.plugin.showRewardVideoAd).not.toHaveBeenCalled();
 });
 it('廣告隱私選項依地區需要開啟',async()=>{
  expect(await phone().ads.privacy()).toBe('notRequired');
  const eu=phone({requestConsentInfo:async()=>({privacyOptionsRequirementStatus:'REQUIRED'})});expect(await eu.ads.privacy()).toBe('updated');expect(eu.plugin.showPrivacyOptionsForm).toHaveBeenCalledTimes(1);
  expect(await phone({},'android',false).ads.privacy()).toBe('offline');expect(await phone({requestConsentInfo:async()=>{throw Error();}}).ads.privacy()).toBe('unavailable');
 });
});

it('模擬編號齊全、兩個平台不混用，獎勵設定與程式一致',()=>{
 expect(admob.reward).toEqual(AD_REWARD);
 for(const p of ['android','ios']){expect(admob[p].app).toMatch(/^ca-app-pub-0000000000000000~\d{10}$/);expect(admob[p].unit).toMatch(/^ca-app-pub-0000000000000000\/\d{10}$/);}
 expect(new Set([admob.android.app,admob.ios.app,admob.android.unit,admob.ios.unit]).size).toBe(4);
});
