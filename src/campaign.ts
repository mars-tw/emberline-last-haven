import {BITE,SWIPE} from './animation';
import { createRun } from '../vendor/train/src/game/model';
import { RunService } from '../vendor/train/src/game/services';
import { commitHandover, handoverEvidence } from '../vendor/train/src/game/handover';
import { nightThreatIdFor } from '../vendor/train/src/game/night-feel';
import type { RunState } from '../vendor/train/src/game/types';
import { layoutFor, layoutObjective } from './origins/baitLayout';
import { resolveLatchBiteDamage, resolveMultiFlingParts, driftReady, updateShakeTracker } from './origins/convoy.js';
import {grab,liveThrow,passed,planAmbush,stepAmbush,wheelGrip,type Ambush} from './ambush';
import latch from './origins/latch-config.js';
import {freshCrew,depart,settle,assign,raidsFor,baitMatches,BAIT_HINTS,driftSeconds,watchBonus,watchNumbers,repairAmounts,CREW_NAMES,LANE_NAMES,type Crew,type Role,type Lane} from './journey';
import {board,castFor,closeStops,eat,emptySeats,help,mealText,miss,partings,seatWorks,sayOf,settleRoster,stopsFor,tickStops,trust,works,type Entry,type Stop} from './roster';
import {baitSeconds,crackUnder,crisisReward,onCoast,onFlood,onIce,steerX,tickFlood,tickRoad,type Crack,type Crate} from './crisis';
import {nameOf,shout,type SeatId} from './people';
import {queueTalks} from './talks';
import {finale,type EndingKind} from './endings';
import {detourResult,driftDelay,raidLead,settleDetour,signDetour,warningTime,type Detour} from './detours';

import {leaveStation,type Expedition} from './expedition';
export const VERSION='0.23.0';
/** 商店上看到的版本，只在設定頁顯示。0.23.0 對應 2.3.0。 */
export const STORE_VERSION='2.3.0';
export const watchIdentity=(c:Campaign)=>({person:c.crew.plan.watch,name:CREW_NAMES[c.crew.plan.watch],portrait:['content-r9/laoxi-portrait.webp','content-r9/xi-portrait.webp','content-r9/an-portrait.webp'][c.crew.plan.watch]});
export const CHAPTERS=[
 {name:'灰燼出城',place:'南岸公路 → 雪線中繼站 → 灰霧鐵道',story:'老席收到北方燈塔的求救訊號。熹把最後一批補給搬上拖車，A-07 一直指著地圖上還亮著的那盞燈。先去載公路上的人。',end:'中繼站有人來接了。A-07 第一次講自己的名字：「安。」北方的訊號還在。'},
 {name:'白霜斷橋',place:'斷橋繞道 → 冷庫據點 → 白霜支線',story:'橋斷了，守燈人的車隊卡在東邊。先帶他們繞過廢車，再躲進冷庫，把東西送上列車。',end:'安把窗上的霜擦掉，看得到海岸線了。「那邊。」她說。熹把新來的人也寫進行車簿。'},
 {name:'燈塔之前',place:'海岸撤離線 → 最後補給站 → 燈塔終站',story:'燈塔的油只剩一晚。老席要去載最後一批人，補給站也要撐到列車開動。這次後面沒有中繼站了。',end:'列車到燈塔了。安接上廣播，熹打開車門，老席把引擎關掉：「到了啦，下車。」'}
];
export type Mode='convoy'|'defense'|'train';
export type Enemy={id:number;x:number;y:number;hp:number;state:'walk'|'attack'|'hurt'|'death'|'flung';age:number;slot:number;fallSlot?:number;type:'runner'|'shambler';hit:boolean;attracted:boolean;group?:string;lane?:Lane;exit?:Lane;escapedAt?:number;ambush?:Ambush;lockedX?:number;startedAt?:number};
export interface Segment {
 time:number; x:number; cooldown:number; spawn:number; shot:number; enemies:Enemy[]; shots:{x:number;y:number}[];
 serial:number;flung:number; kills:number; rescued:number; bait:string; baitLeft:number; attracted:number; started:boolean;
 night:RunState|null; wave:number; warning:number; countered:number; impacts:number; shake:{left:number;right:number;cooldownLeft:number};
 nightFeedback?:NightFeedback;
 exitFeedback?:{group:string;id:number;at:number};
 defenseBatch:number;baitCooldown:number;divertedGroups:string[];diversion:Record<string,{total:number;escaped:number}>;
 /** R21：路邊的人、險況與專長用掉的次數。 */
 stops:Stop[];picked?:{id:string;at:number};lastMiss?:{id:string;at:number};
 vx:number;stuck:number;cracks:Crack[];crisisNext:number;waveAt:number;crates:Crate[];haul:number;
 /** 最後一夜：大傢伙被擋下以後，等人叫燈塔照過來。0 還在等，大於 0 是燈光照下來幾秒了。 */
 dawn?:number;
 weld:number;aim:number|null;aimCool:number;hold:number;used:Record<string,number>;
}
export interface Campaign {
 schema:1;version:string; screen:'intro'|'play'|'report'|'ending'|'stranded'; segment:number; supplies:number;people:number;hull:number;level:number;
 progress:Segment; log:string[]; receipts:string[]; archives:Record<string,unknown>; sound:boolean; reduced:boolean;
 lastReport:string; reward:number;meal?:{eaten:number;short:boolean};
 radio:Record<string,import('./radio').RadioLog>;
 /** 自選獎勵廣告的每日次數。和補給寫在同一份旅程，不會只存到其中一個。 */
 adSupply:AdSupply;
 /** 補給箱防撞墊只跟這一段走，重試沿用，過關就拆。 */
 adArmor?:number;
 detours?:Record<string,Detour>;
 expedition?:Expedition;
 roster:Record<string,Entry>;seats:Record<SeatId,string|null>;cast:string[][];round:number;book:Record<string,number>;cooked:number;hints:string[];
 talks:Record<string,string>;talkQueue:string[];flags:Record<string,boolean>;ending?:EndingKind;endings:string[];
 repairUse?:{source:string;beforeHull:number;damagedHull:number;afterHull:number;beforeCredit:number;used:number;afterCredit:number};
 nightRepair?:{before:number;base:number;extra:number;after:number;rescued:boolean};
 crew:Crew;relay:Record<string,'rescue'|'repair'|'passed'>;repairCredit:number;defenseRetries:number[];relayResults:Record<string,{before:number;repaired:number;stored:number}>;
}
export const modeFor=(segment:number):Mode=>(['convoy','defense','train'] as const)[segment%3];
export const chapterFor=(c:Campaign)=>CHAPTERS[Math.floor(c.segment/3)];
export const rescueTeams=(c:Campaign)=>Object.values(c.relay).filter(v=>v==='rescue').length;
export const guardPower=(c:Campaign)=>1+Math.floor(c.people/3)+c.level+rescueTeams(c);
export const RESCUE_SUPPLY_GAIN=4;
export function defenseReward(c:Campaign){const base=5,bonus=Math.min(4,c.progress.attracted);return {base,bonus,total:base+bonus};}
export type NightFeedback={age:number;wave:number;threat:'window'|'roof';beforeHull:number;afterHull:number;beforePadding?:number;beforeShield:number;afterShield:number;outcome:'blocked'|'damaged'|'countered';choice?:'window'|'roof'|'brace'|'whistle';cost?:number;beforeSupplies?:number;afterSupplies?:number};
export function nightPresentation(c:Campaign){const f=c.progress.nightFeedback;if(c.screen!=='play'||!f||f.age>=1.5)return null;return {...f,phase:f.choice&&f.age<.45?'selected':f.age<(f.choice?.73:.28)?'impact':f.outcome};}
/** Pose follows the actual transaction, including the shield just consumed at contact. */
export function watchPose(c:Campaign){const e=nightPresentation(c);return e&&e.phase!=='selected'?(e.outcome==='blocked'&&e.beforeShield===1&&e.afterShield===0?'block':e.outcome==='damaged'?'hurt':'listen'):'listen';}
/** Selected frames show the transaction's before-state; all other frames show live state. */
export function visibleResources(c:Campaign){const e=nightPresentation(c),before=e?.phase==='selected';return {level:c.level,people:c.people,hull:before?e.beforeHull:c.hull,supplies:before?e.beforeSupplies??c.supplies:c.supplies,shield:before?e.beforeShield:c.crew.shield};}
export function shieldSource(c:Campaign){const person=c.crew.plan.watch,n=watchNumbers(c.crew,c.level,person);return n.shield?c.crew.shield?'上一段有休息，今晚扛得動護板':'護板用過了，今晚只剩車子自己擋':'上一段沒休息，今晚扛不動護板';}

export const service=new RunService();
export function freshSegment():Segment { return {time:0,x:180,cooldown:0,spawn:0,shot:0,enemies:[],shots:[],serial:0,flung:0,kills:0,rescued:0,bait:'center',baitLeft:0,attracted:0,started:false,night:null,wave:0,warning:0,countered:0,impacts:0,shake:{left:0,right:0,cooldownLeft:0},defenseBatch:0,baitCooldown:0,divertedGroups:[],diversion:{},stops:[],vx:0,stuck:0,cracks:[],crisisNext:0,waveAt:-100,crates:[],haul:0,weld:0,aim:null,aimCool:0,hold:0,used:{}}; }
export function newCampaign():Campaign {return {schema:1,version:VERSION,screen:'intro',segment:0,supplies:8,people:3,hull:100,level:0,progress:freshSegment(),log:['南岸電台：北方燈塔還在發訊號。'],receipts:[],archives:{},sound:true,reduced:false,lastReport:'',reward:0,radio:{},crew:freshCrew(),relay:{},repairCredit:0,defenseRetries:[0,0,0],relayResults:{},adSupply:{day:0,count:0},roster:{},seats:emptySeats(),cast:castFor(1,{}),round:1,book:{},cooked:-1,hints:[],talks:{},talkQueue:[],flags:{},endings:[]};}
/** 進入一段：排好路邊的人、岸邊的箱子或車廂裡的對話。 */
function enter(c:Campaign){const m=modeFor(c.segment);c.progress.stops=stopsFor(c);if(onFlood(c))c.progress.crates=['dry','dry','dry'];if(m==='train')queueTalks(c);}
export const relayNames=(c:Campaign,ch=Math.floor(c.segment/3))=>(c.cast[ch]??[]).slice(5,7).filter(id=>id&&(!c.roster[id]||c.roster[id].at===ch*3+1)).map(nameOf);
/** hold：報務喊停後，還沒進場的各批都往後延。 */
export const campaignRaids=(c:Campaign)=>raidsFor(c.segment,c.defenseRetries[Math.floor(c.segment/3)]).map((r,i)=>{
 const wait=c.progress.used.hold&&i>=c.progress.used.hold?c.progress.hold:0;
 return {...r,at:r.at+wait-raidLead(c,i)};
});
export function begin(c:Campaign) { if(c.screen!=='intro')return false;depart(c.crew,c.segment);c.screen='play';enter(c);return true; }
export const relayPending=(c:Campaign)=>c.screen==='report'&&modeFor(c.segment)==='defense'&&!c.relay[String(Math.floor(c.segment/3))];
export function chooseRelay(c:Campaign,choice:'rescue'|'repair') {
 if(!relayPending(c)||!['rescue','repair'].includes(choice))return false;
 c.relay[String(Math.floor(c.segment/3))]=choice;
 const key=String(Math.floor(c.segment/3)),before=c.hull,pair=(c.cast[Number(key)]??[]).slice(5,7).filter(id=>id&&!c.roster[id]);
 if(choice==='rescue'){c.supplies+=RESCUE_SUPPLY_GAIN;for(const id of pair){board(c,id,'跟著救援包上車。');if(id==='yining'&&c.flags.answered)trust(c,id,2);}c.relayResults[key]={before,repaired:0,stored:0};note(c,pair.length?`${pair.map(id=>`${nameOf(id)}：「${sayOf(c,id)}」`).join('')}同行 +${pair.length}，補給 +4，守衛火力 +1。工具箱留在站裡。`:'救援包搬上車了，補給 +4，守衛火力 +1。工具箱留在站裡。');}
 else{const {repaired:repair,stored}=repairAmounts(c.hull);c.hull+=repair;c.repairCredit+=stored;c.relayResults[key]={before,repaired:repair,stored};note(c,`工具箱搬上車了。${repair?`車體 ${before}→${c.hull}％`:'車好好的，不用修'}，${c.repairCredit?`還有 ${c.repairCredit}％ 零件留著備用`:'零件剛好用完'}。救援包留在站裡。`);for(const id of pair)miss(c,id,'你們帶走工具箱，人留在站裡。');}partings(c);return true;
}
export function assignCrew(c:Campaign,role:Role,person:number){if(!['intro','report'].includes(c.screen)||c.screen==='report'&&c.segment===8||!['driver','watch','rest'].includes(role))return false;return assign(c.crew,role,person);}
// 以百分之一點累計，滿一點才抵掉。小傷不進位，不能靠連續受傷多拿減免。
export const AD_ARMOR=6;
export function armorDamage(c:Campaign,damage:number,remainder=c.progress.used.padding??0){
 const total=c.adArmor===c.segment?remainder+damage*AD_ARMOR:0;
 return {damage:damage-Math.floor(total/100),padding:total%100};
}
export function impact(c:Campaign,damage:number){if(c.crew.shield>0){c.crew.shield--;note(c,`${CREW_NAMES[c.crew.plan.watch]}扛著護板，擋下這次撞擊！車體沒事，不過沒力氣再擋第二次了。`);return;}
 const hit=armorDamage(c,damage);
 if(c.adArmor===c.segment)c.progress.used.padding=hit.padding;
 const beforeHull=c.hull,beforeCredit=c.repairCredit;c.hull=Math.max(0,c.hull-hit.damage);if(c.repairCredit>0){const damagedHull=c.hull,repair=Math.min(c.repairCredit,100-c.hull);c.hull+=repair;c.repairCredit-=repair;const source=Object.keys(c.relayResults).filter(k=>c.relayResults[k].stored>0).map(k=>CHAPTERS[Number(k)].name+'工具箱').join('、');c.repairUse={source,beforeHull,damagedHull,afterHull:c.hull,beforeCredit,used:repair,afterCredit:c.repairCredit};note(c,`車體被撞到剩 ${damagedHull}％，拿備用零件補了 ${repair}％，回到 ${c.hull}％。零件還有 ${c.repairCredit}％。`);}help(c);}
export function note(c:Campaign,text:string) {c.log.push(text);c.log=c.log.slice(-16);}
export function inspect(c:Campaign,which:'passenger-breathing'|'window-silhouette') {if(modeFor(c.segment)!=='train'||c.screen!=='play'||c.progress.started)return false;service.inspectObject(ensureNight(c),which);return true;}
export function ensureNight(c:Campaign):RunState {
 if(!c.progress.night) {const run=createRun(`emberline-${c.segment}`); run.day=Math.floor(c.segment/3)+1;run.selectedRouteNodeId='RN01';c.progress.night=run;}
 return c.progress.night;
}
/** 判讀內容照原作的結果，只換成口語。「玻璃」和「頭頂」是分辨窗側、車頂的線索，兩邊不能混用。 */
export function evidence(c:Campaign) {const raw=handoverEvidence(ensureNight(c));return raw.startsWith('先')?'先看看安，再看看窗戶。兩邊都看過，才猜得出東西會從哪裡來。':raw.includes('玻璃')?'車內：安呼吸很平穩。窗外：有東西貼著玻璃在敲，敲兩下、停一下。':'車內：安呼吸很平穩。窗外：影子貼在上緣，頭頂一直有東西在拖。';}
/** 第一波最多給幾秒。原作有時會給到九十幾秒，等太久，緊張感全沒了。 */
export const FIRST_WARNING=26;
export function seal(c:Campaign,choice:string) {
 const p=c.progress;if(c.screen!=='play'||modeFor(c.segment)!=='train'||p.started||!commitHandover(ensureNight(c),choice))return false;
 const run=ensureNight(c);service.beginNight(run);p.started=true;p.wave=1;p.warning=warningTime(c,Math.max(6,Math.min(FIRST_WARNING,run.activeContact?.secondsLeft??18)-watchNumbers(c.crew,c.level).fatigue*watchNumbers(c.crew,c.level).rate)+watchBonus(c.crew));
 if(p.used.bell===1)p.warning+=5;
 const right=choice===actualThreat(c),where=actualThreat(c)==='window'?'窗戶':'車頂';note(c,`${right?`猜對了，就是${where}！多 6 秒準備`:`猜錯邊了，聲音是從${where}來的，少 3 秒準備`}。還有 ${Math.ceil(p.warning)} 秒。`);return true;
}
/** 抵達燈塔前最後一夜：三波以後，跟了一路的大傢伙自己來。先撞窗，再上車頂。 */
export const lastNight=(c:Campaign)=>c.segment===8;
export const waveCount=(c:Campaign)=>lastNight(c)?5:3;
export const beastWave=(c:Campaign)=>lastNight(c)&&c.progress.wave>3&&c.progress.dawn===undefined;
/** 大傢伙來得比較快；叫燈塔最多等這麼久；光照下來演幾秒。 */
export const BEAST_SECONDS=11,LIGHT_WAIT=9,LIGHT_SECONDS=4.2,BEAST_EXTRA=3;
const threatAt=(c:Campaign,wave:number)=>lastNight(c)&&wave>3?wave===4?'window' as const:'roof' as const:nightThreatIdFor(ensureNight(c),wave,null)==='T002'?'window' as const:'roof' as const;
/** 拉汽笛叫燈塔照過來。不花補給。 */
export function callLight(c:Campaign){const p=c.progress;if(c.screen!=='play'||p.dawn!==0||nightPresentation(c))return false;p.dawn=.001;note(c,'老席把汽笛拉到底。北方那盞燈轉過來，整節車廂都亮了。');return true;}
export function actualThreat(c:Campaign) {const p=c.progress;return threatAt(c,p.wave||1);}
/** 神射守百葉，攔網守車頂。各省第一次反制的補給。 */
export const counterCost=(c:Campaign,choice:'window'|'roof'|'brace'|'whistle')=>{
 if(choice==='brace'||choice==='roof'&&c.progress.used.net===1)return 0;
 if(choice==='window'&&works(c,'gun')&&!c.progress.used.shot)return 0;
 return choice==='whistle'?3:2;
};
/** 修車在車尾：第一次護住車廂不傷車體。 */
export const braceFree=(c:Campaign)=>!!works(c,'mech')&&!c.progress.used.brace;
export const canWhistle=(c:Campaign)=>!!works(c,'radio')&&!c.progress.used.whistle&&c.supplies>=3;
/** 孩子靠爐時，聽得出下一波從哪側來。 */
export function nextThreat(c:Campaign){const p=c.progress;return works(c,'kid')&&p.started&&p.wave<waveCount(c)&&p.dawn===undefined?threatAt(c,p.wave+1):null;}
export function counter(c:Campaign,choice:'window'|'roof'|'brace'|'whistle') {
 const p=c.progress;if(c.screen!=='play'||modeFor(c.segment)!=='train'||!p.started||p.dawn!==undefined||(p.warning<=0&&choice!=='brace'))return false;
 if(choice==='whistle'&&!canWhistle(c)){note(c,'現在還不能鳴笛。');return false;}
 const cost=counterCost(c,choice);
 if(c.supplies<cost) {note(c,'補給不夠。按「硬扛」吧，那個不用錢。');return false;}
 const threat=actualThreat(c),beforeHull=c.hull,beforePadding=p.used.padding??0,beforeShield=c.crew.shield,beforeSupplies=c.supplies,wave=p.wave;
 c.supplies-=cost;const saved=choice==='brace'&&braceFree(c);if(saved)p.used.brace=1;if(choice==='window'&&cost===0)p.used.shot=1;if(choice==='whistle')p.used.whistle=1;
 if(choice==='roof'&&p.used.net===1)p.used.net=2;
 if(choice==='whistle'){p.countered++;note(c,`${nameOf(works(c,'radio')??'')}拉響汽笛，叭──外面的東西嚇到退開了。`);}
 else if(saved)note(c,`${nameOf(works(c,'mech')??'')}早就把車廂補強過了，這一下沒傷到車體。`);
 else if(choice===threat) {p.countered++;note(c,choice==='window'?'百葉一關，敲窗的進不來了。':'扣具一切，車頂那個拖來拖去的聲音沒了。');}
 else {const damage=(choice==='brace'?Math.max(3,7-c.level):12)+(beastWave(c)?BEAST_EXTRA:0);p.impacts++;note(c,choice==='brace'?'大家一起頂住車廂。':'擋錯邊了，要撞上來了！');impact(c,damage);}
 p.nightFeedback={age:0,wave,threat,choice,cost,beforeSupplies,afterSupplies:c.supplies,beforeHull,afterHull:c.hull,beforePadding,beforeShield,afterShield:c.crew.shield,outcome:beforeShield>c.crew.shield?'blocked':choice===threat||choice==='whistle'||saved?'countered':'damaged'};
 if(c.hull<=0){c.screen='stranded';note(c,'車子跑不動了，先撤回安全點修一修。');return true;}if(p.wave===waveCount(c)){if(!lastNight(c))finish(c);else{p.dawn=0;p.warning=LIGHT_WAIT;note(c,'牠還掛在車頂上。安指著窗外：「燈塔！叫它照過來！」');}}else {const outcome=c.log.at(-1);p.wave++;p.warning=warningTime(c,beastWave(c)?BEAST_SECONDS:watchNumbers(c.crew,c.level).seconds);note(c,`${outcome} 第 ${p.wave} 波來了，${beastWave(c)?p.wave===4?'跟了一路的那隻大的靠過來了。':'那隻大的爬上車頂了。':'先聽聲音在哪邊。'}`);}return true;
}
/** 看路在瞭望：放下的誘餌可以免費改放到另一側一次。 */
export const canShift=(c:Campaign,id:string)=>c.screen==='play'&&modeFor(c.segment)==='defense'&&c.progress.baitLeft>0&&c.progress.bait!==id&&['west','center','east'].includes(id)&&!c.progress.used.shift&&!!works(c,'scout');
/** 修車在車尾：停火三秒補焊，一段兩次。 */
export const WELD_SECONDS=3,WELD_HULL=8,WELD_LIMIT=2,HOLD_SECONDS=8;
export const canWeld=(c:Campaign)=>c.screen==='play'&&(modeFor(c.segment)==='convoy'||modeFor(c.segment)==='defense'&&c.progress.started)&&!!works(c,'mech')&&(c.progress.used.weld??0)<WELD_LIMIT&&c.progress.weld===0&&c.progress.haul===0&&c.hull<100;
export function weld(c:Campaign){if(!canWeld(c))return false;c.progress.weld=WELD_SECONDS;c.progress.used.weld=(c.progress.used.weld??0)+1;note(c,`${shout(works(c,'mech'))}趴到車外補焊，這幾秒沒有人開火。`);return true;}
/** 報務喊停：還沒進場的敵群晚八秒到。 */
export const canHold=(c:Campaign)=>c.screen==='play'&&modeFor(c.segment)==='defense'&&c.progress.started&&!!works(c,'radio')&&!c.progress.used.hold&&c.progress.defenseBatch>0&&c.progress.defenseBatch<3;
export function hold(c:Campaign){if(!canHold(c))return false;const p=c.progress;p.used.hold=p.defenseBatch;p.hold=HOLD_SECONDS;note(c,`${shout(works(c,'radio'))}下一批被廣播騙走，晚 ${HOLD_SECONDS} 秒到。`);return true;}
/** 神射在車側：指定先打誰，攀在車上的也可以。 */
export function aimAt(c:Campaign,id:number){const e=c.progress.enemies.find(e=>e.id===id&&!e.exit&&e.state!=='death'&&e.state!=='flung');if(c.screen!=='play'||modeFor(c.segment)==='train'||!works(c,'gun')||!e)return false;c.progress.aim=id;note(c,shout(works(c,'gun')));return true;}
export function layBait(c:Campaign,id:string) {
 const p=c.progress;if(canShift(c,id)){const from=LANE_NAMES[p.bait as Lane];p.bait=id;p.used.shift=1;note(c,`${nameOf(works(c,'scout')??'')}看出牠們要換邊：誘餌從${from}改放到${LANE_NAMES[id as Lane]}，不花補給。`);return true;}
 if(c.screen!=='play'||modeFor(c.segment)!=='defense'||c.supplies<1||p.baitCooldown>0||p.baitLeft>0)return false;
 if(!['west','center','east'].includes(id))return false;
 c.supplies--;p.bait=id;p.baitLeft=baitSeconds(c);p.baitCooldown=p.baitLeft;p.started=true;note(c,`誘餌放到${LANE_NAMES[id as Lane]}了，花 1 補給。${BAIT_HINTS[id as Lane]}`);return true;
}
export function drift(c:Campaign) {
 const p=c.progress;if(c.screen!=='play'||modeFor(c.segment)!=='convoy'||!driftReady(p.time,p.cooldown))return false;
 const latched=p.enemies.filter(e=>e.slot>=0&&e.state!=='death'&&e.state!=='flung');
 if(!latched.length) {note(c,'等牠爬上來再甩。');return false;}
 p.cooldown=p.time+driftSeconds(c.crew)+driftDelay(c)-(seatWorks(c,'tail')?.5:0);p.flung+=latched.length;crackUnder(c);
 for(const e of latched) {e.state='flung';e.age=0;e.fallSlot=e.slot;e.slot=-1;for(const other of p.enemies) if(other!==e&&other.slot<0&&other.state==='walk'&&Math.hypot(other.x-e.x,other.y-e.y)<85) {other.hp=0;other.state='death';other.age=0;p.kills++;}}
 c.supplies+=resolveMultiFlingParts(latched.length,latch);note(c,`甩落 ${latched.length} 隻！${latched.length>1?'一次甩掉好幾隻，順便撿回補給。':''}`);return true;
}
export function upgrade(c:Campaign) {if(c.screen!=='report'||c.level>=3||c.supplies<4)return false;const before=visibleResources(c);c.supplies-=4;c.level++;c.hull=Math.min(100,c.hull+15);note(c,`整備升到 ${c.level} 級，花 4 補給。${c.hull>before.hull?`車體 ${before.hull}→${c.hull}％，`:''}守衛火力 +1，守夜的人早 2 秒發現。`);return true;}
/** 守點靠誘餌過關。補給用光又重來，會變成怎麼打都一樣輸，所以重來時至少湊到 3 份。 */
export const RETRY_BAIT=3;
/** 按下搶修之前就講清楚補給會變多少。 */
export const retryLabel=(c:Campaign)=>{const left=Math.max(0,c.supplies-2),after=modeFor(c.segment)==='defense'?Math.max(RETRY_BAIT,left):left;return `搶修車隊，再試一次${after===c.supplies?'':`・補給 ${c.supplies}→${after}`}`;};
export function retry(c:Campaign) {if(c.screen!=='stranded')return false;if(modeFor(c.segment)==='defense')c.defenseRetries[Math.floor(c.segment/3)]++;c.hull=60;c.supplies=Math.max(0,c.supplies-2);const short=modeFor(c.segment)==='defense'&&c.supplies<RETRY_BAIT;if(short)c.supplies=RETRY_BAIT;const {retry=0,net,bell}=c.progress.used,again=retry+1;
 c.progress=freshSegment();c.progress.used.retry=again;
 // 原來搭哪一節就回到哪一節。護網用過不能再領。
 if(modeFor(c.segment)==='train'){
  if(net)c.progress.used.net=net;
  if(bell)c.progress.used.bell=bell;
 }
 c.screen='play';enter(c);note(c,`先退回上一個安全點。修車最多花 2 補給，累的人還是一樣累。${onIce(c)&&again>1?'冰面踩熟了：甩尾不會再震裂腳下的冰，裂冰也傷得更輕。':onIce(c)||onCoast(c)?'這段路走過一次了，冰和浪的損傷會輕一點。':'後兩批敵人的時間和數量可能會變。'}${short?`熹把壓箱底的翻出來，補給湊到 ${RETRY_BAIT} 份，拿去放誘餌。`:''}`);return true;}
/** 一次決定、一起收費。保留原本兩份搶修費和守點的保底。 */
export function refitRetry(c:Campaign){
 if(c.screen!=='stranded'||c.supplies<6||c.level>=3)return false;
 c.supplies-=4;c.level++;
 retry(c);c.hull+=15;
 note(c,`搶修和升級花了 6 補給。車體恢復到 75％，整備升到 ${c.level} 級。`);
 return true;
}
export function advance(c:Campaign,route:'direct'|'detour'='direct') {
 if(c.screen!=='report'||relayPending(c))return false;
 if(route==='detour'&&!signDetour(c))return false;
 if(c.segment===8){finale(c);return true;}
 leaveStation(c);
 c.segment++;c.progress=freshSegment();depart(c.crew,c.segment);c.screen='play';enter(c);return true;
}
/** 看完一支獎勵廣告換一箱補給：3 份，比一次整備升級（4 份）少，一天最多 3 箱。 */
export const AD_SUPPLY=3,AD_DAILY=3;
export type AdSupply={day:number;count:number};
export const localDay=(now=new Date())=>now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate();
/** 時鐘往回撥時沿用已記錄的那一天，不會多出次數。 */
const adToday=(q:AdSupply,day:number):AdSupply=>q.day>=day?q:{day,count:0};
export const adSupplyLeft=(c:Campaign,day=localDay())=>Math.max(0,AD_DAILY-adToday(c.adSupply,day).count);
/** 只在段落之間的整備畫面和等待搶修時提供，行進中與最後一站不出現。 */
export const adSupplyOpen=(c:Campaign)=>c.screen==='stranded'||c.screen==='report'&&c.segment<8;
export function grantAdSupply(c:Campaign,day=localDay()){
 const left=adSupplyLeft(c,day);if(!left||!adSupplyOpen(c))return false;
 const before=c.supplies,q=adToday(c.adSupply,day);c.supplies+=AD_SUPPLY;c.adSupply={day:q.day,count:q.count+1};
 c.adArmor=c.segment+(c.screen==='report'?1:0);
 note(c,`補給 ${before}→${c.supplies}。第 ${c.adArmor+1} 段車體減傷 ${AD_ARMOR}％，不累加。今天還能搬 ${left-1} 箱。`);return true;
}
/** 還原匯出的旅程時，次數取兩份裡用得比較多的，換檔不能多領。 */
export function keepAdSupply(current:Campaign,restored:Campaign,day=localDay()){
 const a=adToday(current.adSupply,day),b=adToday(restored.adSupply,day);
 restored.adSupply={day:Math.max(a.day,b.day),count:Math.max(a.count,b.count)};return restored;
}
export function finish(c:Campaign) {
 if(c.screen!=='play')return false;const receipt=`segment:${c.segment}`;if(c.receipts.includes(receipt))return false;
 const p=c.progress,mode=modeFor(c.segment);let reward=0;
 if(mode==='convoy') {closeStops(c);const names=Object.keys(c.roster).filter(id=>c.roster[id].status==='aboard'&&c.roster[id].at===c.segment).map(nameOf),repair=Math.min(100-c.hull,6+p.rescued*3);c.hull+=repair;reward=3+p.kills%3;c.lastReport=`${names.length?`接到${names.join('、')}。`:'這一段沒有接到人。'}大家七手八腳一起搶修，車體 +${repair}％。守衛火力現在是 ${guardPower(c)}。`;}
 if(mode==='defense') {const caller=c.cast[Math.floor(c.segment/3)]?.[4];if(caller&&!c.radio[String(Math.floor(c.segment/3))]?.done)miss(c,caller,'岔道電台的燈號沒有人回。');const repair=Math.min(100-c.hull,6+Math.floor(c.people/2));c.hull+=repair;reward=defenseReward(c).total+crisisReward(c);c.lastReport=`${p.attracted?`${p.attracted} 隻被誘餌引開。`:'誘餌沒引開半隻，全靠硬守。'}大家一起搶修，車體 +${repair}％。補給留一點，晚上擋撞擊用得到。`;}
 if(mode==='train') {reward=2+p.countered;const rescued=c.relay[String(Math.floor(c.segment/3))]==='rescue',before=c.hull,base=Math.min(100-c.hull,5+c.people-(rescued?2:0));c.hull+=base;const extra=rescued?Math.min(2,100-c.hull):0;c.hull+=extra;c.nightRepair={before,base,extra,after:c.hull,rescued};c.lastReport=`${lastNight(c)?'五':'三'}波擋下 ${p.countered} 波，${p.impacts?`被撞 ${p.impacts} 次`:'一次都沒被撞到'}。${chapterFor(c).end}`;}
 reward+=settleDetour(c);
 const outcome=detourResult(c);
 if(outcome)c.lastReport+=outcome;
 delete c.adArmor;delete p.used.padding;
 c.supplies+=reward;c.reward=reward;c.receipts.push(receipt);settle(c.crew,c.segment);settleRoster(c);if(c.segment<8)eat(c);else delete c.meal;c.screen='report';note(c,`這一段走完了，補給 +${reward}。${mealText(c)}誰累了，行車簿都有記。`);return true;
}
function spawn(c:Campaign,side:boolean,lane?:Lane,index=0) {
 const p=c.progress,chapter=Math.floor(c.segment/3),id=++p.serial,rear=side&&id%3!==0;
 const e:Enemy={id,x:lane?({west:75,center:180,east:285}[lane]+(index%3-1)*24):rear?(id%2?50:310):50+(id*71)%260,
  y:lane?30-Math.floor(index/3)*24:rear?390:30,hp:3+chapter,state:'walk',age:0,slot:-1,
  type:id%2?'runner':'shambler',hit:false,attracted:false,group:lane?`${p.defenseBatch}:${lane}`:undefined,lane};
 if(side)planAmbush(p,e,chapter);
 p.enemies.push(e);
}
export function tick(c:Campaign,dt:number,steer=0) {
 if(c.screen!=='play')return;const p=c.progress,mode=modeFor(c.segment);dt=Math.max(0,Math.min(.05,dt));
 if(mode==='train') {if(!p.started)return;p.time+=dt;if(p.nightFeedback&&p.nightFeedback.age<1.5){p.nightFeedback.age+=dt;return;}if(p.dawn!==undefined&&p.dawn>0){p.dawn+=dt;if(p.dawn>=LIGHT_SECONDS)finish(c);return;}p.warning=Math.max(0,p.warning-dt);if(p.warning===0){if(p.dawn===0){impact(c,5);if(c.hull<=0)c.hull=1;callLight(c);}else counter(c,'brace');}return;}
 if(mode==='defense'&&!p.started)return;
 p.time+=dt;
 p.weld>0&&(p.weld=Math.max(0,p.weld-dt))===0&&(c.hull=Math.min(100,c.hull+WELD_HULL),note(c,`補焊完成，車體 +${WELD_HULL}％。`));tickFlood(c,dt);
 if(mode==='convoy') {
  const old=p.x;p.x=steerX(c,dt,steer*wheelGrip(p));tickStops(c);tickRoad(c);if(c.screen!=='play')return;
  const shake=updateShakeTracker(p.shake,p.x-old,dt,latch);p.shake=shake.tracker;
  if(shake.triggered&&p.enemies.some(e=>e.slot>=0))drift(c);
 }
 if(mode==='defense'){const raids=campaignRaids(c);while(p.defenseBatch<raids.length&&p.time>=raids[p.defenseBatch].at){const raid=raids[p.defenseBatch++];for(const group of raid.lanes){p.diversion[`${p.defenseBatch}:${group.lane}`]={total:group.count,escaped:0};for(let i=0;i<group.count;i++)spawn(c,false,group.lane,i);}note(c,`第 ${p.defenseBatch} 批來了，顧好卡車。`);}}
 else{p.spawn-=dt;if(p.spawn<=0){spawn(c,true);p.spawn=3.5;}}
 p.baitLeft=Math.max(0,p.baitLeft-dt);
 p.baitCooldown=Math.max(0,p.baitCooldown-dt);
 // Same three world-space bait points as Storm, mapped into the unified stage.
 const targetX=180+layoutFor(p.bait).x*21;
 for(const e of p.enemies) {
  e.age+=dt;
  if(e.state==='death'&&!liveThrow(p,e))continue;
  // Once committed at the bait point, follow the edge even after the lure expires.
  // The entire sprite must cross the world boundary before awarding a diversion.
  if(mode==='defense'&&e.exit){
   if(e.escapedAt!==undefined)continue;
   e.state='walk';e.x+=(e.exit==='west'?-1:1)*22*dt;
   if(e.x<-48||e.x>408){e.escapedAt=p.time;if(!e.attracted){e.attracted=true;p.attracted++;const group=e.group??`legacy:${e.lane??e.exit}`,record=p.diversion[group]??={total:p.enemies.filter(q=>q.group===e.group).length,escaped:0};record.escaped=Math.min(record.total,record.escaped+1);if(record.escaped===record.total)p.exitFeedback={group,id:e.id,at:p.time};if(record.escaped===record.total&&!p.divertedGroups.includes(group))p.divertedGroups.push(group);}}
   continue;
  }
  if(e.state==='flung') {e.y+=380*dt;continue;}
  if(mode==='convoy'&&e.ambush&&e.slot<0){
   const damage=stepAmbush(p,e,dt);
   if(damage)impact(c,damage);
   continue;
  }
  if(e.state==='hurt') {if(e.age>.24){e.state='walk';e.age=0;}continue;}
  if(e.slot>=0) {
   e.x=p.x+(e.slot%2?32:-32);e.y=e.slot<2?350:442;
   if(e.state!=='attack'){e.state='attack';e.age=0;e.hit=false;}
   if(!e.hit&&e.age>=BITE.impact){impact(c,resolveLatchBiteDamage(e.ambush==='tire'?1:2,c.level*2,1,latch));e.hit=true;}
   if(e.age>=BITE.duration){e.age=0;e.hit=false;}continue;
  }
  const lured=mode==='defense'&&p.baitLeft>0&&baitMatches(p.bait,e.lane??(e.x<125?'west':e.x>235?'east':'center'));
  const tx=mode==='convoy'?p.x:(lured?targetX:180),ty=mode==='convoy'?350:(lured?285:455);
  const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy);
  const speed=mode==='convoy'?64:lured&&p.bait==='west'?25:lured&&p.bait==='east'?40:30;
  if(d>12) {e.x+=dx/d*dt*speed;e.y+=dy/d*dt*speed;}
  else if(mode==='convoy') grab(p,e);
  else if(lured) {e.exit=e.lane??p.bait as Lane;e.state='walk';}
  else {if(e.state!=='attack'){e.state='attack';e.age=0;e.hit=false;}if(e.age>=SWIPE.impact&&!e.hit){e.hit=true;impact(c,3);}if(e.age>=SWIPE.duration){e.age=0;e.hit=false;}}
 }
 const busy=p.weld>0||p.haul>0,rate=seatWorks(c,'flank')?.9:1;p.aimCool=Math.max(0,p.aimCool-dt);
 const aimed=p.aim===null?undefined:p.enemies.find(e=>e.id===p.aim&&!e.exit&&e.state!=='death'&&e.state!=='flung');if(p.aim!==null&&(!aimed||!works(c,'gun')))p.aim=null;
 // 攀在車上的敵人不在一般射界內，只有神射指定時打得到。
 if(aimed&&aimed.slot>=0&&!busy&&p.aimCool===0){p.aimCool=.8;aimed.hp-=1+c.level;p.used.snipe=(p.used.snipe??0)+1;if(aimed.hp<=0){aimed.fallSlot=aimed.slot;aimed.slot=-1;aimed.state='death';aimed.age=0;p.kills++;p.aim=null;note(c,`${nameOf(works(c,'gun')!)}把攀在車上的那隻打下去了。`);}}
 p.shot=Math.max(0,p.shot-dt);if(p.shot<=0&&!busy) {
  const target=aimed&&aimed.slot<0&&(aimed.state==='walk'||aimed.state==='attack')?aimed:p.enemies.find(e=>!e.exit&&e.slot<0&&(e.state==='walk'||e.state==='attack')&&(mode==='convoy'?e.y<320:e.attracted||e.y>340));
  if(target){p.shots.push({x:target.x,y:mode==='convoy'?320:470});p.shot=(mode==='convoy'?.6:Math.max(.12,1.2/guardPower(c)))*rate;}
 }
 for(const shot of p.shots) {shot.y-=300*dt;const e=p.enemies.find(e=>!e.exit&&e.slot<0&&e.state!=='death'&&e.state!=='flung'&&Math.hypot(e.x-shot.x,e.y-shot.y)<20);if(e){e.hp-=1+c.level;e.state=e.hp<=0?'death':'hurt';e.age=0;if(e.hp<=0)p.kills++;shot.y=-100;}}
 if(c.hull<=0){c.screen='stranded';note(c,'車子跑不動了，先撤回安全點修一修。');return;}
 p.shots=p.shots.filter(s=>s.y>0);p.enemies=p.enemies.filter(e=>!(passed(e)||(e.state==='death'&&e.age>.65&&!liveThrow(p,e))||(e.state==='flung'&&e.age>1.2)||(e.escapedAt!==undefined&&p.time-e.escapedAt>.8))).slice(-60);
 if(mode==='convoy'&&p.time>=48&&p.flung>=2)finish(c);
 else if(mode==='convoy'&&p.time>=78) {note(c,'車子一路拖著，總算到中繼站了。下次等兩隻都爬上來，再一起甩掉。');finish(c);}
 if(mode==='defense'&&p.time>=40&&(layoutObjective(p.divertedGroups.length)||p.time>=60))finish(c);
}
