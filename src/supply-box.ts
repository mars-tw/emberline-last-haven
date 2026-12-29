import {AD_ARMOR,AD_DAILY,AD_SUPPLY,adSupplyLeft,adSupplyOpen,grantAdSupply,type Campaign} from './campaign';
import type {Ads,AdResult,PrivacyResult} from './ads';

const EMPTY=`今天的 ${AD_DAILY} 箱都搬完了，明天再來。`;
const FAILED:Record<Exclude<AdResult,'earned'>,string>={
 cancel:'廣告沒看完，這箱先放路邊。次數沒有扣。',
 nofill:'現在沒有廣告可以播，晚點再試。次數沒有扣。',
 offline:'現在沒有網路，播不了廣告。不看也照樣可以繼續開。',
 consent:'你還沒同意播放廣告，所以沒有載入。想改的話，到行車簿的設定點「廣告隱私選項」。',
 unavailable:'這次廣告沒播成，補給箱先放路邊。次數沒有扣，等一下再試。',
 busy:'上一支廣告還在準備，等一下再點。'
};
export const PRIVACY_NOTE:Record<PrivacyResult,string>={
 updated:'廣告隱私設定已更新。',
 notRequired:'你所在的地區不用另外設定。這款遊戲只請求非個人化廣告。',
 offline:'現在沒有網路，連上後再點一次。',
 unavailable:'現在打不開隱私選項，晚點再試。',
 busy:'廣告還在準備，等一下再點。'
};
export const supplyBoxLabel=(left:number)=>left?`看廣告・補給 +${AD_SUPPLY}（剩 ${left} 次）`:'今天的補給箱已領完';

// 同一支廣告只認發起時的那份旅程和次數。取消、跨段或重送的回呼都不能入帳。
export function boxClaim(owner:Campaign){
 const {screen,segment,adSupply}=owner;
 let settled=false;
 const valid=(active:Campaign)=>!settled&&owner===active&&owner.screen===screen&&owner.segment===segment&&owner.adSupply===adSupply&&adSupplyOpen(owner);
 function settle(active:Campaign,result:AdResult){
  const earned=valid(active)&&result==='earned';
  settled=true;
  return earned&&grantAdSupply(owner);
 }
 return {valid,settle};
}

/** 路邊的補給箱：玩家自己點開，看完一支廣告才搬上車。 */
export function supplyBox(ads:Ads,game:{campaign():Campaign;save():boolean;refresh():void}){
 let box:HTMLDialogElement|null=null,working=false,visit=0;
 const el=(id:string)=>document.getElementById(id)!;
 function draw(){
  const c=game.campaign(),left=adSupplyLeft(c),watch=el('supply-watch') as HTMLButtonElement;
  const where=c.screen==='stranded'?'搶修後這段':'下一段';
  el('supply-effect').textContent=c.adArmor===undefined
   ?`${where}車體減傷 ${AD_ARMOR}％，累計滿 1 點就抵掉。重試有效，過關就拆。`
   :`${where}已裝防撞墊，減傷 ${AD_ARMOR}％。再看只加補給。`;
  el('supply-left').textContent=left?`今天還能搬 ${left} 箱。不看也能上路。`:EMPTY;
  watch.disabled=working||!left;watch.textContent=working?'廣告準備中……':left?`看廣告，補給 +${AD_SUPPLY}`:'明天再來';
 }
 async function watch(){
  if(working)return;const say=(text:string)=>{el('supply-note').textContent=text;};
  const owner=game.campaign(),claim=boxClaim(owner);
  if(!adSupplyOpen(owner)||!adSupplyLeft(owner)){draw();return;}
  // 存不進去就先別播：補給和次數得寫進同一份旅程，否則關掉 App 就沒了。
  if(!game.save()){say('進度現在存不進去，先別看廣告。到行車簿存一份備份，清出空間再試。');return;}
  const current=visit;working=true;draw();say('正在找廣告。不想等，直接關掉就好。');
  const wanted=()=>visit===current&&!!box?.open&&claim.valid(game.campaign());
  const result=await ads.watch(wanted);working=false;
  if(!wanted()){draw();return;}
  const c=game.campaign(),before=c.supplies;
  if(claim.settle(c,result)){
   const saved=game.save();game.refresh();say(`搬上車了，補給 ${before}→${c.supplies}。${saved?'':'不過進度存不進去，先到行車簿存一份備份。'}`);
  }else if(result!=='earned')say(FAILED[result]);
  draw();
 }
 function open(){
  if(!box){
   el('app').insertAdjacentHTML('beforeend',`<dialog id="supply-box" aria-labelledby="supply-title"><div class="book-header"><h2 id="supply-title">路邊的補給箱</h2><button id="supply-close">先不用</button></div><div class="supply-body"><img src="/art/r5/supply.png" alt=""><div><p>熹：「欸，這箱還有防撞墊。」看完廣告，<b>補給 +${AD_SUPPLY}</b>。</p><p id="supply-effect"></p><p id="supply-left"></p></div></div><p id="supply-note" role="status"></p><button id="supply-watch" class="primary"></button></dialog>`);
   box=el('supply-box') as HTMLDialogElement;
   el('supply-close').onclick=()=>box!.close();el('supply-watch').onclick=()=>void watch();
   box.addEventListener('close',()=>{visit++;});
  }
  el('supply-note').textContent='';draw();if(!box.open)box.showModal();
 }
 return {open,isOpen:()=>!!box?.open};
}
