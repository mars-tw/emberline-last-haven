/** 守點的敵人怎麼表現：盯著卡車的眼睛發亮、壓低身體再撲；被誘餌吸引的先轉頭、停下來聞，眼睛暗下去，往火光走。
 * 只讀規則算好的狀態，不改任何數字。地上不畫線、不畫圈。 */
import type {Campaign,Enemy} from './campaign';
import {attackPhase,fallPhase} from './animation';
import {baitMatches,type Lane} from './journey';
import {ground,LANE_X,type View} from './scene';
export type Clip='walk'|'run'|'sniff'|'look'|'crouch'|'attack'|'hurt'|'death'|'flung';
export type FoeView={id:number;look:string;x:number;y:number;scale:number;clip:Clip;/** 0 朝鏡頭、1 斜前、2 側面。 */dir:0|1|2;flip:boolean;/** 0–1 之間走到哪一格；循環的動作是圈數。 */phase:number;eyes:number;/** 眼睛的顏色：盯上卡車是火紅，被引開是灰黃。 */intent:'charge'|'lured'|'none';alpha:number};
const hash=(n:number)=>{const s=Math.sin(n*91.7+13.3)*43758.5453;return s-Math.floor(s);};
type Memory={x:number;y:number;intent:string;since:number;exit:boolean;exitAt:number;gait:number;fast:boolean;born:number};
/** 轉頭多久、在餌前面聞多久、撲之前壓低多久（秒）。 */
export const LOOK_SECONDS=.75,SNIFF_SECONDS=1,CROUCH_SECONDS=1;
export class Foes{
 private memory=new Map<number,Memory>();private of:unknown=null;private last=0;
 reset(){this.memory.clear();this.of=null;}
 update(c:Campaign,view:View,preview:Lane|null,now:number):FoeView[]{
  const p=c.progress;if(this.of!==p){this.memory.clear();this.of=p;this.last=now;}const dt=Math.max(0,Math.min(.1,now-this.last));this.last=now;
  const alive=new Set(p.enemies.map(e=>e.id));for(const id of this.memory.keys())if(!alive.has(id))this.memory.delete(id);
  return p.enemies.filter(e=>e.escapedAt===undefined||p.time-e.escapedAt<.8).map(e=>this.one(c,e,view,preview,now,dt)).sort((a,b)=>a.y-b.y);
 }
 private one(c:Campaign,e:Enemy,view:View,preview:Lane|null,now:number,dt:number):FoeView{
  const p=c.progress,lane=e.lane??'center',baited=!!e.exit||p.baitLeft>0&&baitMatches(p.bait,lane),asked=!baited&&preview===lane,intent=e.state==='death'?'none':baited||asked?'lured':'charge';
  // 規則裡同一批擠在一起，畫面上攤開站，前後也錯開；衝到柵欄前再往兩邊散。
  const a=hash(e.id),b=hash(e.id+50),f=hash(e.id+99),near=Math.max(0,Math.min(1,(e.y-300)/150)),tx=e.x+(a-.5)*(e.exit?26:58)+(baited?0:(f-.5)*150*near),ty=e.y+(b-.5)*46*(1-near*.7)-(baited?0:near*b*22);
  let m=this.memory.get(e.id);if(!m){m={x:tx,y:ty,intent,since:now,exit:!!e.exit,exitAt:-9,gait:a*8,fast:false,born:now};this.memory.set(e.id,m);}
  if(m.intent!==intent){m.intent=intent;m.since=now;}if(!!e.exit&&!m.exit){m.exit=true;m.exitAt=now;}
  const held=now-m.since,looking=baited&&!asked&&held<LOOK_SECONDS&&held>=0&&now-m.born>.4,sniffing=!!e.exit&&now-m.exitAt<SNIFF_SECONDS,still=looking||sniffing||e.state==='hurt'||e.state==='death';
  const dx=tx-m.x,dy=ty-m.y,gap=Math.hypot(dx,dy),step=still?0:Math.min(gap,dt*(gap>14?74:44));if(gap>.01){m.x+=dx/gap*step;m.y+=dy/gap*step;}
  // 開場就在場上的（讀檔、剛切回來）直接站到定位。
  if(gap>150){m.x=tx;m.y=ty;}
  const speed=dt>0?step/dt:0;
  if(dt>0)m.fast=speed>(m.fast?49:58);
  const fast=m.fast;
  if(!still)m.gait+=dt*(fast?1.75:Math.max(.25,speed/30)*(e.type==='runner'?1.05:.8));
  const at=ground(view,m.x,m.y),goal=e.exit?{x:m.x+(e.exit==='west'?-60:60),y:m.y}:baited?{x:LANE_X[lane],y:285}:{x:180,y:470},to=ground(view,goal.x,goal.y),sx=to.x-at.x,sy=Math.max(.001,to.y-at.y),lean=Math.abs(sx)/sy;
  let dir:0|1|2=lean<.42?0:lean<2.2?1:2,flip=sx>0,clip:Clip=fast?'run':'walk',phase=m.gait,eyes=0;
  const toTruck=Math.hypot(180-e.x,455-e.y),left=(toTruck-12)/30;
  if(e.state==='death'){clip='death';phase=fallPhase(e.age);if(dir===2)dir=1;}
  else if(e.state==='hurt'){clip='hurt';phase=Math.min(.999,e.age/.24);if(dir===2)dir=1;}
  else if(asked){clip='sniff';phase=now*.42+a;dir=0;flip=lane==='east'||lane==='center'&&a>.5;}
  else if(looking){clip='look';phase=Math.min(.999,held/LOOK_SECONDS*1.4);dir=0;flip=lane==='east'||lane==='center'&&a>.5;}
  else if(sniffing){clip='sniff';phase=(now-m.exitAt)*.55+a;dir=1;flip=lane==='west';}
  else if(e.state==='attack'){clip='attack';phase=attackPhase(e.age,false);dir=lean>1.4?1:0;}
  else if(preview){clip='crouch';phase=.55+.2*Math.sin(now*2.4+a*6);dir=dir===2?1:dir;}
  else if(!baited&&left<CROUCH_SECONDS){clip='crouch';phase=Math.min(.999,1-left/CROUCH_SECONDS);dir=dir===2?1:dir;}
  if(intent==='charge'){const close=Math.max(0,Math.min(1,(e.y-30)/400));eyes=(.62+.55*close)*(clip==='crouch'?1.5:clip==='attack'?1.3:1)*(.88+.12*Math.sin(now*5+a*9));}
  else if(intent==='lured')eyes=.16;
  return {id:e.id,look:e.type+(b>.5?'2':''),x:at.x,y:at.y,scale:at.scale,clip,dir,flip,phase,eyes,intent,alpha:e.escapedAt!==undefined?Math.max(0,1-(p.time-e.escapedAt)/.8):Math.min(1,.4+(now-m.born)*4)};
 }
}
/** 還沒進門的那一批：先在大門的霧裡看到眼睛，幾隻就幾雙。快到了才亮。 */
export const EYES_AHEAD=6;
export function lurking(raids:{at:number;lanes:{lane:Lane;count:number}[]}[],batch:number,time:number,started:boolean):{lane:Lane;index:number;glow:number;u:number;v:number}[]{
 const r=raids[batch];if(!r)return [];const wait=started?r.at-time:0;if(wait>EYES_AHEAD)return [];const glow=started?Math.min(1,(EYES_AHEAD-wait)/3):.85;
 return r.lanes.flatMap(g=>Array.from({length:g.count},(_,i)=>({lane:g.lane,index:i,glow:glow*(.7+.3*hash(i*7+g.count)),u:(hash(i*3+1)-.5)*62,v:-22-Math.floor(i/3)*13-hash(i+20)*9})));
}
