import type {Enemy, Segment} from './campaign';
import {attackPhase, SWIPE} from './animation';
import {pickLatchSlot} from './origins/convoy.js';
import latch from './origins/latch-config.js';

/** 沿用公路的出怪節拍。三、六號仍從前方跑來，讓守衛有空射擊。 */
const pattern=['roof','tire',undefined,'block','throw',undefined] as const;
export type Ambush=NonNullable<typeof pattern[number]>;
const traits={
 roof: {look:'runner',   scale:1.03,weight:.86},
 tire: {look:'runner2',  scale:.84, weight:.74},
 block:{look:'shambler2',scale:1.38,weight:1.55},
 throw:{look:'shambler', scale:1.12,weight:1.08},
} as const;
export const ambushWeight=(e:Enemy)=>e.ambush?traits[e.ambush].weight:1;
const LEAP=.75, RAM=2, RELEASE=.85, LAND=1.90, REACH=42, CONTACT_Y=350;
const hitAt={roof:LEAP,block:RAM,throw:LAND};
const elapsed=(p:Segment,e:Enemy)=>p.time-(e.startedAt??p.time);
const latched=(e:Enemy)=>e.slot>=0&&e.state!=='flung'&&e.state!=='death';
const tireHeld=(p:Segment)=>p.enemies.some(e=>e.ambush==='tire'&&latched(e));
export const wheelGrip=(p:Segment)=>tireHeld(p)?.62:1;

export function planAmbush(p:Segment,e:Enemy,chapter:number){
 const kind=pattern[(e.id-1)%pattern.length];
 if(!kind)return;
 e.ambush=kind;
 e.type=kind==='roof'||kind==='tire'?'runner':'shambler';
 if(kind==='roof'||kind==='tire')return;
 e.lockedX=p.x;
 e.startedAt=p.time;
 if(kind==='block'){
  e.x=p.x;e.y=130;e.hp=5+chapter*2;
 }else{
  e.x=p.x>=180?54:306;e.y=180;e.hp=3+chapter*2;
 }
}

/** 普通追兵與舊檔不帶新欄位。鎖定位置和起手時刻成對出現，讀檔不重瞄。 */
export function validAmbush(e:Enemy,time:number,segment:number){
 const blank=e.lockedX===undefined&&e.startedAt===undefined;
 if(e.ambush===undefined)return blank;
 if(segment%3!==0||!pattern.includes(e.ambush)||typeof e.hit!=='boolean')return false;
 if(blank)return e.ambush==='roof'||e.ambush==='tire';
 return e.ambush!=='tire'&&typeof e.lockedX==='number'&&e.lockedX>=0&&e.lockedX<=360&&
  typeof e.startedAt==='number'&&e.startedAt>=0&&e.startedAt<=time;
}

export function grab(p:Segment,e:Enemy){
 const occupied=p.enemies.filter(latched).map(other=>other.slot);
 const slot=pickLatchSlot(occupied,latch);
 if(slot<0)return false;
 const near=slot-(slot%2)+(e.x>p.x?1:0);
 e.slot=occupied.includes(near)?slot:near;
 e.x=p.x+(e.slot%2?32:-32);e.y=e.slot<2?350:442;
 e.state='attack';e.age=0;e.hit=false;
 return true;
}

/** 朝車子接近時仍能追方向。車頂那隻一蹲下就不能再改落點。 */
function chase(p:Segment,e:Enemy,dt:number){
 const tire=e.ambush==='tire';
 const dx=p.x+(tire?(e.x>p.x?32:-32):0)-e.x,dy=(tire?412:CONTACT_Y)-e.y;
 const distance=Math.hypot(dx,dy);
 if(distance>(tire?10:62)){
  const step=Math.min(1,dt*(tire?89:82)/distance);
  e.x+=dx*step;e.y+=dy*step;
 }else if(tire)grab(p,e);
 else {e.lockedX=p.x;e.startedAt=p.time;e.age=0;e.state='attack';}
}

/** 石頭離手前擊倒就能中斷。飛出去之後，擊倒投手不會讓空中的石頭消失。 */
export function liveThrow(p:Segment,e:Enemy){
 return e.ambush==='throw'&&!e.hit&&e.state!=='flung'&&
  (e.state!=='death'||elapsed(p,e)-e.age>=RELEASE-1e-6);
}

/** 回傳這一幀的碰撞傷害。用同一個時間點算畫面與判定，揮空也要播完收招。 */
export function stepAmbush(p:Segment,e:Enemy,dt:number):number{
 const kind=e.ambush!;
 if(e.state==='hurt'&&e.age>=.24){e.state='walk';e.age=0;}
 if(kind==='tire'||e.lockedX===undefined){
  if(e.state!=='hurt')chase(p,e,dt);
  return 0;
 }
 const t=elapsed(p,e),contact=hitAt[kind];
 if(e.hit){
  if(t>contact+.23)e.y+=195*dt;
  return 0;
 }
 if(kind==='roof'&&t>LEAP-.32){
  const step=Math.min(1,dt/Math.max(.001,LEAP-t+dt));
  e.x+=(e.lockedX-e.x)*step;e.y+=(CONTACT_Y-e.y)*step;
 }else if(kind==='block')e.y=130+(CONTACT_Y-130)*Math.min(1,t/RAM);
 if(t<contact)return 0;
 e.hit=true;
 if(Math.abs(p.x-e.lockedX)>REACH)return 0;
 if(kind==='throw')return 4;
 if(kind==='roof'){grab(p,e);return 0;}
 grab(p,e);
 // 撞上車身後不再同時咬第二下。
 e.hit=true;
 return 3;
}

/** 失手或丟完石頭的留在路邊，滑出畫面才移除，不算擊殺。 */
export const passed=(e:Enemy)=>!!e.ambush&&e.hit&&e.slot<0&&e.state!=='death'&&e.state!=='flung'&&e.y>680;

export function roadAlert(p:Segment){
 const threat=p.enemies.find(e=>e.lockedX!==undefined&&e.slot<0&&!e.hit&&
  (e.state!=='death'&&e.state!=='flung'||liveThrow(p,e))&&Math.abs(p.x-e.lockedX)<=REACH);
 if(threat){
  const side=threat.lockedX!>225?'往左閃！':threat.lockedX!<135?'往右閃！':'快閃開！';
  return (threat.ambush==='throw'?'小心石頭，':threat.ambush==='block'?'前面被堵住了，':'牠要撲上車頂，')+side;
 }
 const ready=p.time>=p.cooldown;
 if(tireHeld(p))return ready?'輪胎被抓住了，甩尾！':'輪胎被抓住了，轉彎會慢';
 if(ready&&p.enemies.some(e=>latched(e)&&e.ambush==='roof'))return '車頂有一隻，甩尾！';
 return '';
}

type View={
 look:typeof traits[Ambush]['look'];scale:number;
 clip:'run'|'walk'|'hurt'|'crouch'|'attack';phase:number;targetX?:number;
 rock?:{x:number;y:number;t:number};
};
export function ambushView(e:Enemy,p:Segment):View|null{
 const kind=e.ambush;
 if(!kind||e.state==='flung'||e.state==='death'&&!liveThrow(p,e))return null;
 const {look,scale}=traits[kind];
 const v:View={look,scale,clip:'run',phase:p.time*1.75+e.id*.37};
 if(latched(e))return {...v,clip:'attack',phase:attackPhase(e.age,true)};
 if(e.state==='hurt'){v.clip='hurt';v.phase=Math.min(.999,e.age/.24);}
 if(kind==='tire'||e.lockedX===undefined)return v;
 const t=elapsed(p,e),swing=kind==='throw'?RELEASE:hitAt[kind],age=t-swing+SWIPE.impact;
 if(!e.hit)v.targetX=e.lockedX;
 if(age<0&&v.clip!=='hurt'){
  v.clip='crouch';v.phase=.16+.76*t/(swing-SWIPE.impact);
 }else if(age>=0&&age<SWIPE.duration){
  v.clip='attack';v.phase=attackPhase(age,false);
 }else if(age>=SWIPE.duration&&v.clip!=='hurt'){
  v.clip='walk';v.phase=t;
 }
 if(kind==='throw'&&t>=RELEASE&&t<LAND){
  const u=(t-RELEASE)/(LAND-RELEASE);
  v.rock={x:e.x+(e.lockedX-e.x)*u,y:e.y-44+(CONTACT_Y-e.y+44)*u-260*u*(1-u),t:u};
 }
 return v;
}
