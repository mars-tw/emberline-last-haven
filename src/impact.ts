import type {Campaign,Segment} from './campaign';

import {ambushWeight} from './ambush';
/** 以遊戲真正結算的數量觸發。新段落、讀檔和揮空都不會製造命中。 */
export class Impact {
 private segment?:Segment;
 private kills=0;
 private thrown=0;
 private until=0;
 private at=-2000;
 private force=0;
 frozen(now:number){return now<this.until;}
 sample(c:Campaign,now:number){
  const p=c.progress;
  const jump=p!==this.segment||c.screen!=='play'||c.reduced;
  const thrown=p.flung-this.thrown,kills=p.kills-this.kills;
  this.segment=p;this.thrown=p.flung;this.kills=p.kills;
  if(jump){this.force=0;this.until=0;return;}
  if(thrown>0||kills>0){
   const mass=p.enemies.reduce((n,e)=>n+(e.state==='flung'&&e.age<.1?ambushWeight(e):0),0)||thrown;
   this.force=thrown?Math.min(1,.4+mass*.15):Math.min(.6,.26+kills*.09);
   this.at=now;
   this.until=now+(thrown?Math.min(120,40+20*mass):Math.min(48,20+8*kills));
  }
 }
 strength(now:number){
  const age=Math.max(0,now-this.at);
  return this.force*Math.max(0,1-age/210)**2;
 }
}
