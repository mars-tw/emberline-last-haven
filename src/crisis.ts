/** 第二章冰面裂開、第三章漲潮。時間表固定，重試可以學。 */
import {impact,note,type Campaign} from './campaign';
import {drop,works} from './roster';
import {nameOf,shout} from './people';
export type Crack={lane:number;at:number;warn:number;open:boolean;self:boolean};
export type Crate='dry'|'saved'|'lost';
export const LANES=[90,180,270],LANE_HALF=42;
export const laneOf=(x:number)=>x<135?0:x<225?1:2;
export const onIce=(c:Campaign)=>c.segment===3,onCoast=(c:Campaign)=>c.segment===6,onFlood=(c:Campaign)=>c.segment===7;
/** 裂紋出現的時間與車道。永遠留至少一道安全。 */
export const ICE_PLAN:readonly {at:number;lane:number}[]=[{at:4,lane:1},{at:9.5,lane:0},{at:16.5,lane:1},{at:16.5,lane:2},{at:22.5,lane:0},{at:28,lane:1},{at:28,lane:0},{at:34,lane:2},{at:42,lane:1},{at:42,lane:0},{at:50,lane:2},{at:58,lane:1},{at:66,lane:0}];
export const ICE_WARN=2.6,ICE_SCOUT=2,ICE_SELF=1.4,ICE_HOLE=3,ICE_DAMAGE=9,ICE_SELF_DAMAGE=5,ICE_STUCK=1.4;
export const WAVE_PLAN=[9,20,31,42,53,64,75],WAVE_WARN=3,WAVE_DAMAGE=8,WAVE_LINE=200;
export const CRATE_PLAN=[15,26,38],HAUL_SECONDS=3,FLOOD_BAIT_AT=20,FLOOD_BAIT_SECONDS=7,CRATE_SUPPLY=2;
export const haulSeconds=(c:Campaign)=>works(c,'hand')?HAUL_SECONDS/2:HAUL_SECONDS;
export const baitSeconds=(c:Campaign)=>onFlood(c)&&c.progress.time>FLOOD_BAIT_AT?FLOOD_BAIT_SECONDS:12;
/** 車尾的人被掃下去。會繩索的人在車尾，或位置空著，就不會有人走散。 */
function sweepTail(c:Campaign,where:string){
 const id=c.seats.tail;if(!id||works(c,'rope'))return;drop(c,id,'parted',`在${where}從車尾被掃下去，走散了。`);note(c,`${nameOf(id)}從車尾被掃下去了。${where==='冰河'?'對岸有人伸手拉住，可是車回不了頭。':'浪退下去，人已經在另一段堤上，過不來了。'}`);
}
/** 撤退重來過，司機認得這段路：冰和浪的損傷每次少兩點，最低三點；第二次重來起最低一點。 */
export const eased=(c:Campaign,damage:number)=>{const n=c.progress.used.retry??0;return Math.max(n>1?1:3,damage-2*n);};
/** 重來兩次以後，甩尾不再震裂腳下的冰。看到一隻就甩的人，才不會一直卡在同一段。 */
export const ICE_SELF_RETRIES=2;
/** 冰上有慣性：放開方向還會滑。陷進冰洞時動不了。 */
export function steerX(c:Campaign,dt:number,steer:number){
 const p=c.progress;if(p.stuck>0){p.stuck=Math.max(0,p.stuck-dt);p.vx=0;return p.x;}
 if(!onIce(c)){p.vx=0;return Math.max(70,Math.min(290,p.x+steer*155*dt));}
 p.vx=Math.max(-170,Math.min(170,p.vx+steer*330*dt));if(!steer)p.vx*=Math.max(0,1-1.15*dt);
 const x=p.x+p.vx*dt;if(x<70||x>290)p.vx=0;return Math.max(70,Math.min(290,x));
}
/** 搶修後能早點脫困。支援抬車的乘客仍可立刻救出車子。 */
export function iceRecovery(c:Campaign){
 return [ICE_STUCK,.85,.45][Math.min(2,c.progress.used.retry??0)];
}
/** 只列這一批尚未裂開的車道，已滑到車後的冰洞不再判定。 */
export function iceAdvice(c:Campaign){
 if(!onIce(c))return '';
 const p=c.progress;
 if(p.stuck>0)return `前輪卡住了，${p.stuck.toFixed(1)} 秒後能走`;
 const warning=p.cracks.filter(k=>!k.open);
 if(!warning.length)return '';
 const clear=LANES.filter((_,i)=>!warning.some(k=>k.lane===i));
 if(!clear.length){
  // 甩尾可能使三道都出現裂紋。先避開最早塌的一道，接著再依剩下的時間換道。
  const ends=LANES.map((_,lane)=>Math.min(...warning.filter(k=>k.lane===lane).map(k=>k.at+k.warn)));
  const last=Math.max(...ends);
  if(last-Math.min(...ends)<.2)return '三道都要裂了，抓穩！';
  const target=LANES.reduce((best,x,i)=>ends[i]===last&&Math.abs(x-p.x)<Math.abs(best-p.x)?x:best,LANES[ends.indexOf(last)]);
  const way=target===90?'左邊':target===270?'右邊':'中間';
  return Math.abs(target-p.x)<LANE_HALF-6?`先留在${way}，等旁邊裂開`:`先往${way}，這裡撐得久一點`;
 }
 const safe=clear.reduce((a,b)=>Math.abs(a-p.x)<=Math.abs(b-p.x)?a:b);
 const lane=safe===90?'左邊':safe===270?'右邊':'中間';
 if(Math.abs(p.x-safe)<LANE_HALF-6)return `留在${lane}，避開裂冰`;
 return `往${lane}開，避開裂冰`;
}
/** 甩尾會把腳下的冰震裂。 */
export function crackUnder(c:Campaign){const p=c.progress;if(onIce(c)&&(p.used.retry??0)<ICE_SELF_RETRIES)p.cracks.push({lane:laneOf(p.x),at:p.time,warn:ICE_SELF,open:false,self:true});}
export function tickRoad(c:Campaign){
 const p=c.progress;
 if(onIce(c)){
  const lead=works(c,'scout')?ICE_SCOUT:0;
  while(p.crisisNext<ICE_PLAN.length&&p.time>=ICE_PLAN[p.crisisNext].at-lead){const n=ICE_PLAN[p.crisisNext++];p.cracks.push({lane:n.lane,at:p.time,warn:ICE_WARN+lead,open:false,self:false});}
  for(const k of p.cracks)if(!k.open&&p.time>=k.at+k.warn){
   k.open=true;if(Math.abs(LANES[k.lane]-p.x)>LANE_HALF)continue;
   note(c,`冰裂了，前輪卡進去。車體受損。`);impact(c,eased(c,k.self?ICE_SELF_DAMAGE:ICE_DAMAGE));p.vx=0;
   if(works(c,'hand'))note(c,`${shout(works(c,'hand'))}跳下去推，車馬上爬出冰洞。`);else p.stuck=iceRecovery(c);
   sweepTail(c,'冰河');
  }
  p.cracks=p.cracks.filter(k=>p.time<k.at+k.warn+ICE_HOLE);
 }
 if(onCoast(c))while(p.crisisNext<WAVE_PLAN.length&&p.time>=WAVE_PLAN[p.crisisNext]){
  p.crisisNext++;p.waveAt=p.time;if(p.x<=WAVE_LINE)continue;
  if(c.detours?.[c.segment]?.state==='active')p.used.soaked=(p.used.soaked??0)+1;
  const washed=p.enemies.filter(e=>e.slot>=0&&e.state!=='death'&&e.state!=='flung');for(const e of washed){e.state='flung';e.age=0;e.fallSlot=e.slot;e.slot=-1;}p.flung+=washed.length;
  note(c,washed.length?`大浪打上來，爬在車上的 ${washed.length} 隻一起被沖走。車體也受損。`:'大浪打在車身上。車體受損。');impact(c,eased(c,WAVE_DAMAGE));sweepTail(c,'海堤');
 }
}
/** 下一個大浪還有幾秒。看路的人提早五秒報，其餘三秒。 */
export function waveIn(c:Campaign){const at=WAVE_PLAN[c.progress.crisisNext];if(!onCoast(c)||at===undefined)return null;const s=at-c.progress.time;return s<=(works(c,'scout')?WAVE_WARN+2:WAVE_WARN)?Math.max(0,s):null;}
export const floodLevel=(c:Campaign)=>onFlood(c)?Math.min(1,c.progress.time/CRATE_PLAN[2]):0;
export const cratesLeft=(c:Campaign)=>c.progress.crates.filter(k=>k==='dry').length;
export function haul(c:Campaign){const p=c.progress;if(c.screen!=='play'||!onFlood(c)||!p.started||p.haul>0||p.weld>0||!cratesLeft(c))return false;p.haul=haulSeconds(c);note(c,'守衛先放下槍去搬箱子，搬的時候沒有人開火。');return true;}
export const canFish=(c:Campaign)=>c.screen==='play'&&onFlood(c)&&!!works(c,'rope')&&!c.progress.used.fish&&c.progress.crates.includes('lost');
export function fish(c:Campaign){const p=c.progress,by=works(c,'rope');if(!canFish(c)||!by)return false;p.used.fish=1;p.crates[p.crates.indexOf('lost')]='saved';note(c,`${shout(by)}繩子一甩，漂走的補給拉回一箱。`);return true;}
export function tickFlood(c:Campaign,dt:number){
 const p=c.progress;if(!onFlood(c)||!p.started)return;
 if(p.haul>0){p.haul=Math.max(0,p.haul-dt);if(p.haul===0){const i=p.crates.indexOf('dry');if(i>=0)p.crates[i]='saved';note(c,'一箱補給搬上月台了。');}}
 while(p.crisisNext<CRATE_PLAN.length&&p.time>=CRATE_PLAN[p.crisisNext]){const saved=p.crates.filter(k=>k==='saved').length;p.crisisNext++;const i=p.crates.indexOf('dry');if(i>=0&&saved<p.crisisNext){p.crates[i]='lost';if(p.haul>0&&!p.crates.includes('dry'))p.haul=0;note(c,'潮水又漲一格，帶走一箱補給。');}else note(c,'潮水又漲一格，還好箱子都搬走了。');}
}
export const nextTide=(c:Campaign)=>{const at=CRATE_PLAN[c.progress.crisisNext];return onFlood(c)&&at!==undefined&&cratesLeft(c)?Math.max(0,at-c.progress.time):null;};
export const crisisReward=(c:Campaign)=>onFlood(c)?c.progress.crates.filter(k=>k==='saved').length*CRATE_SUPPLY:0;
export function validCrisis(p:any,finite:(v:unknown,min:number,max:number)=>boolean){
 return Array.isArray(p.cracks)&&p.cracks.length<=12&&p.cracks.every((k:any)=>k&&[0,1,2].includes(k.lane)&&finite(k.at,0,10000)&&finite(k.warn,0,10)&&typeof k.open==='boolean'&&typeof k.self==='boolean')
  &&Array.isArray(p.crates)&&(p.crates.length===0||p.crates.length===3)&&p.crates.every((k:unknown)=>['dry','saved','lost'].includes(k as string))
  &&finite(p.vx,-200,200)&&finite(p.stuck,0,5)&&finite(p.haul,0,5)&&finite(p.weld,0,5)&&Number.isInteger(p.crisisNext)&&finite(p.crisisNext,0,40)&&finite(p.waveAt,-100,10000);
}
