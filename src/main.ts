import './style.css';
import {installLanguages,changeLanguage,languageCaption,sameText} from './language';
import './language.css';
import {canBoard,boardingGate,trainGearHint} from './boarding';
import {radioChat,missedSeat,seatHistory} from './passengers';
import {iceAdvice} from './crisis';
import {roadAlert} from './ambush';
import {routeAt} from './roads';
import {readPolicy} from './privacy';
import './portraits.css';
import './detours.css';
import {detourMeter,detourResult} from './detours';
import {detourHistory,detourLabel,detourView} from './detour-view';
import './truck.css';
import {walkTrain,stationView,explore,stationName,bindStationReturn} from './platform';
import {stationBookmark} from './expedition';
import {guardTransitions} from './touch';
import {Impact} from './impact';
import {refitRetry} from './campaign';
import { AD_ARMOR,STORE_VERSION,actualThreat,retryLabel,nightPresentation,visibleResources,shieldSource,modeFor,chapterFor,guardPower,begin,advance,upgrade,retry,inspect,evidence,ensureNight,seal,counter,layBait,drift,tick,note,relayPending,chooseRelay,assignCrew,relayNames,watchIdentity,aimAt,callLight,beastWave,counterCost,canHold,canShift,canWeld,canWhistle,hold,nextThreat,weld,adSupplyLeft,adSupplyOpen,keepAdSupply,type Campaign } from './campaign';
import {CREW_NAMES,ROLES,raidText,nextRaidText,type Role,type Lane,LANE_NAMES} from './journey';
import {radioAction,radioLog,radioView,RADIO_SIGNALS,radioTimeline,type RadioGroup} from './radio';
import {campaignRaids} from './campaign';
import {dispatchView,relayReceipt,relaySummary,swapPreview,crewEffectView,crewCardView,crewRiskView,rescueTeamView,crewComparison,nightControlText,nightControlParts,NIGHT_ACTIONS,ZONE_NAMES} from './dispatch-view';
import { handoverReady } from '../vendor/train/src/game/handover';
import { load,save,parse as parseCampaign,importLegacy,type LegacySource } from './storage';
import { Renderer } from './render';
import {climberAlarm} from './atmosphere';
import {createAds,readAdConfig} from './ads';
import {backupCode,plain,readBackup} from './backup';
import {Steering,sameButton,secondFinger} from './touch';
import {supplyBox,supplyBoxLabel,PRIVACY_NOTE} from './supply-box';
import {aboard,autoSeat,cook,mealFor,nextMode,ropeTarget,setSeat,STOP_REACH,stopX,stopY,throwRope,works} from './roster';
import {canFish,cratesLeft,fish,haul,nextTide,onCoast,onFlood,onIce,waveIn} from './crisis';
import {answer,currentTalk} from './talks';
import {ENDINGS,again} from './endings';
import {kidCall,nameOf,type SeatId} from './people';
import {finalePages,finaleView,hintsFor,rosterView,seatsView,snapshot,swapNote,talkResult,talkView,face,type Hint,type RosterFilter} from './roster-view';
import {countdown,clockNote,reportSummary,controlKey,lureState,baitForecast} from './feedback';
import {EYES_AHEAD} from './foes';
import {hatch} from './scene';
import {Sound} from './sound';
import {cues,holdoutAt,loops,mark,musicLevel,trackFor,type Mark} from './cues';
installLanguages();
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<section class="stage" aria-label="遊戲場景"><canvas id="world" aria-label="末日車隊與避難列車"></canvas><canvas id="light" hidden aria-hidden="true"></canvas></section>
<header class="hud" aria-label="共用進度"><div class="stats"><span><img src="/art/r5/supply.png" alt="補給"><b id="supply"></b></span><span><img src="/art/r5/people.png" alt="同行"><b id="people"></b></span><span id="hull-stat"><img src="/art/r5/hull.png" alt="車體"><b id="hull"></b><i>％</i></span><span id="ad-armor" hidden></span><span class="rest-only"><img src="/art/r5/armor.png" alt="整備等級"><b id="level"></b></span></div><div class="clock"><b id="timer"></b><small id="scene-label"></small><small id="route-light" hidden></small><small id="detour-live" hidden></small></div><button id="pause" class="round" aria-label="暫停，打開行車簿"></button></header>
<aside class="ticket"><p class="eyebrow"><span id="chapter"></span><span id="phase"></span><span id="distance"></span></p><h1 id="title"></h1><p id="story"></p><p id="scene-message"></p><p id="spare"><span>護板 <b id="shield-live">0</b>／1</span><span>備用零件 <b id="reserve-live">0</b>％</span></p><div id="station-dock" hidden></div></aside>
<div class="captions"><div id="contact-signal" aria-live="polite"></div><div id="message" role="status"></div></div><div id="overlay" class="overlay" hidden></div>
<footer id="controls" aria-label="遊戲操作"></footer><div id="save-state" role="status"></div><dialog id="book" aria-labelledby="book-title"><div class="book-header"><h2 id="book-title">行車簿</h2><button id="close" class="primary" aria-label="關閉行車簿並繼續">繼續旅程</button></div><nav class="tabs"><button data-tab="journal">旅程</button><button data-tab="roster">名冊</button><button data-tab="settings">設定</button><button data-tab="import">備份</button></nav><section id="book-content"></section></dialog>`;
const $=(id:string)=>document.getElementById(id)!;
app.insertAdjacentHTML('beforeend','<dialog id="dispatch" aria-labelledby="dispatch-title"><div class="book-header"><h2 id="dispatch-title">今天誰做什麼</h2><button id="dispatch-close">返回</button></div><div id="dispatch-content"></div></dialog>');
app.insertAdjacentHTML('beforeend','<div id="bait-preview" hidden><span></span><button id="bait-cancel">先不放</button></div><div id="exit-receipt" role="status" hidden></div>');
app.insertAdjacentHTML('beforeend','<dialog id="radio" aria-labelledby="radio-title"><div class="book-header"><h2 id="radio-title">岔道電台</h2><button id="radio-close">返回守點</button></div><div id="radio-content"></div></dialog>');
app.insertAdjacentHTML('beforeend',`<dialog id="seats" aria-labelledby="seats-title"><div class="book-header"><h2 id="seats-title">誰坐哪裡</h2><button id="seats-close">排好了</button></div><div id="seats-content"></div></dialog><dialog id="talk" aria-labelledby="talk-title"><div class="book-header"><h2 id="talk-title"></h2><button id="talk-close">先不插手</button></div><div id="talk-content"></div></dialog><dialog id="finale" aria-labelledby="finale-title"><div class="book-header"><h2 id="finale-title">這一趟的結局</h2><button id="finale-close">先收起來</button></div><div id="finale-content"></div></dialog>`);
app.insertAdjacentHTML('beforeend','<div id="actions" role="group" aria-label="專長動作"></div><button id="hint" hidden></button>');
// 開場：標誌、一句話，底下就是「出發」。
app.insertAdjacentHTML('beforeend','<section id="title-plate" aria-label="遊戲介紹"><img class="title-logo" src="/art/r5/logo.png" alt="燼途：最後一站"><span class="language-title">燼途：最後一站</span><p class="title-hook">開貨車接人，趕上往燈塔的末班車。</p></section>');
app.insertAdjacentHTML('beforeend','<dialog id="detour-box" aria-labelledby="detour-title"></dialog>');
const detourBox=$('detour-box') as HTMLDialogElement;
function openDetour(){
 if(relayPending(c)||c.screen!=='report'||c.segment>=8)return false;
 detourBox.innerHTML=detourView(c);
 $('detour-back').onclick=()=>detourBox.close();
 for(const route of ['direct','detour'] as const){
  $(route==='direct'?'detour-direct':'detour-accept').onclick=()=>{
   if(!detourBox.open)return;
   act(()=>{
    if(canBoard(c)){
     detourBox.close();
     return boardingGate(c,route,act);
    }
    if(!advance(c,route))return false;
    detourBox.close();return true;
   });
  };
 }
 detourBox.showModal();
 return true;
}
let baitPreview:Lane|null=null;
function requestBait(id:Lane){if(canShift(c,id)){if(baitPreview===id){baitPreview=null;renderer.previewLane=null;return layBait(c,id);}baitPreview=id;renderer.previewLane=id;updateNumbers();return false;}if(c.supplies<1)return false;if((c.progress.baitLeft>0||c.progress.baitCooldown>0)&&baitPreview===id)return false;if(baitPreview===id){if(!baitForecast(c,id).count)return false;baitPreview=null;renderer.previewLane=null;return layBait(c,id);}baitPreview=id;renderer.previewLane=id;updateNumbers();return false;}
$('bait-cancel').onclick=()=>{baitPreview=null;renderer.previewLane=null;updateNumbers();renderer.draw(c,performance.now()/1000);};
const button=(id:string,text:string,extra='')=>`<button id="${id}" ${extra}>${text}</button>`;
function renderNightControls(){for(const [id,choice] of [['counter-window','window'],['counter-roof','roof'],['brace','brace']] as const){const control=document.getElementById(id) as HTMLButtonElement|null;if(!control)continue;const parts=nightControlParts(c,choice),span=(kind:string,text:string)=>{const node=document.createElement('span');node.className=`night-control-${kind}`;node.textContent=text;return node;};
 const expected:Array<[string,string,string]>=[['SPAN','night-control-action',parts.action]];
 const note=choice!=='brace'?'':parts.outcome.replace(/^，|・選了這個/g,'').replace(/^.*車體 -(\d+)％/,'車體掉 $1％').replace(/^用掉護板.*/,'用掉護板').replace(/^車廂補強過.*/,'車沒事').replace(/^／/,'');parts.cost=parts.cost.replace(/^・/,'');parts.outcome=note;
 if(parts.cost)expected.push(['WBR','',''],['SPAN','night-control-cost',parts.cost]);
 if(parts.outcome)expected.push(['WBR','',''],['SPAN','night-control-outcome',parts.outcome]);
 const nodes=[...control.childNodes],stable=nodes.length===expected.length&&nodes.every((node,i)=>node.nodeName===expected[i][0]&&(node.nodeName==='WBR'||(node as HTMLElement).className===expected[i][1]&&sameText(node,expected[i][2])));
 if(!stable){control.replaceChildren(span('action',parts.action));
  if(parts.cost)control.append(document.createElement('wbr'),span('cost',parts.cost));
  if(parts.outcome)control.append(document.createElement('wbr'),span('outcome',parts.outcome));}
 if(control.getAttribute('aria-label')!==parts.full)control.setAttribute('aria-label',parts.full);}
}
const restored=load(localStorage);let c:Campaign=restored.campaign,paused=restored.found&&c.screen==='play',tab='journal',loaded=false,saved=true;
const parked=c as Campaign&{resumeStation?:unknown};
const reopenStation=restored.found&&typeof parked.resumeStation==='string'&&!!parked.resumeStation&&parked.resumeStation===stationBookmark(c);
delete parked.resumeStation;
// 第一次打開：車子已經在路上，碰一下螢幕就走。沒碰之前時間不動，也不存檔。
let waiting=!restored.found;if(waiting)begin(c);
// 暫停、設定和讀取舊檔不能偷偷開車。第一下轉向直接交給原按鍵。
function startDriving(){
 if(!waiting||!loaded||paused||c.screen!=='play')return;
 waiting=false;persist();render();
}
addEventListener('pointerdown',e=>{
 if(e.target instanceof Element&&e.target.closest('#left,#right,#world'))startDriving();
},{capture:true});
addEventListener('keydown',e=>{
 if(['arrowleft','arrowright','a','d'].includes(e.key.toLowerCase()))startDriving();
},{capture:true});
const wheel=new Steering();secondFinger(document);sameButton(document,'#controls');guardTransitions(document);
let lastControlKey='';
/** 光影：自動會看手機跑不跑得動；也可以自己固定。只記在這台裝置，不進存檔。 */
const LOOKS=['自動','省電','最省'],LOOK_KEY='emberline.look';let look=Number(localStorage.getItem(LOOK_KEY))%3||0;
let resumeOverlay=paused;const book=$('book') as HTMLDialogElement;
const renderer=new Renderer($('world') as HTMLCanvasElement,$('light') as HTMLCanvasElement);const sound=new Sound(()=>c.sound);
/** 存好了就不講，存不進去才講。 */
function persist(){
 if(waiting)return;
 const onPlatform=(document.getElementById('expedition') as HTMLDialogElement|null)?.open;
 const snapshot={...c,resumeStation:onPlatform?stationBookmark(c):undefined};
 saved=save(snapshot,localStorage);
 $('save-state').textContent=saved?'進度存好了':'進度存不進去，先到行車簿存一份備份。';$('save-state').dataset.quiet=String(saved);}
function applyLook(){try{localStorage.setItem(LOOK_KEY,String(look));}catch{/* 記不住也照樣能玩。 */}renderer.light.setLevel(2-look,look>0);}
if(look)renderer.light.setLevel(2-look,true);
// Only the Android staging overlay installs this bridge. Reuse backup validation
// and replace live state too, so the background saver cannot undo a restore.
if ((window as any).Capacitor?.isNativePlatform?.() && (window as any).Capacitor?.getPlatform?.() === 'android') (window as any).marsGame = {
  ready: () => book.open,
  take() {
    if (waiting) return null;
    persist();
    if (!saved) throw Error('save');
    const current = parseCampaign(localStorage.getItem('emberline.campaign.v1'));
    if (!current) throw Error('campaign');
    return current;
  },
  restore(value:unknown) {
    const next = parseCampaign(JSON.stringify(value));
    if (!next) return false;
    const candidate = keepAdSupply(c,next);
    if (!save(candidate,localStorage)) return false;
    c = candidate;
    waiting = false;
    return true;
  }
};

const native=Boolean((window as any).MarsGameNative?.native);
// 沒有原生外掛和單元設定（也就是網頁版）時，下面的入口都不會出現。
const ads=createAds(window,readAdConfig(document)),showAd=ads.watch;
// 廣告有自己的聲音，播的時候遊戲先安靜，看完再接回來。
ads.watch=async(...args)=>{sound.pause();try{return await showAd(...args);}finally{sound.unpause();}};
const supply=supplyBox(ads,{campaign:()=>c,save:()=>{persist();return saved;},refresh:()=>render()});
const adOffer=()=>adSupplyOpen(c)&&ads.available()?button('supply-ad',supplyBoxLabel(adSupplyLeft(c)).replace(/（.*/,'<span>$&</span>'),adSupplyLeft(c)?'':'disabled'):'';
for(const change of ['online','offline'])addEventListener(change,()=>render());
function act(fn:()=>unknown){const result=fn();if(result!==false){sound.play({name:'tap',gain:.5});persist();}else{messageText='';say(c.log.at(-1)??'再等一下，還沒準備好。');}render();}
function bind(id:string,fn:()=>unknown){$(id)?.addEventListener('click',()=>{if(paused&&$(id)?.closest('footer'))return;act(fn);});}
/** 網頁直接下載檔案。App 裡下載不會有任何反應，改到「備份」頁給一段備份碼。 */
async function exportSave(name:string){
 if(!native){download(c,name);return;}
 if(!book.open)openBook('import');else if(tab!=='import'){tab='import';renderBook();}
 const code=await backupCode(c),out=document.getElementById('backup-out');if(!out)return;
 const box=$('backup-code') as HTMLTextAreaElement,say=(text:string)=>{const n=document.getElementById('backup-note');if(n)n.textContent=text;},file=new File([code],name.replace('.json','.txt'),{type:'text/plain'});
 box.value=code;out.hidden=false;say('');out.scrollIntoView({block:'nearest'});
 $('backup-copy').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(code);ok=true;}catch{box.focus();box.select();ok=document.execCommand('copy');}say(ok?'複製好了。貼到備忘錄，或傳給自己收著。':'複製不了。按住上面的字，全選再複製。');};
 const share=$('backup-share') as HTMLButtonElement;share.hidden=!navigator.canShare?.({files:[file]});share.onclick=async()=>{try{await navigator.share({files:[file]});say('傳出去了。');}catch(e){if((e as Error).name!=='AbortError')say('傳不出去，改用複製的。');}};
}
function download(value:unknown,name:string){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function controls(){const offer=adOffer(),key=controlKey(c)+(c.screen==='report'?c.segment+':'+relayPending(c)+':'+aboard(c).length+':'+detourLabel(c):'')+(c.progress.dawn===undefined?'':c.progress.dawn>0?'light':'call')+offer+(c.screen==='stranded'?c.supplies:'');if(key===lastControlKey){updateControls();return;}lastControlKey=key;wheel.clear();const mode=modeFor(c.segment),p=c.progress;const el=$('controls');
 if(c.screen==='stranded')el.innerHTML=(c.level<3?button('refit','升級再搶修・6 補給<br><small>車體 75％，整備升一級</small>',c.supplies<6?'disabled':''):'')+offer+button('retry',retryLabel(c),'class="primary"');
 else if(c.screen==='intro')el.innerHTML=button('begin','出發','class="primary"')+button('dispatch-open','安排輪班')+(aboard(c).length?button('seats-open','座位表',seatsClass()):'');
 else if(c.screen==='report')el.innerHTML=button('upgrade',`整備升級 · 4 補給${c.level===3?'（已滿）':''}`,c.level>=3||c.supplies<4?'disabled':'')+offer+(c.segment<8?button('dispatch-open',relayPending(c)?'中繼站：選一箱帶走':'安排輪班',relayPending(c)?'class="primary"':'')+button('seats-open',`座位表・${aboard(c).length} 人`,aboard(c).length?seatsClass():'disabled'):'')+(c.segment<8&&!relayPending(c)?button('detour',detourLabel(c)):'')+button('next',relayPending(c)?'先選一箱':c.segment===8?'抵達最後一站':canBoard(c)?'搭上末班車':`出發：${['日間護航','暮色守點','列車守夜'][(c.segment+1)%3]}`,relayPending(c)?'disabled':'class="primary"');
 else if(c.screen==='ending')el.innerHTML=button('finale-open','每個人的下落')+button('again-open','帶著名冊再出發','class="primary"')+button('export-final','存一份備份')+button('view-book','翻閱行車簿');
 else if(mode==='convoy')el.innerHTML=button('left','','class="round turn" aria-label="往左開"')+button('drift','甩尾','class="primary"')+button('right','','class="round turn" aria-label="往右開"');
 else if(mode==='defense')el.innerHTML=['west','center','east'].map((id,i)=>button(`bait-${id}`,['放西側','放中央','放東側'][i]+'・1 補給',p.baitLeft>0||c.supplies<1?'disabled':'')).join('')+(!p.started?button('defend','不放餌，直接守')+button('radio-open',radioLog(c).done?'電台：人接到了':'電台：有人在求救'):'');
 else if(!p.started) {const run=ensureNight(c),ready=handoverReady(run);el.innerHTML=button('breath','看看安',run.voyage?.inspectedIds.includes(`D${run.day}:passenger-breathing`)?'disabled':'class="primary"')+button('window','看看窗戶',run.voyage?.inspectedIds.includes(`D${run.day}:window-silhouette`)?'disabled':'class="primary"')+button('seal-window','我猜是窗戶',ready?'class="primary"':'disabled')+button('seal-roof','我猜是車頂',ready?'class="primary"':'disabled');}
 else if(p.dawn!==undefined)el.innerHTML=p.dawn>0?'':button('call-light','拉汽笛，叫燈塔照過來','class="primary"');
 else el.innerHTML=button('counter-window',NIGHT_ACTIONS.window,c.supplies<counterCost(c,'window')?'disabled':actualThreat(c)==='window'?'class="primary"':'')+button('counter-roof',NIGHT_ACTIONS.roof,c.supplies<counterCost(c,'roof')?'disabled':actualThreat(c)==='roof'?'class="primary"':'')+button('brace',NIGHT_ACTIONS.brace);
 if(mode==='train'&&p.started&&c.screen==='play')el.insertAdjacentHTML('afterbegin','<span id="night-result" role="status"></span>');
 bind('refit',()=>refitRetry(c));bind('retry',()=>retry(c));bind('begin',()=>begin(c));bind('upgrade',()=>upgrade(c));bind('next',()=>{if(canBoard(c))return boardingGate(c,'direct',act);const moved=advance(c);if(c.screen==='ending')openFinale(0);return moved;});bind('export-final',()=>{void exportSave('emberline-journey.json');});bind('view-book',()=>openBook('journal'));bind('seats-open',()=>openSeats());bind('finale-open',()=>openFinale(0));bind('again-open',()=>openFinale(finalePages(c)-1));
 bind('detour',openDetour);
 bind('supply-ad',()=>{supply.open();return true;});bind('dispatch-open',()=>openDispatch());bind('radio-open',()=>{renderRadio();($('radio') as HTMLDialogElement).showModal();return true;});
 bind('drift',()=>drift(c));for(const id of ['west','center','east'])bind(`bait-${id}`,()=>requestBait(id as Lane));bind('defend',()=>{baitPreview=null;renderer.previewLane=null;c.progress.started=true;note(c,'守衛直接開打。想把敵人引開，隨時可以放誘餌。');});
 bind('breath',()=>inspect(c,'passenger-breathing'));bind('window',()=>inspect(c,'window-silhouette'));bind('seal-window',()=>seal(c,'window'));bind('seal-roof',()=>seal(c,'roof'));
 bind('counter-window',()=>counter(c,'window'));bind('counter-roof',()=>counter(c,'roof'));bind('brace',()=>counter(c,'brace'));bind('call-light',()=>callLight(c));
 for(const [id,dir] of [['left',-1],['right',1]] as const){const b=$(id);if(!b)continue;b.addEventListener('pointerdown',e=>{if(paused)return;const finger=(e as PointerEvent).pointerId;wheel.press('p'+finger,dir);b.setPointerCapture(finger);});for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,e=>wheel.release('p'+(e as PointerEvent).pointerId));}
}
function updateControls(){const p=c.progress;const radioOpen=document.getElementById('radio-open');if(radioOpen)radioOpen.textContent=radioLog(c).done?'電台：人接到了':'電台：有人在求救';for(const id of ['west','center','east']){const b=document.getElementById(`bait-${id}`) as HTMLButtonElement|null;if(b){const name=['西側','中央','東側'][['west','center','east'].indexOf(id)],active=p.bait===id&&p.baitLeft>0;const shift=canShift(c,id);b.disabled=(c.supplies<1&&!shift)||active;b.dataset.baitState=active?'active':p.baitCooldown>0?'cooldown':c.supplies<1?'empty':'ready';const forecast=baitForecast(c,id as Lane);b.dataset.targetCount=String(forecast.count);b.classList.toggle('primary',!p.started&&forecast.count>0&&!b.disabled);const [head,foot]=active?[name,`火還有 ${Math.ceil(p.baitLeft)} 秒`]:shift?[`${baitPreview===id?'確定改放':'改放'}${name}`,'不花補給']:!forecast.count?[name,'沒動靜']:p.baitCooldown>0?[`${name} ${forecast.count} 隻`,`${Math.ceil(p.baitCooldown)} 秒後能放`]:c.supplies<1?[`${name} ${forecast.count} 隻`,'補給不夠']:[baitPreview===id?`確定放${name}`:`${name} ${forecast.count} 隻`,'放餌・1 補給'];if(b.dataset.text!==head+foot){b.dataset.text=head+foot;b.innerHTML=`<b>${head}</b><small>${foot}</small>`;};b.title='放一次花 1 補給，撐 12 秒';}}const upgrade=document.getElementById('upgrade') as HTMLButtonElement|null;if(upgrade){upgrade.disabled=c.level>=3||c.supplies<4;upgrade.textContent=`整備升級 · 4 補給${c.level===3?'（已滿）':''}`;}for(const [id,zone] of [['breath','passenger-breathing'],['window','window-silhouette']] as const){const b=document.getElementById(id) as HTMLButtonElement|null;if(b){b.disabled=Boolean(p.night?.voyage?.inspectedIds.includes(`D${p.night.day}:${zone}`));b.classList.toggle('primary',!b.disabled);}}for(const id of ['seal-window','seal-roof']){const b=document.getElementById(id) as HTMLButtonElement|null;if(b){b.disabled=!handoverReady(ensureNight(c));b.classList.toggle('primary',!b.disabled);}}for(const [id,zone] of [['counter-window','window'],['counter-roof','roof']] as const){const b=document.getElementById(id) as HTMLButtonElement|null;if(b){const e=nightPresentation(c);b.disabled=c.supplies<counterCost(c,zone)||Boolean(e);b.classList.remove('primary');b.setAttribute('aria-pressed',String(e?.choice===zone));const full=nightControlText(c,zone);if(!sameText(b,full))b.textContent=full;}}const brace=document.getElementById('brace') as HTMLButtonElement|null;if(brace){const e=nightPresentation(c);brace.disabled=Boolean(e);brace.setAttribute('aria-pressed',String(e?.choice==='brace'));const full=nightControlText(c,'brace');if(!sameText(brace,full))brace.textContent=full;}}
function render(){const m=modeFor(c.segment),p=c.progress,ch=chapterFor(c);app.id='app';app.dataset.screen=c.screen;app.dataset.started=String(p.started);app.dataset.mode=m;app.dataset.reduced=String(c.reduced);app.dataset.paused=String(paused);$('controls').inert=paused;$('chapter').textContent=`第 ${Math.floor(c.segment/3)+1} 章・${ch.name}`;$('distance').textContent=`${c.segment+1} / 9`;
 $('supply').textContent=String(c.supplies);$('people').textContent=String(c.people);$('hull').textContent=String(Math.ceil(c.hull));$('level').textContent=String(c.level);
 app.dataset.rig=String(c.level);
 $('ad-armor').hidden=c.adArmor===undefined||c.screen!=='play';
 $('ad-armor').textContent=`減傷 ${AD_ARMOR}％`;
 $('phase').textContent=['清晨 6:20','傍晚 5:40','夜裡 11:10'][c.segment%3];
 $('title').textContent=c.screen==='intro'?'把他們帶到有光的地方。':c.screen==='stranded'?'車子趴下了。':c.screen==='ending'?`${ENDINGS[c.ending??'harbor'].title}。`:c.screen==='report'?stationName(c):{convoy:'護住車隊',defense:'讓屍群追錯方向',train:'先聽見，再決定'}[m];
 $('story').textContent=c.screen==='report'?reportSummary(c):c.screen==='ending'?`${ENDINGS[c.ending??'harbor'].text[0]}連同老席、熹、安，一共 ${c.people} 人到了燈塔。`:c.screen==='stranded'?'大家把車推回安全點。老席說：「免驚，修一修就能跑。」進度和接到的人都還在。':c.screen==='intro'?'北方燈塔還在發訊號。熹把補給搬好了，老席在按喇叭：「走囉，先去載公路上的人。」':m==='defense'&&onFlood(c)?`最後補給站開始漲潮了，${c.people} 位同行者一起守。月台下有三箱補給要搬，搬的時候沒有人開火。`:m==='defense'?`${['雪線中繼站','斷橋冷庫','最後補給站'][Math.floor(c.segment/3)]}。${c.people} 位同行者一起守。放誘餌把屍群引開，撐到貨裝完。`:m==='train'?`${c.people} 位同行者上車，今晚${CREW_NAMES[c.crew.plan.watch]}守夜。先看看安，再看看窗戶，猜猜東西會從哪裡撞進來。`:onIce(c)?'橋斷了，只能開結冰的河面。路邊有人在等，冰也在裂。放開方向鍵，車還會再滑一段。':onCoast(c)?'最後一段海岸公路，浪都打到路上了。車在右側會被浪打傷，爬在車上的也會被沖走。':'路邊有人在等車，開近一點他們就會上車。有東西爬上來，等牠們多幾隻再一起甩掉。';
 $('scene-message').textContent=c.screen==='report'&&c.segment===8?`九段已完成。${crewSummary()}`:c.screen==='report'?relayPending(c)?'車上只塞得下一箱，選一箱帶走再出發。':m==='defense'&&!mealFor(c)?relaySummary(c):`${seatsClass()?'排好座位就能用專長。':''}${mealFor(c)?`到下一站大家要吃飯，會用掉 ${mealFor(c)} 補給。`:''}`||crewSummary():c.screen==='stranded'?crewSummary():'';
 if(c.screen==='report'&&detourResult(c))$('story').textContent=detourResult(c)+$('story').textContent;
 if(c.adArmor!==undefined&&c.screen!=='play')$('scene-message').textContent+=`第 ${c.adArmor+1} 段已裝防撞墊，減傷 ${AD_ARMOR}％。`;
 if(c.screen==='report'&&m==='convoy'){
  const empty=missedSeat(c);
  if(empty)$('story').textContent+='　'+nameOf(empty)+'沒趕上。';
  $('phase').textContent=routeAt(c).time;
 }
 const dock=$('station-dock');
 dock.hidden=c.screen!=='report';
 if(!dock.hidden){
  const markup=stationView(c);
  if(dock.dataset.body!==markup){
   dock.innerHTML=markup;dock.dataset.body=markup;
   $('departments').onclick=()=>walkTrain(c,act,openSeats,openDispatch);
   if($('explore'))$('explore').onclick=()=>explore(c,act,persist);
   bindStationReturn(c,act,dock);
  }
 }else{dock.replaceChildren();delete dock.dataset.body;}
 // 換到新的一段，上一段的話就不再留在畫面上。
 if(shownSegment!==c.segment){shownSegment=c.segment;messageText=c.log.at(-1)??'';messageAt=0;$('message').textContent='';}else if(m!=='train'||!p.started)say(c.log.at(-1)??'');
 const overlay=$('overlay');overlay.hidden=!resumeOverlay;
 if(resumeOverlay){overlay.innerHTML='<span class="eyebrow">歡迎回來</span><h2>上次開到這裡。</h2><p>人都還在車上，補給也沒少。</p>'+button('resume','繼續旅程','class="primary"');$('resume').onclick=()=>{paused=false;resumeOverlay=false;render();};}
 controls();updateNumbers();measure();if(loaded)renderer.draw(c,performance.now()/1000);$('title-plate').hidden=c.screen!=='intro';app.dataset.waiting=String(waiting);
}
/** 猜對猜錯在第一波直接寫出來，才知道剛才那一下有沒有用。 */
function guessNote(){const f=c.progress.night?.flags??[];return f.some(x=>x.startsWith('handover:matched:'))?'猜對了，多 6 秒準備｜':f.some(x=>x.startsWith('handover:missed:'))?'猜錯邊，少 3 秒準備｜':'';}
function crewSummary(){const tired=CREW_NAMES.map((name,i)=>c.crew.fatigue[i]?`${name} ${c.crew.fatigue[i]} 格`:'').filter(Boolean);return `現在是${CREW_NAMES[c.crew.plan.driver]}開車、${CREW_NAMES[c.crew.plan.watch]}守夜、${CREW_NAMES[c.crew.plan.rest]}休息。${tired.length?`疲勞：${tired.join('、')}。`:''}`;}
const dispatch=$('dispatch') as HTMLDialogElement;
let dispatchReceipt=false,relaySelection:'rescue'|'repair'|null=null,crewApplied=false;
function openDispatch(){if(!['intro','report'].includes(c.screen)||c.segment===8)return false;dispatchReceipt=false;relaySelection=null;crewApplied=c.crew.planConfirmed;renderDispatch();dispatch.showModal();return true;}
function renderDispatch(){
 dispatch.dataset.riskConfirm='false';
 $('dispatch-title').textContent=relayPending(c)?'只帶得走一箱':dispatchReceipt?'帶上車了':'今天誰做什麼';
 $('dispatch').dataset.choice=String(relayPending(c));
 $('dispatch').dataset.receipt=String(dispatchReceipt);$('dispatch-close').textContent=relayPending(c)?'等一下再選':'返回';
 $('dispatch-content').innerHTML=dispatchReceipt?relayReceipt(c):dispatchView(c,relaySelection,crewApplied);
 for(const el of document.querySelectorAll<HTMLButtonElement>('.role-switch button'))el.onclick=()=>{
  const role=el.dataset.role as Role,person=Number(el.dataset.person);
  if(c.crew.plan[role]===person)return;
  $('swap-preview').textContent=`${CREW_NAMES[person]}和${CREW_NAMES[c.crew.plan[role]]}對調，會變這樣：`;$('crew-comparison').hidden=false;$('crew-comparison').innerHTML=crewComparison(c,person,role);
  const nextPlan={...c.crew.plan},old=ROLES.find(r=>nextPlan[r]===person)!;nextPlan[old]=nextPlan[role];nextPlan[role]=person;for(const b of document.querySelectorAll<HTMLButtonElement>('.role-switch button')){b.removeAttribute('data-pending');b.setAttribute('aria-pressed',String(nextPlan[b.dataset.role as Role]===Number(b.dataset.person)));}el.dataset.pending='true';
  document.querySelectorAll<HTMLButtonElement>('.role-switch button').forEach(b=>b.disabled=true);
  if(!$('crew-preview-cancel')){const cancel=document.createElement('button');cancel.id='crew-preview-cancel';cancel.textContent='不換了';cancel.onclick=()=>renderDispatch();$('crew-apply').after(cancel);}
  const oldRole=ROLES.find(r=>c.crew.plan[r]===person)!;document.getElementById(`crew-${oldRole}-${c.crew.plan[role]}`)!.dataset.pending='true';
  document.querySelector('.crew-effect')!.innerHTML='<summary>為什麼有快有慢？</summary>'+crewEffectView(c,{person,role});const comparisonSource=$('crew-comparison').querySelector('.swap-columns');if(comparisonSource)document.querySelector('.crew-effect')!.append(comparisonSource);$('crew-comparison').querySelector('.comparison-details')?.remove();for(let i=0;i<3;i++){document.querySelectorAll('.crew-card-plan')[i].innerHTML=crewCardView(c,i,{person,role});document.querySelectorAll('.crew-row')[i].setAttribute('data-risk',String(c.crew.fatigue[i]===3&&nextPlan.rest!==i));}
  const apply=$('crew-apply') as HTMLButtonElement;apply.disabled=false;apply.classList.add('primary');apply.textContent='確定對調';apply.closest('.swap-panel')!.setAttribute('data-state','preview');$('dispatch-content').querySelector('.roster-intro')!.textContent='還沒換喔，按「確定對調」才算。';
  const commit=()=>{const text=swapPreview(c,person,role);act(()=>assignCrew(c,role,person));crewApplied=true;renderDispatch();$('swap-preview').textContent=text;document.getElementById(el.id)?.focus();};
  apply.onclick=()=>{$('crew-preview-cancel')?.remove();const risky=ROLES.filter(r=>r!=='rest'&&c.crew.fatigue[nextPlan[r]]===3);if(risky.length){$('swap-preview').textContent=risky.map(r=>`${CREW_NAMES[nextPlan[r]]}已經累到底了，還要他${{driver:'開車',watch:'守夜',rest:'休息'}[r]}嗎？`).join('');apply.textContent='還是要換';apply.dataset.risk='true';dispatch.dataset.riskConfirm='true';const details=document.createElement('section');details.id='crew-risk-details';details.innerHTML='<h3>他真的很累了</h3>'+risky.map(r=>{const i=nextPlan[r];return `<div class="risk-person"><div class="crew-portrait portrait-${i}" role="img" aria-label="${CREW_NAMES[i]}頭像"></div><div class="crew-card-plan"><b>${CREW_NAMES[i]}・疲勞 3／3</b>${crewRiskView(c,i,{person,role})}</div></div>`;}).join('')+`<p>換完會是${CREW_NAMES[nextPlan.driver]}開車、${CREW_NAMES[nextPlan.watch]}守夜、${CREW_NAMES[nextPlan.rest]}休息。</p>`;apply.closest('.swap-panel')!.before(details);const cancel=document.createElement('button');cancel.id='crew-cancel';cancel.textContent='不換了';cancel.onclick=()=>renderDispatch();apply.after(cancel);apply.onclick=commit;}else commit();};
 };
 bind('relay-roster',()=>{dispatchReceipt=false;crewApplied=c.crew.planConfirmed;renderDispatch();});
 for(const id of ['rescue','repair'] as const){const el=document.getElementById(`relay-${id}`);if(el)el.onclick=()=>{relaySelection=id;renderDispatch();document.getElementById(`relay-${id}`)?.focus();};}
 bind('relay-depart',()=>{if(!relaySelection)return false;const ok=chooseRelay(c,relaySelection);if(ok){lastControlKey='';dispatchReceipt=true;renderDispatch();}return ok;});
}
/** 第一次有人可以排座位時，按鈕加外框，直到打開過一次。 */
function seatsClass(){return aboard(c).length&&!c.hints.includes('seats-first')?'class="hinting"':'';}
const seatsBox=$('seats') as HTMLDialogElement,talkBox=$('talk') as HTMLDialogElement,finaleBox=$('finale') as HTMLDialogElement;
let seatPicked:SeatId='lookout',seatMessage='';
function openSeats(){if(!aboard(c).length)return false;seatPicked=(['lookout','flank','stove','medic','tail'] as SeatId[]).find(s=>!c.seats[s])??'lookout';seatMessage='';if(!c.hints.includes('seats-first')){c.hints.push('seats-first');seatMessage='坐對位置，專長才用得上。有金框的人，適合現在選的這個位置。';}renderSeats();if(!seatsBox.open)seatsBox.showModal();return true;}
function renderSeats(){
 $('seats-content').innerHTML=seatsView(c,seatPicked,seatMessage);
 for(const el of document.querySelectorAll<HTMLButtonElement>('#seats .seat'))el.onclick=()=>{seatPicked=el.dataset.seat as SeatId;seatMessage='';renderSeats();document.getElementById(el.id)?.focus();};
 const change=(id:string|null)=>{const before={...c.seats};act(()=>setSeat(c,seatPicked,id));seatMessage=swapNote(before,c,seatPicked,nextMode(c));renderSeats();};
 for(const el of document.querySelectorAll<HTMLButtonElement>('#seats .rider'))el.onclick=()=>change(c.seats[seatPicked]===el.dataset.person?null:el.dataset.person!);
 $('seat-clear').onclick=()=>change(null);$('seat-auto').onclick=()=>{act(()=>autoSeat(c));seatMessage='照專長和體力排好了，不滿意自己再換。';renderSeats();};
 const chef=works(c,'cook');if(chef&&!c.hints.includes('cook-pot')){c.hints.push('cook-pot');$('seat-cook').classList.add('hinting');$('seat-note').textContent=`${nameOf(chef)}靠爐時，出發前可以煮一鍋，全車都少累 1 格。`;}
 $('seat-cook').onclick=()=>{act(()=>cook(c));seatMessage='大家吃了一頓熱的，少累 1 格。';renderSeats();};
}
$('seats-close').onclick=()=>seatsBox.close();seatsBox.addEventListener('close',()=>{lastControlKey='';persist();render();});
function openTalk(){const t=currentTalk(c);if(!t)return false;$('talk-title').textContent=t.title;$('talk-close').hidden=false;$('talk-content').innerHTML=talkView(c,t);for(const el of document.querySelectorAll<HTMLButtonElement>('#talk [data-option]'))el.onclick=()=>settleTalk(Number(el.dataset.option));if(!talkBox.open)talkBox.showModal();talkBox.scrollTop=0;return true;}
function settleTalk(option:number){const before=snapshot(c);let text:string|null=null;act(()=>{text=answer(c,option);return text!==null;});if(text===null)return;$('talk-close').hidden=true;$('talk-content').innerHTML=talkResult(c,text,before);$('talk-next').onclick=()=>{if(!openTalk())talkBox.close();};talkBox.scrollTop=0;$('talk-next').focus({preventScroll:true});}
$('talk-close').onclick=()=>settleTalk(-1);talkBox.addEventListener('cancel',e=>{e.preventDefault();if(!$('talk-close').hidden)settleTalk(-1);else $('talk-next').click();});talkBox.addEventListener('close',()=>{persist();render();});
let finalePage=0,companion='';
function openFinale(page:number){if(c.screen!=='ending')return false;finalePage=page;companion='';renderFinale();if(!finaleBox.open)finaleBox.showModal();return true;}
function renderFinale(){
 $('finale-content').innerHTML=finaleView(c,finalePage,companion);$('finale-content').scrollTop=0;
 $('finale-prev').onclick=()=>{finalePage--;renderFinale();};$('finale-next').onclick=()=>{finalePage++;renderFinale();};
 for(const el of document.querySelectorAll<HTMLButtonElement>('#finale [data-companion]'))el.onclick=()=>{companion=companion===el.dataset.companion?'':el.dataset.companion!;renderFinale();};
 const go=document.getElementById('again');if(go)go.onclick=()=>{const next=again(c,companion);if(!next)return;c=next;lastControlKey='';finaleBox.close();persist();render();};
}
$('finale-close').onclick=()=>finaleBox.close();
/** 專長動作：只在用得上時出現，放在畫面左側。 */
const ACTIONS:{id:string;show:()=>boolean;ready:()=>boolean;label:()=>string;run:()=>unknown}[]=[
 {id:'act-weld',show:()=>c.screen==='play'&&modeFor(c.segment)!=='train'&&!!works(c,'mech'),ready:()=>canWeld(c),label:()=>c.progress.weld>0?`補焊中 ${Math.ceil(c.progress.weld)}`:`補焊・剩 ${2-(c.progress.used.weld??0)}`,run:()=>weld(c)},
 {id:'act-rope',show:()=>!!ropeTarget(c),ready:()=>!!ropeTarget(c),label:()=>`拋繩拉${nameOf(ropeTarget(c)??'')}`,run:()=>throwRope(c)},
 {id:'act-haul',show:()=>c.screen==='play'&&onFlood(c)&&c.progress.started&&(cratesLeft(c)>0||c.progress.haul>0),ready:()=>c.progress.haul===0&&c.progress.weld===0&&cratesLeft(c)>0,label:()=>c.progress.haul>0?`搬箱中 ${Math.ceil(c.progress.haul)}`:`搬箱・剩 ${cratesLeft(c)}`,run:()=>haul(c)},
 {id:'act-fish',show:()=>canFish(c),ready:()=>canFish(c),label:()=>'拉回一箱',run:()=>fish(c)},
 {id:'act-hold',show:()=>c.screen==='play'&&modeFor(c.segment)==='defense'&&c.progress.started&&!!works(c,'radio')&&!c.progress.used.hold,ready:()=>canHold(c),label:()=>'喊停',run:()=>hold(c)},
 {id:'act-whistle',show:()=>c.screen==='play'&&modeFor(c.segment)==='train'&&c.progress.started&&!!works(c,'radio')&&!c.progress.used.whistle,ready:()=>canWhistle(c)&&!nightPresentation(c),label:()=>'鳴笛・3 補給',run:()=>counter(c,'whistle')}
];
let actionKey='';
function updateActions(){
 const shown=ACTIONS.filter(a=>a.show()),key=shown.map(a=>a.id).join(),host=$('actions');
 if(key!==actionKey){actionKey=key;host.innerHTML=shown.map(a=>button(a.id,'')).join('');for(const a of shown)$(a.id).onclick=()=>{if(!paused)act(a.run);};}
 for(const a of shown){const b=$(a.id) as HTMLButtonElement,text=a.label();if(!sameText(b,text))b.textContent=text;b.disabled=!a.ready();}
}
/** 第一次用得上時，用一句話加外框說明；看過就不再出現。 */
let hint:Hint|null=null,hintLeft=0;
function updateHint(dt:number){
 const el=$('hint');if(hint){hintLeft-=dt;if(hintLeft<=0||c.screen!=='play')dismissHint();return;}
 const next=hintsFor(c)[0];if(!next)return;hint=next;hintLeft=c.segment<3?3.6:5;c.hints.push(next.key);renderer.hint=next.target;
 const host=document.querySelector<HTMLElement>('.captions')!;if(el.parentElement!==host)host.prepend(el);el.hidden=false;el.innerHTML=(next.who?face(next.who,44):'')+`<span>${next.text}</span>`;
 document.querySelectorAll('.hinting').forEach(e=>e.classList.remove('hinting'));if(next.target.startsWith('#'))document.querySelector(next.target)?.classList.add('hinting');if(next.target==='bait')document.querySelectorAll('footer [id^=bait-]').forEach(e=>e.classList.add('hinting'));if(next.target==='signal')$('contact-signal').classList.add('hinting');
}
function dismissHint(){hint=null;renderer.hint='';$('hint').hidden=true;document.querySelectorAll('.hinting').forEach(e=>e.classList.remove('hinting'));}
$('hint').onclick=dismissHint;
$('dispatch-close').onclick=()=>dispatch.close();dispatch.addEventListener('close',()=>{persist();render();});
let radioPlayback=0;
function renderRadio(){$('radio-content').innerHTML=radioView(c);for(const action of ['call','west','east','send-west','send-east'] as const){const el=document.getElementById('radio-'+action);if(el)el.onclick=()=>{if(action.startsWith('send-')){act(()=>radioAction(c,action));renderRadio();}else playRadio(action as RadioGroup);};}}
function playRadio(group:RadioGroup){
 const token=++radioPlayback,signal=RADIO_SIGNALS[Math.floor(c.segment/3)],timeline=radioTimeline(signal[group==='call'?'code':group]);
 $('radio-content').dataset.playing=group;document.querySelectorAll<HTMLButtonElement>('#radio-content button').forEach(b=>b.disabled=true);
 const panel=document.querySelector(`[data-radio-group="${group}"]`)!,beats=panel.querySelectorAll<HTMLElement>('[data-beat]');
 const current=()=>token===radioPlayback&&($('radio') as HTMLDialogElement).open;
 for(const frame of timeline){setTimeout(()=>{if(!current())return;beats.forEach(b=>b.dataset.lit='false');const b=beats[frame.index];b.dataset.lit='true';b.querySelector('b')!.textContent=frame.beat;$('radio-playback').textContent=`${{call:'求救',west:'西側',east:'東側'}[group]}・第 ${frame.index+1} 拍：${frame.beat}`;sound.beep(group,frame.duration/1000);},frame.start);
 setTimeout(()=>{if(current())beats[frame.index].dataset.lit='false';},frame.start+frame.duration);}
 const last=timeline.at(-1)!;setTimeout(()=>{if(!current())return;radioAction(c,group);persist();delete $('radio-content').dataset.playing;renderRadio();},last.start+last.duration+180);
}
$('radio-close').onclick=()=>{radioPlayback++;delete $('radio-content').dataset.playing;($('radio') as HTMLDialogElement).close();persist();render();};
($('radio') as HTMLDialogElement).addEventListener('close',()=>{radioPlayback++;delete $('radio-content').dataset.playing;});
/** 上方那行：現在離過關還差什麼。中間偏下的字幕：這一刻聽到、看到什麼。說明都在暫停頁，不放在戰場上。 */
function updateNumbers(){
 const p=c.progress,m=modeFor(c.segment),play=c.screen==='play';updateControls();renderNightControls();updateActions();
 const bp=$('bait-preview');bp.hidden=!(baitPreview&&play&&m==='defense');if(baitPreview){const f=baitForecast(c,baitPreview),wait=Math.ceil(Math.max(p.baitLeft,p.baitCooldown)),side=LANE_NAMES[baitPreview];
  bp.querySelector('span')!.textContent=canShift(c,baitPreview)?`把餌改放到${side}，不花補給，這一段只能改一次。`:!f.count?`${side}現在沒有動靜。`:wait?`${side}有 ${f.count} 隻會跟。還要等 ${wait} 秒才能再放。`:`${side} ${f.count} 隻會跟著走，花 1 補給。再點一次就放。`;}
 $('hull').dataset.low=String(c.hull<45);
 const event=nightPresentation(c),before=event?.phase==='selected',resources=visibleResources(c);
 $('shield-live').textContent=String(resources.shield);$('reserve-live').textContent=String(c.repairCredit);$('spare').hidden=!resources.shield&&!c.repairCredit;$('level').textContent=String(resources.level);$('people').textContent=String(resources.people);
 $('hull').textContent=String(event&&before?event.beforeHull:event?event.afterHull:Math.ceil(resources.hull));$('supply').textContent=String(event?(before?event.beforeSupplies:event.afterSupplies)??c.supplies:resources.supplies);
 app.dataset.nightPhase=event?.phase??'signal';
 const watcher=CREW_NAMES[c.crew.plan.watch],action=event?.choice?NIGHT_ACTIONS[event.choice]:NIGHT_ACTIONS.brace,result=event?(before?`${action}，抓穩……`:event.phase==='impact'?`${ZONE_NAMES[event.threat]}被撞了！`:event.outcome==='blocked'?`${watcher}用護板擋下來了，車沒事`:event.outcome==='countered'?`${event.choice==='brace'?'車廂撐住了':event.choice==='whistle'?'汽笛把牠嚇跑了':'擋對了'}，車沒事`:c.repairUse&&c.repairUse.beforeHull===event.beforeHull&&c.repairUse.afterHull===event.afterHull?`車被撞到，零件馬上補回 ${event.afterHull}％`:`${event.cost?'擋錯邊了':'沒東西擋'}，車體 ${event.beforeHull}→${event.afterHull}％`):'';
 $('controls').dataset.result=result;const line=document.getElementById('night-result');if(line)line.textContent=result;
 let signal='';
 if(play&&m==='defense'){const raids=campaignRaids(c),next=raids[p.defenseBatch],from=(r:typeof next)=>r.lanes.map(l=>`${LANE_NAMES[l.lane]} ${l.count} 隻`).join('、');
  signal=!p.started?`門口有眼睛在亮：${from(raids[0])}`:next&&next.at-p.time<=EYES_AHEAD?`門口又有眼睛亮了：${from(next)}`:p.divertedGroups.length>=2&&p.time<40?`引開夠了，再撐 ${Math.max(0,Math.ceil(40-p.time))} 秒`:'';}
 if(play&&p.dawn!==undefined)signal=p.dawn>0?'牠怕光。抓著的爪子一根一根鬆開。':'牠還掛在車頂上！';
 else if(play&&beastWave(c)&&!event)signal=p.wave===4?'整面窗都黑了。那隻大的就貼在外面。':'車頂往下凹。牠整隻爬上來了。';
 else if(play&&m==='train'&&p.started&&!event){const kid=nextThreat(c),who=nameOf(works(c,'kid')??'');signal=`${p.wave===1?guessNote():''}${actualThreat(c)==='window'?'有東西貼著玻璃在敲，窗霜都震下來了。':'頭頂有東西在拖，灰一直掉下來。'}${kid?`｜${who}：「${kidCall(works(c,'kid')??'',kid==='window'?'窗戶那邊':'頭頂')}」`:''}`;}
 if(event)signal=result;
 if(play&&m==='train'&&!p.started)signal=evidence(c);
 let steer='';
 if(play&&m==='convoy'&&c.segment===0){
  const first=p.stops[0];
  if(first&&!first.done&&p.time<first.at+9.1){
   const near=Math.abs(stopX(first)-p.x)<=STOP_REACH;
   const side=first.side==='right'?'右':'左';
   steer=near?'':first.side;
   signal=near?`放開，等${nameOf(first.id)}上車`:`按住${side}鍵接${nameOf(first.id)}`;
  }else if(waiting)signal='按左右鍵開車';
 }
 const ice=play&&m==='convoy'&&!waiting?iceAdvice(c):'';
 if(play&&m==='convoy'&&!waiting){
  const danger=roadAlert(p);
  const climb=climberAlarm(p.enemies,c.hull,p.cooldown<=p.time).urgent?'爬上來兩隻了，甩尾！':'';
  // 冰面同時有多條裂縫時只送出一個安全方向，車道仍各自保留裂冰動畫。
  if(ice||danger||climb)steer='';
  signal=ice||danger||climb||signal||radioChat(c);
 }
 if(app.dataset.steer!==steer)app.dataset.steer=steer;
 const iceAlert=String(!!ice);
 if(app.dataset.iceAlert!==iceAlert)app.dataset.iceAlert=iceAlert;
 const cs=$('contact-signal');cs.dataset.zone=play&&m==='train'&&p.started&&event&&!before?event.threat:'';if(cs.dataset.text!==signal){cs.dataset.text=signal;cs.replaceChildren(...(signal?signal.split('｜'):[]).map(text=>{const el=document.createElement('span');el.textContent=text;return el;}));}
 $('timer').textContent=countdown(c);$('scene-label').textContent=clockNote(c);
 const route=$('route-light');
 let detail='';
 if(play&&m==='convoy'){
  const q=routeAt(c);detail=q.name+'・'+q.time+q.weather;
 }else if(play&&m==='train')detail=trainGearHint(c);
 route.hidden=!detail;
 if(!sameText(route,detail))route.textContent=detail;
 const task=detourMeter(c),meter=$('detour-live');
 meter.hidden=!task;if(!sameText(meter,task))meter.textContent=task;
 const exit=$('exit-receipt'),ef=p.exitFeedback;exit.hidden=!(play&&m==='defense'&&ef&&p.time-ef.at<3);exit.textContent=ef?`${LANE_NAMES[(ef.group.split(':')[1]??'center') as Lane]}那一群被引走了`:'';
 if(m==='convoy'&&$('drift')){const b=$('drift') as HTMLButtonElement,on=p.enemies.filter(e=>e.slot>=0&&e.state==='attack').length,text=p.cooldown>p.time?`甩尾\n${Math.ceil(p.cooldown-p.time)} 秒`:'甩尾';b.disabled=p.cooldown>p.time;b.classList.toggle('urgent',play&&climberAlarm(p.enemies,c.hull,p.cooldown<=p.time).urgent);if(!sameText(b,text))b.textContent=text;b.dataset.on=String(on);b.setAttribute('aria-label',b.disabled?text:on?`甩尾，甩掉 ${on} 隻`:'甩尾');}
 if(messageAt&&performance.now()-messageAt>4600)$('message').classList.add('old');
}
/** 行車訊息像字幕：新的一句出現幾秒就淡掉，都記在行車簿。 */
let messageAt=0,messageText='',shownSegment=-1;
function say(text:string){if(text===messageText)return;messageText=text;messageAt=performance.now();const el=$('message');el.textContent=text;el.classList.remove('old');}
/** 介面蓋住場景的範圍，畫面重點要避開。 */
function measure(){const h=innerHeight,top=document.querySelector('.hud')!.getBoundingClientRect(),low=$('controls').getBoundingClientRect(),side=innerWidth/innerHeight>=1.25&&c.screen==='play'&&modeFor(c.segment)!=='train';renderer.inset={top:top.bottom,bottom:side?0:Math.max(0,h-low.top),right:side&&modeFor(c.segment)==='defense'?innerWidth-low.left:0};app.style.setProperty('--low',`${side?6:Math.max(0,h-low.top)}px`);}
addEventListener('resize',()=>requestAnimationFrame(measure));
// 專長按鈕疊在字幕和提示的上面，字多就往上讓。
new ResizeObserver(([e])=>app.style.setProperty('--words',`${Math.ceil(e.contentRect.height)}px`)).observe(document.querySelector('.captions')!);
let rosterFilter:RosterFilter='aboard',rosterPicked='';
function openBook(which='journal'){baitPreview=null;renderer.previewLane=null;$('bait-preview').hidden=true;wheel.clear();paused=true;resumeOverlay=false;tab=which;persist();renderBook();if(!book.open)book.showModal();}
function renderBook(){const body=$('book-content');book.dataset.page=tab;document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
 if(tab==='journal'){body.innerHTML=`<p class="eyebrow">${chapterFor(c).place}</p><h3>第 ${Math.floor(c.segment/3)+1} 章 · 同行 ${c.people} 人</h3><p>${plain(c.lastReport||chapterFor(c).story)}</p>${seatHistory(c)?'<p>'+plain(seatHistory(c))+'</p>':''}<ul class="journal"></ul>${detourHistory(c)}<div class="book-actions">${button('export','存一份備份')}${button('return','先停在這裡')}</div>`;for(const t of c.log.slice(-4)){const li=document.createElement('li');li.textContent=t;body.querySelector('ul')!.append(li);}bind('export',()=>{void exportSave('emberline-save.json');});bind('return',()=>{book.close();paused=true;resumeOverlay=true;render();});}
 if(tab==='roster'){body.innerHTML=rosterView(c,rosterFilter,rosterPicked);$('roster-aboard').onclick=()=>{rosterFilter='aboard';renderBook();};$('roster-missed').onclick=()=>{rosterFilter='missed';renderBook();};for(const el of document.querySelectorAll<HTMLButtonElement>('[data-mug]'))el.onclick=()=>{rosterPicked=el.dataset.mug!;renderBook();};}
 if(tab==='settings'){body.innerHTML=`<h3>設定</h3><button type="button" id="language" data-local-language>${languageCaption()}</button>${button('sound',c.sound?'音效：開啟':'音效：關閉')}${button('motion',c.reduced?'減少動態：開啟':'減少動態：關閉')}${button('look',`畫面：${LOOKS[look]}`)}${button('privacy-policy','隱私政策','aria-haspopup="dialog"')}<p>按住畫面下方的左右鍵轉方向，點「甩尾」把爬上車的甩掉，射擊是自動的。點右上角的行車簿會暫停。離開畫面時間會停，回來要自己按繼續。</p>${ads.supported()?`<p>免費遊玩，沒有內購。App 裡只有一種廣告：你自己點開的補給箱，看完拿 3 份補給，下一段或搶修這一段車體減傷 ${AD_ARMOR}％，不累加。廣告不會自動跳出來。廣告由 Google AdMob 播放，要有網路才能播。進度只留在這台裝置，怕不見可以到「備份」存一份。</p>${button('ad-privacy','廣告隱私選項')}<p id="ad-privacy-note" role="status"></p>`:'<p>免費遊玩，沒有內購。目前沒有可看的廣告。進度只留在這台裝置，怕不見可以到「備份」存一份。</p>'}<p class="about">燼途：最後一站　版本 ${STORE_VERSION}<br>圖片是誰做的、用了哪些授權，公開的原始碼裡都有寫。</p>`;$('language').onclick=changeLanguage;$('privacy-policy').onclick=readPolicy;if(ads.supported())$('ad-privacy').onclick=async()=>{$('ad-privacy-note').textContent='正在確認……';const note=PRIVACY_NOTE[await ads.privacy()];if(tab==='settings'&&document.getElementById('ad-privacy-note'))$('ad-privacy-note').textContent=note;};bind('sound',()=>{c.sound=!c.sound;if(!c.sound)sound.pause();else sound.unpause();renderBook();});bind('look',()=>{look=(look+1)%3;applyLook();renderBook();});bind('motion',()=>{c.reduced=!c.reduced;renderBook();});}
 if(tab==='import'){body.innerHTML=`<section class="backup-part"><h3>備份</h3><p>換手機，或怕進度不見，先存一份起來。之後在這裡選那份檔案，或貼上備份碼，就能接回來。</p><div class="book-actions">${button('export-before','存一份現在的進度')}</div><div id="backup-out" hidden><p>這段字就是你的進度。複製起來收好，換手機時貼到下面的「接回備份」。</p><textarea id="backup-code" readonly rows="3" aria-label="備份碼"></textarea><div class="book-actions">${button('backup-copy','複製','class="primary"')}${button('backup-share','傳出去','hidden')}</div><p id="backup-note" role="status"></p></div></section><section class="backup-part"><h3>接回備份</h3><label>這份檔案是<select id="source"><option value="emberline">燼途：接回進度</option><option value="ashes">灰燼護航：換一次補給</option><option value="storm">暴風啟示錄：換一次補給</option><option value="train">夜行列車：換一次補給</option></select></label><div class="book-actions"><label class="file-pick">選檔案<input id="legacy" type="file" accept=".json,.txt,application/json,text/plain"></label></div><label class="paste-box">或把備份碼貼在這裡<textarea id="paste-code" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label><div class="book-actions">${button('confirm-import','就用這份','disabled')}</div><p id="import-note" role="status">接回以前的進度，現在的會被換掉。怕的話，先存一份。</p></section>`;let raw='';const input=$('legacy') as HTMLInputElement,paste=$('paste-code') as HTMLTextAreaElement;input.onchange=async()=>{const file=input.files?.[0];raw='';($('confirm-import') as HTMLButtonElement).disabled=true;if(!file)return;if(file.size>(($('source') as HTMLSelectElement).value==='emberline'?1500000:250000)){$('import-note').textContent='這個檔案太大了，應該不是備份。換一個試試。';return;}const text=await file.text();if(!input.isConnected||input.files?.[0]!==file)return;raw=text;paste.value='';$('import-note').textContent=`選好了：${file.name}。按「就用這份」才會動。`;($('confirm-import') as HTMLButtonElement).disabled=false;};paste.oninput=()=>{raw=paste.value;input.value='';($('confirm-import') as HTMLButtonElement).disabled=!raw.trim();};bind('export-before',()=>{void exportSave('emberline-before-import.json');});$('confirm-import').onclick=async()=>{const source=($('source') as HTMLSelectElement).value;if(source==='emberline'){const text=await readBackup(raw);if(!input.isConnected)return;const restored=parseCampaign(text);if(!restored){$('import-note').textContent='讀不懂這份備份，進度沒有動。';return;}c=keepAdSupply(c,restored);persist();render();$('import-note').textContent='進度接回來了，關掉行車簿就能繼續。';return;}const r=importLegacy(c,source as LegacySource,raw);$('import-note').textContent=r.message;if(r.ok){persist();render();($('confirm-import') as HTMLButtonElement).disabled=true;}};}
}
$('pause').onclick=()=>openBook();$('close').onclick=()=>book.close();document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab!;renderBook();book.scrollTop=0;});book.addEventListener('close',()=>{paused=resumeOverlay;wheel.clear();persist();render();});
const KEYS:Record<string,number>={arrowleft:-1,a:-1,arrowright:1,d:1};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!book.open&&!dispatch.open&&!supply.isOpen()&&!document.querySelector('dialog[open]')&&!($('radio') as HTMLDialogElement).open){e.preventDefault();openBook();return;}if(paused||c.screen!=='play'||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;const dir=KEYS[e.key.toLowerCase()];if(dir){e.preventDefault();wheel.press(e.key.toLowerCase(),dir);}if(e.code==='Space'&&modeFor(c.segment)==='convoy'&&e.target===document.body){e.preventDefault();if(!e.repeat)act(()=>drift(c));}});
document.addEventListener('keyup',e=>wheel.release(e.key.toLowerCase()));
function background(){wheel.clear();if(c.screen==='play'){paused=true;resumeOverlay=true;persist();render();}else persist();}
document.addEventListener('visibilitychange',()=>{if(document.hidden)background();else{renderer.refresh();render();}});window.addEventListener('pagehide',background);window.addEventListener('resize',()=>{if(loaded)updateNumbers();});window.addEventListener('blur',background);
$('world').addEventListener('click',e=>{if(paused||c.screen!=='play')return;const foe=works(c,'gun')&&modeFor(c.segment)!=='train'?renderer.enemyPoint((e as MouseEvent).clientX,(e as MouseEvent).clientY):null;if(foe!==null){act(()=>aimAt(c,foe));return;}if(modeFor(c.segment)==='defense'){const zone=renderer.baitPoint((e as MouseEvent).clientX,(e as MouseEvent).clientY);if(zone)act(()=>requestBait(zone));return;}if(modeFor(c.segment)!=='train')return;const zone=renderer.inspectPoint((e as MouseEvent).clientX,(e as MouseEvent).clientY);if(!zone)return;if(c.progress.started){if(nightPresentation(c))return;if(zone!=='passenger')act(()=>counter(c,zone));}else if(zone!=='roof')act(()=>inspect(c,zone==='passenger'?'passenger-breathing':'window-silhouette'));});
let heard:Mark|null=null,cued:unknown=null;
/** 畫好這一格，順便把聲音對齊同一個狀態。 */
function hear(){const quiet=paused||!!document.querySelector('dialog[open]');for(const q of cues(heard,c))sound.play(q);heard=mark(c);sound.track(trackFor(c));if(c.screen==='play'&&modeFor(c.segment)==='defense'&&c.progress.started&&cued!==c.progress&&sound.report().track==='holdout'){cued=c.progress;sound.seek('holdout',holdoutAt(c));}sound.level(musicLevel(c,quiet),quiet?.25:1);sound.loops(quiet&&c.screen==='play'&&paused?[]:loops(c,renderer.carriageArt.state));}
const punch=new Impact();
let last=performance.now(),lastSave=0,lastHud=0;const samples:number[]=[];
function frame(now:number){const start=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;const phase=nightPresentation(c)?.phase,screen=c.screen,bait=Number(c.progress.baitLeft>0),wave=c.progress.wave,warningSecond=Math.ceil(c.progress.warning),attracted=c.progress.attracted,log=c.log.at(-1);
 if(loaded&&!paused&&!punch.frozen(now)&&!baitPreview&&!($('radio') as HTMLDialogElement).open&&!document.hidden&&!waiting)tick(c,dt,wheel.value);
 if(loaded&&!paused&&!document.hidden&&!waiting)updateHint(dt);
 if(loaded){punch.sample(c,now);renderer.impact=punch.strength(now);renderer.draw(c,now/1000);}
 if(loaded)hear();
 if(loaded&&!paused&&currentTalk(c)&&!talkBox.open&&!document.querySelector('dialog[open]'))openTalk();
 // A model second boundary must update the visible warning even when the general HUD throttle has not elapsed.
 if(loaded&&c.screen==='play'&&modeFor(c.segment)==='train'&&warningSecond!==Math.ceil(c.progress.warning))updateNumbers();
 // 開車開到一半突然換成整備畫面：還在連點甩尾的手指，前 0.4 秒先不算，免得直接按到「出發」。
 if(c.screen!==screen){const el=$('controls');el.classList.remove('settling');void el.offsetWidth;el.classList.add('settling');}
 if(c.screen!==screen&&relayPending(c)&&!dispatch.open){dispatchReceipt=false;relaySelection=null;crewApplied=false;renderDispatch();dispatch.showModal();}
 if(phase!==nightPresentation(c)?.phase||c.screen!==screen||wave!==c.progress.wave||attracted!==c.progress.attracted||bait!==Number(c.progress.baitLeft>0)||log!==c.log.at(-1)){persist();render();}
 if(now-lastHud>150){$('hull').textContent=String(Math.ceil(c.hull));$('supply').textContent=String(c.supplies);updateNumbers();lastHud=now;}
 if(!paused&&!waiting&&c.screen==='play'&&now-lastSave>1000){persist();lastSave=now;}
 if(loaded&&c.screen==='play'){samples.push(performance.now()-start);if(samples.length>4000)samples.shift();}
 requestAnimationFrame(frame);
}
// Read-only telemetry: tests never mutate campaign or simulation through this object.
Object.defineProperty(window,'emberlineTelemetry',{value:()=>({frames:[...samples],mode:modeFor(c.segment),loaded,paused,baitPreview,entities:c.progress.enemies.length,actors:renderer.actors,artPaths:[...renderer.images.keys()],sceneArt:renderer.sceneArt,lamps:structuredClone(renderer.lamps),beams:structuredClone(renderer.beams),lurkers:structuredClone(renderer.lurkers),hatches:renderer.view?(['west','center','east'] as const).map(lane=>({lane,...hatch(renderer.view!,lane)})):[],light:{level:renderer.light.level,active:renderer.light.active},carriage:structuredClone(renderer.carriageArt.state),sound:sound.report(),road:{hint:hint?.key??null,signs:structuredClone(renderer.signs),stops:c.progress.stops.map(s=>({...s,x:stopX(s),y:stopY(s,c.progress.time)})),wave:waveIn(c),tide:nextTide(c),hazards:structuredClone(renderer.hazards),truckX:c.progress.x},seats:{...c.seats},nightPresentation:nightPresentation(c),nightWatcher:watchIdentity(c),cssScale:renderer.cssScale,lureStates:c.progress.enemies.map(e=>({id:e.id,group:e.group,lane:e.lane,state:lureState(c,e),x:e.x,y:e.y})),liveProgress:structuredClone(c.progress)}),writable:false});
if(!restored.found)c.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
render();
// 恢復已存在的事件。不要呼叫上次的選項，玩家親自決定深入或回車。
if(reopenStation&&stationBookmark(c)&&!document.querySelector('dialog[open]'))explore(c,act,persist);
$('begin')?.setAttribute('disabled','');$('save-state').textContent=restored.message||'正在發動車子……';renderer.ready.then(()=>{loaded=true;$('begin')?.removeAttribute('disabled');$('save-state').textContent=restored.message||(native?'車子熱好了，沒有網路也能開。':'車子熱好了。');$('save-state').dataset.quiet=String(!restored.message);}).catch(e=>{loaded=false;console.warn(e);$('save-state').textContent='有幾張圖沒載到。';const overlay=$('overlay');overlay.hidden=false;overlay.replaceChildren();const title=document.createElement('h2');title.textContent='車子還沒發動';const detail=document.createElement('p');detail.textContent='有幾張圖沒載到。看一下網路有沒有通，再發動一次。進度都還在。';const reload=document.createElement('button');reload.textContent='再發動一次';reload.className='primary';reload.onclick=()=>location.reload();overlay.append(title,detail,reload);});requestAnimationFrame(frame);
if(!native&&'serviceWorker' in navigator&&import.meta.env.PROD)navigator.serviceWorker.register('/sw.js').catch(()=>{$('save-state').textContent='現在還不能離線玩，連著網路再開一次就可以。';});
