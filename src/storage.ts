import { newCampaign, VERSION, type Campaign } from './campaign';
import {parseRun} from '../vendor/train/src/game/save';
import {freshCrew,raidsFor} from './journey';
import {castFor,emptySeats,rosterFromCount,stopsFor,validRoster,validStops} from './roster';
import {validAmbush} from './ambush';
import {validCrisis} from './crisis';
import {validTalks} from './talks';
import {validDetours} from './detours';
import {validExpedition} from './expedition';
import {ENDINGS} from './endings';
import {PERSON} from './people';
/** 0.21.0 以前的存檔只有人數。補上名冊、座位與本段的新狀態，人數和段落進度照舊。 */
function addRoster(c:any){
 const p=c.progress,blank=newCampaign(),legacy=c.roster===undefined;for(const k of ['roster','book','talks','flags'])c[k]??={};
 c.seats??=emptySeats();c.cast??=castFor(1,{});c.round??=1;c.cooked??=-1;c.hints??=[];c.talkQueue??=[];c.endings??=[];
 for(const k of ['stops','vx','stuck','cracks','crisisNext','waveAt','crates','haul','weld','aim','aimCool','hold','used'] as const)p[k]??=blank.progress[k];
 if(c.screen==='ending')c.ending??='harbor';
 if(!legacy)return;
 // 老席、熹、安一直在車上，總人數至少三人。只有手動改過的檔案會更少，補到三人，不判成損壞。
 if(Number.isInteger(c.people)&&c.people>=0)c.people=Math.max(3,c.people);rosterFromCount(c);
 // 段落走到一半的舊檔：已經開過的路不補人，還沒到的才會出現。險況也從現在的時間接下去。
 if(c.screen==='play'&&c.segment%3===0)p.stops=stopsFor(c).filter(s=>s.at>p.time);
 if(c.screen==='play'&&c.segment===7&&!p.started)p.crates=['dry','dry','dry'];
 if(c.segment===3||c.segment===6)p.crisisNext=p.time>0?40:0;
}
/** 0.21.1 以前寫進行車簿的句子像在填表。讀舊存檔時換成現在的講法，數字照舊，一句都不丟。 */
const PLAIN:readonly [RegExp,string][]=[
 [/交接已封存，首波預警 (\d+(?:\.\d+)?) 秒（[^）]*）。/g,'猜好了，還有 $1 秒準備。'],
 [/警戒協作火力 \+1；工具箱留在站內。/g,'守衛火力 +1。工具箱留在站裡。'],[/救援包已帶走：/g,'救援包搬上車了，'],
 [/工具箱已帶走：/g,'工具箱搬上車了。'],[/車體已滿；/g,'車好好的，不用修，'],[/備修 (\d+)％，下段受損時扣用/g,'還有 $1％ 零件留著備用'],[/本箱不轉備修/g,'零件剛好用完'],[/救援包留站封存。/g,'救援包留在站裡。'],
 [/，擋擊 1→0（(?:窗側|車頂)）。/g,'，不過沒力氣再擋第二次了。'],
 [/[^。：「」]*工具箱：車體先受損 \d+→(\d+)％；備修 \d+→(\d+)％，扣用 (\d+)％；車體修至 (\d+)％。/g,'車體被撞到剩 $1％，拿備用零件補了 $3％，回到 $4％。零件還有 $2％。'],
 [/先護住車廂，守夜的人拿護板頂著。/g,'大家一起頂住車廂。'],[/波來了：先看訊號，再決定擋哪邊。/g,'波來了，先聽聲音在哪邊。'],
 [/(西側攔截|中央聚攏|東側繞行)：已花 1 補給。/g,'誘餌放好了，花 1 補給。'],[/只引西線，慢速拖住；東線會繼續前進。/g,'西側的會慢慢跟過去，別邊照樣衝過來。'],[/只接中央縱隊；兩翼不會跟來。/g,'只有中間的會跟，兩邊照樣衝過來。'],[/只引東線，快速引進射界；西線不受影響。/g,'東側的很快就被引走，別邊照樣衝過來。'],
 [/整備等級 \d+→(\d+)：補給 (\d+→\d+)（花4）；車體 (\d+→\d+)％；盾格 \d→\d（升級不補盾）。/g,'整備升到 $1 級，補給 $2，車體 $3％。'],
 [/疲勞和擋擊不會重來。/g,'累的人還是一樣累。'],[/(\d+) 隻敵人被誘餌改道。/g,'$1 隻被誘餌引開。'],[/補給留著，等一下夜車擋撞擊或整備都用得到。/g,'補給留一點，晚上擋撞擊用得到。'],
 [/正確反制 (\d)／3 波，0 次撞擊。/g,'三波擋下 $1 波，一次都沒被撞到。'],[/正確反制 (\d)／3 波，(\d+) 次撞擊。/g,'三波擋下 $1 波，被撞 $2 次。'],[/段落完成，/g,'這一段走完了，'],
 [/再比一次口令和兩邊的燈號，不花補給。/g,'再聽一次，不花補給。'],[/接應成功：/g,'接到了：'],[/這一站的電台用完了。/g,'']
];
export const plainLog=(text:string)=>PLAIN.reduce((s,[from,to])=>s.replace(from,to),text);
export const KEY='emberline.campaign.v1';
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
const finite=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function parse(raw:string|null):Campaign|null {
 try {const c=JSON.parse(raw??'null');if(!c||c.schema!==1||![VERSION,'0.22.0','0.21.2','0.21.1','0.21.0','0.20.0','0.19.0','0.18.4','0.18.3','0.18.2','0.18.1','0.18.0','0.17.0','0.16.0','0.15.0','0.14.0','0.13.2','0.13.1','0.13.0','0.12.0','0.11.4','0.11.3','0.11.2','0.11.1','0.11.0','0.10.0','0.9.0','0.8.0','0.7.0','0.6.0','0.5.0'].includes(c.version)||!['intro','play','report','ending','stranded'].includes(c.screen)||!Number.isInteger(c.segment)||!finite(c.segment,0,8)||!finite(c.supplies,0,1000000)||!finite(c.people,0,100000)||!finite(c.hull,0,100)||!Number.isInteger(c.level)||!finite(c.level,0,3))return null;
 if(c.version!==VERSION&&c.radio===undefined)c.radio={};
 if(!c.radio||Array.isArray(c.radio)||typeof c.radio!=='object'||Object.entries(c.radio).some(([k,r]:[string,any])=>!['0','1','2'].includes(k)||!r||!Array.isArray(r.heard)||r.heard.length>3||new Set(r.heard).size!==r.heard.length||r.heard.some((v:unknown)=>!['call','west','east'].includes(v as string))||![null,'west','east'].includes(r.choice)||typeof r.done!=='boolean'||!Number.isInteger(r.attempts)||!finite(r.attempts,0,100000)||r.done&&(!r.choice||r.heard.length!==3||r.attempts<1)))return null;
 if(c.version!==VERSION&&c.adSupply===undefined)c.adSupply={day:0,count:0};
 const ad=c.adSupply;if(!ad||typeof ad!=='object'||Array.isArray(ad)||!Number.isInteger(ad.day)||ad.day!==0&&!finite(ad.day,19700101,99991231)||!Number.isInteger(ad.count)||!finite(ad.count,0,99))return null;
 const p=c.progress;if(!p||!finite(p.time,0,10000)||!finite(p.x,0,360)||!Array.isArray(p.enemies)||p.enemies.length>60||!Array.isArray(p.shots)||p.shots.length>100||!Array.isArray(c.receipts)||!Array.isArray(c.log)||!c.archives||typeof c.archives!=='object'||Array.isArray(c.archives))return null;
 if(c.adArmor!==undefined&&(!ad.day||c.adArmor!==(c.screen==='report'?c.segment+1:c.segment)||c.adArmor>8||!['play','stranded','report'].includes(c.screen)))return null;
 const validPadding=(n:unknown)=>n===undefined||Number.isInteger(n)&&finite(n,0,99);
 const {bell,net}=p.used??{};
 if((bell!==undefined||net!==undefined)&&(c.segment%3!==2||(bell!==undefined?bell!==1||net!==undefined:net!==1&&net!==2)))return null;
 if(!validPadding(p.used?.padding)||!validPadding(p.nightFeedback?.beforePadding))return null;
 if(p.exitFeedback){const f=p.exitFeedback;if(typeof f.group!=='string'||!p.divertedGroups?.includes(f.group)||!Number.isInteger(f.id)||!finite(f.id,1,p.serial)||!finite(f.at,0,p.time))return null;}
 // Persisted simulation data is untrusted, including nested animation/timer values.
 for(const k of ['cooldown','spawn','shot','serial','flung','kills','rescued','baitLeft','attracted','wave','warning','countered','impacts'])if(!finite(p[k],-1,100000))return null;
 if(!['west','center','east'].includes(p.bait)||!p.shake||Object.values(p.shake).some(v=>!finite(v,0,100000)))return null;
 for(const e of p.enemies)if(!validAmbush(e,p.time,c.segment)||!finite(e.x,-1000,1000)||!finite(e.y,-1000,2000)||!finite(e.age,0,10000)||!finite(e.hp,-1000,10000)||!finite(e.slot,-1,3)||e.fallSlot!==undefined&&(!Number.isInteger(e.fallSlot)||e.fallSlot<0||e.fallSlot>3)||!['runner','shambler'].includes(e.type)||!['walk','attack','hurt','death','flung'].includes(e.state))return null;
 for(const s of p.shots)if(!finite(s.x,-1000,1000)||!finite(s.y,-1000,2000))return null;
 for(const e of p.enemies)if(e.exit!==undefined&&(!['west','center','east'].includes(e.exit)||e.lane!==undefined&&e.exit!==e.lane)||e.escapedAt!==undefined&&(!e.exit||!e.attracted||!finite(e.escapedAt,0,p.time)||(e.exit==='west'?e.x>=-48:e.x<=408)))return null;
 if(c.log.some((s:unknown)=>typeof s!=='string')||c.receipts.some((s:unknown)=>typeof s!=='string'))return null;
 if(p.night){if(!Array.isArray(p.night.flags)||!p.night.voyage||!Array.isArray(p.night.voyage.inspectedIds)||typeof p.night.seed!=='string')return null;const night=parseRun(JSON.stringify(p.night));if(!night||night.routeId!=='R01'||night.day!==Math.floor(c.segment/3)+1)return null;p.night=night;}
 // Only legacy saves receive defaults. Current-version missing fields are corruption.
 if(['0.7.0','0.6.0','0.5.0'].includes(c.version)){
  if(c.repairCredit===undefined)c.repairCredit=0;
  if(c.defenseRetries===undefined)c.defenseRetries=[0,0,0];
  if(c.relayResults===undefined)c.relayResults={};
  if(p.baitCooldown===undefined)p.baitCooldown=p.baitLeft;
  if(!c.crew){c.crew=freshCrew();c.crew.applied=c.screen==='intro'?-1:c.segment;}
  if(!c.relay){c.relay={};for(let chapter=0;chapter<3;chapter++)if(c.segment>chapter*3+1)c.relay[chapter]='passed';}
  if(p.defenseBatch===undefined)p.defenseBatch=c.segment%3===1&&p.started?raidsFor(c.segment).filter(r=>r.at<=p.time).length:0;
 }
 if(c.version!==VERSION&&c.crew&&c.crew.planConfirmed===undefined)c.crew.planConfirmed=false;
 if(c.version!==VERSION){
  if(c.segment%3===1)for(const e of p.enemies)if(e.lane===undefined)e.lane=e.x<125?'west':e.x>235?'east':'center';
  if(c.segment%3===1)for(const e of p.enemies)if(e.attracted&&e.exit===undefined)e.exit=e.lane;
  if(p.divertedGroups===undefined)p.divertedGroups=[...new Set(p.enemies.filter((e:any)=>e.attracted).map((e:any)=>`legacy:${e.lane??'center'}`))];
 }
 if(!Array.isArray(p.divertedGroups)||p.divertedGroups.length>9||p.divertedGroups.some((g:unknown)=>typeof g!=='string'||!/^(?:[1-3]|legacy):(west|center|east)$/.test(g as string))||new Set(p.divertedGroups).size!==p.divertedGroups.length||p.enemies.some((e:any)=>e.group!==undefined&&(typeof e.group!=='string'||!/^[1-3]:(west|center|east)$/.test(e.group))))return null;
 // R7 records exits independently of the short-lived enemy sprites. Preserve already
 // earned legacy groups; unknown historical individual counts are not reconstructed.
 if(c.version!==VERSION&&p.diversion===undefined){p.diversion={};if(c.segment%3===1){const raids=raidsFor(c.segment,c.defenseRetries[Math.floor(c.segment/3)]);for(const e of p.enemies){const group=e.group??`legacy:${e.lane??'center'}`;const total=raids[Number(group[0])-1]?.lanes.find(g=>g.lane===e.lane)?.count??p.enemies.filter((q:any)=>q.group===e.group).length;p.diversion[group]??={total,escaped:0};if(e.attracted)p.diversion[group].escaped++;}}}
 if(!p.diversion||Array.isArray(p.diversion)||typeof p.diversion!=='object'||Object.keys(p.diversion).length>9||Object.entries(p.diversion).some(([g,r]:[string,any])=>!/^(?:[1-3]|legacy):(west|center|east)$/.test(g)||!r||!Number.isInteger(r.total)||!finite(r.total,1,60)||!Number.isInteger(r.escaped)||!finite(r.escaped,0,r.total)))return null;
 const crew=c.crew,validPlan=(v:any)=>v&&Object.keys(v).length===3&&['driver','watch','rest'].every(k=>Number.isInteger(v[k])&&finite(v[k],0,2))&&new Set(Object.values(v)).size===3;
 const fatigue=(v:any)=>Array.isArray(v)&&v.length===3&&v.every((f:unknown)=>Number.isInteger(f)&&finite(f,0,3));
 if(!crew||!fatigue(crew.fatigue)||!validPlan(crew.plan)||typeof crew.planConfirmed!=='boolean'||!(crew.rested===null||Number.isInteger(crew.rested)&&finite(crew.rested,0,2))||!Number.isInteger(crew.applied)||!finite(crew.applied,-1,8)||!Number.isInteger(crew.shield)||!finite(crew.shield,0,1)||!finite(crew.driftPenalty,0,2.25)||!finite(crew.warningPenalty,0,6)||!Array.isArray(crew.history)||crew.history.length>9)return null;
 if(crew.history.some((h:any)=>!h||!Number.isInteger(h.segment)||!finite(h.segment,0,8)||!validPlan(h.plan)||!fatigue(h.fatigue))||new Set(crew.history.map((h:any)=>h.segment)).size!==crew.history.length)return null;
 if(!c.relay||Array.isArray(c.relay)||typeof c.relay!=='object'||Object.entries(c.relay).some(([k,v])=>!['0','1','2'].includes(k)||!['rescue','repair','passed'].includes(v as string)))return null;
 if(!Number.isInteger(p.defenseBatch)||!finite(p.defenseBatch,0,3)||p.enemies.some((e:any)=>e.lane!==undefined&&!['west','center','east'].includes(e.lane)))return null;
 if(!finite(p.baitCooldown,0,14)||!finite(c.repairCredit,0,54)||!Array.isArray(c.defenseRetries)||c.defenseRetries.length!==3||c.defenseRetries.some((n:unknown)=>!Number.isInteger(n)||!finite(n,0,100000)))return null;
 if(!c.relayResults||Array.isArray(c.relayResults)||typeof c.relayResults!=='object'||Object.entries(c.relayResults).some(([k,r]:[string,any])=>!['0','1','2'].includes(k)||!c.relay[k]||!r||!finite(r.before,0,100)||!finite(r.repaired,0,18)||!finite(r.stored,0,18)||r.repaired+r.stored>18))return null;
 if(p.nightFeedback){const f=p.nightFeedback;if(f.choice!==undefined&&(!['window','roof','brace','whistle'].includes(f.choice)||!(({window:[0,2],roof:p.used.net===2?[0,2]:[2],brace:[0],whistle:[3]} as Record<string,number[]>)[f.choice]).includes(f.cost)||!finite(f.beforeSupplies,0,1000000)||!finite(f.afterSupplies,0,1000000)||f.beforeSupplies-f.cost!==f.afterSupplies))return null;if(!finite(f.age,0,2)||!Number.isInteger(f.wave)||!finite(f.wave,1,5)||!['roof','window'].includes(f.threat)||!['blocked','damaged','countered'].includes(f.outcome)||!finite(f.beforeHull,0,100)||!finite(f.afterHull,0,100)||![f.beforeShield,f.afterShield].every(v=>Number.isInteger(v)&&finite(v,0,1)))return null;}
 if(c.repairUse){const r=c.repairUse;if(typeof r.source!=='string'||r.source.length>100||![r.beforeHull,r.damagedHull,r.afterHull].every(v=>finite(v,0,100))||![r.beforeCredit,r.used,r.afterCredit].every(v=>finite(v,0,54))||r.damagedHull>r.beforeHull||r.beforeCredit-r.used!==r.afterCredit||r.damagedHull+r.used!==r.afterHull)return null;}
 if(c.meal!==undefined&&(!c.meal||typeof c.meal!=='object'||!Number.isInteger(c.meal.eaten)||!finite(c.meal.eaten,0,30)||typeof c.meal.short!=='boolean'))return null;
 if(c.version!==VERSION)addRoster(c);
 if(!validRoster(c)||!validExpedition(c)||!validDetours(c)||!validTalks(c)||!validStops(p.stops)||!validCrisis(p,finite)||!p.used||typeof p.used!=='object'||Array.isArray(p.used)||Object.entries(p.used).some(([k,v])=>!/^[a-z]{3,8}$/.test(k)||!Number.isInteger(v)||!finite(v,0,9999)))return null;
 if(p.dawn!==undefined&&(c.segment!==8||!finite(p.dawn,0,10)))return null;
 if(!(p.aim===null||Number.isInteger(p.aim)&&finite(p.aim,0,100000))||!finite(p.aimCool,0,2)||!finite(p.hold,0,20))return null;
 for(const k of ['picked','lastMiss'])if(p[k]!==undefined&&(!p[k]||!PERSON.has(p[k].id)||!finite(p[k].at,0,10000)))return null;
 if(!Array.isArray(c.endings)||c.endings.length>20||c.endings.some((e:any)=>!ENDINGS[e as keyof typeof ENDINGS])||c.ending!==undefined&&!ENDINGS[c.ending as keyof typeof ENDINGS]||(c.screen==='ending')!==(c.ending!==undefined))return null;
 if(c.nightRepair){const r=c.nightRepair;if(!finite(r.before,0,100)||!finite(r.base,0,100)||!finite(r.extra,0,2)||!finite(r.after,0,100)||typeof r.rescued!=='boolean'||Math.abs(r.before+r.base+r.extra-r.after)>.0001)return null;}
 // 這兩個只拿來顯示。型別不對就清掉，不必整份作廢。
 if(typeof c.lastReport!=='string')c.lastReport='';if(!finite(c.reward,0,1000000))c.reward=0;
 if(c.version!==VERSION){c.log=c.log.map(plainLog);c.lastReport=plainLog(c.lastReport);}
 c.version=VERSION;return c as Campaign;}catch{return null;}
}
export function load(storage:StorageLike):{campaign:Campaign;message:string;found:boolean} {
 try {const raw=storage.getItem(KEY),valid=parse(raw);if(valid)return {campaign:valid,message:'',found:true};const backup=parse(storage.getItem(KEY+'.backup'));if(backup)return {campaign:backup,message:'剛才那份進度讀不到，先接回上一份備份。',found:true};return {campaign:newCampaign(),message:raw?'這台的進度壞掉了，讀不回來。有備份的話，到行車簿的「備份」接回來。':'',found:false};}
 catch{return {campaign:newCampaign(),message:'現在存不進去。先到行車簿存一份備份，不然關掉就沒了。',found:false};}
}
export function save(c:Campaign,storage:StorageLike):boolean {
 try {const current=storage.getItem(KEY);if(parse(current))storage.setItem(KEY+'.backup',current!);storage.setItem(KEY,JSON.stringify(c));return true;}catch{return false;}
}
export type LegacySource='ashes'|'storm'|'train';
export function importLegacy(c:Campaign,source:LegacySource,raw:string):{ok:boolean;message:string} {
 if(c.archives[source])return {ok:false,message:'這款的補給領過了。'};
 if(raw.length>250000)return {ok:false,message:'這個檔案太大了，應該不是備份。換一個試試。'};
 try {let encoded=false;let parsed;try{parsed=JSON.parse(raw);}catch{if(source!=='ashes')throw Error();parsed=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.trim()),c=>c.charCodeAt(0))));encoded=true;}const v=parsed?.meta??parsed?.run??parsed;if(!v||typeof v!=='object'||Array.isArray(v))throw Error();let n=0;
 if(source==='ashes') {const metrics=v.stats??v;if(!finite(v.parts,0,1e9)||!finite(metrics.bestWave??metrics.totalRuns,0,1e9))throw Error();n=Number(metrics.bestWave??metrics.totalRuns);}
 if(source==='storm') {if(!finite(v.wave,0,10000)||!finite(v.money,0,1e9))throw Error();n=v.wave;}
 if(source==='train') {if(!finite(v.day,1,7)||!['R01','R02','R03'].includes(v.routeId)||!v.resources)throw Error();n=v.day;}
 if(!finite(n,0,1e9))throw Error();const grant=Math.min(12,Math.floor(n)+2);c.archives[source]=encoded?{format:'ashes-base64',originalText:raw,decoded:parsed}:parsed;c.supplies+=grant;
 return {ok:true,message:`收到，補給 +${grant}。那一款的進度還在原本的地方，不會動到。`};
 }catch{return {ok:false,message:'讀不懂這份備份，進度沒有動。看看上面的遊戲有沒有選對。'};}
}
