/** 這一刻該聽到什麼：只讀規則和畫面算好的狀態，回傳要持續的聲音和剛發生的聲音。先聽得到方位，再看得到。
 * pan：-1 左、1 右。far：0 在旁邊、1 很遠（變小、變悶）。 */
import {actualThreat,beastWave,modeFor,nightPresentation,campaignRaids,type Campaign} from './campaign';
import {onCoast,onFlood,onIce,waveIn} from './crisis';
import {EYES_AHEAD} from './foes';
import {stopX,upcoming} from './roster';
import type {Lane} from './journey';
export type Loop={name:string;gain:number;pan?:number;far?:number;rate?:number};
export type Cue={name:string;gain?:number;pan?:number;far?:number;rate?:number};
export type Track='title'|'convoy'|'holdout'|'nightwatch'|'lighthouse';
const PAN:Record<Lane,number>={west:-.85,center:0,east:.85};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function trackFor(c:Campaign):Track{if(c.screen==='ending')return 'lighthouse';if(c.screen!=='play')return 'title';return ({convoy:'convoy',defense:'holdout',train:'nightwatch'} as const)[modeFor(c.segment)];}
/** 守點那首在原曲 102 秒整個壓過來，對準最後一批進門。回傳現在該播到原曲第幾秒。 */
export const HOLDOUT_HIT=102;
export const holdoutAt=(c:Campaign)=>HOLDOUT_HIT-(campaignRaids(c).at(-1)?.at??30)+c.progress.time;
/** 配樂讓路：要聽方位的時候壓低。 */
export function musicLevel(c:Campaign,paused:boolean):number{if(paused)return .35;if(c.screen!=='play')return .8;const m=modeFor(c.segment);if(m==='train')return c.progress.started?.42:.55;if(m==='defense')return .5;return .55;}
export function loops(c:Campaign,near:{window:number;roof:number}):Loop[]{
 if(c.screen!=='play')return c.screen==='ending'?[{name:'waves',gain:.35}]:[{name:'wind',gain:.16},{name:'idle',gain:c.screen==='stranded'?0:.12}];
 const p=c.progress,m=modeFor(c.segment),out:Loop[]=[],ch=Math.floor(c.segment/3);
 if(m==='convoy'){
  out.push({name:'engine',gain:p.stuck>0?.55:.42,rate:p.stuck>0?1.18:1+Math.abs(p.vx)/1400},{name:ch===1?'snowwind':'wind',gain:.30});if(onCoast(c))out.push({name:'waves',gain:.40,pan:.6},{name:'rain',gain:.22});
  // 路邊有人：還沒看到，先從那一側聽到信號火在燒。
  for(const s of upcoming(c))out.push({name:'flare',gain:.34,pan:stopX(s)<180?-.9:.9,far:.7});for(const s of p.stops)if(!s.done&&p.time>=s.at){const y=(p.time-s.at)*52;out.push({name:'flare',gain:.42,pan:stopX(s)<180?-.8:.8,far:clamp(1-y/380,0,.7)});}
  for(const side of [0,1]){const on=p.enemies.filter(e=>e.slot>=0&&e.state==='attack'&&e.slot%2===side).length;if(on)out.push({name:'claw',gain:.30+.14*on,pan:side?.75:-.75});}
  const w=waveIn(c);if(w!==null)out.push({name:'surge',gain:.7*(1-clamp(w/5,0,1)),pan:.8,far:clamp(w/5,0,1)});
 }
 if(m==='defense'){
  out.push({name:ch===1?'snowwind':ch===2?'waves':'wind',gain:.30});if(onFlood(c))out.push({name:'rain',gain:.2});
  // 一側一團：越靠近卡車越大聲、越清楚；被引開的往旁邊走，慢慢聽不見。
  for(const lane of ['west','center','east'] as const){
   const live=p.enemies.filter(e=>(e.lane??'center')===lane&&e.escapedAt===undefined&&!['death','flung'].includes(e.state)),toward=live.filter(e=>!e.exit),away=live.filter(e=>!!e.exit);
   if(toward.length){const close=clamp(Math.max(...toward.map(e=>e.y))/440,0,1);out.push({name:'horde',gain:clamp(.12+.05*toward.length,0,.5)*(.4+close*.9),pan:PAN[lane]*(1-close*.45),far:1-close});}
   if(away.length){const gone=clamp(Math.min(...away.map(e=>Math.min(1,Math.abs(e.x-180)/230))),0,1);out.push({name:'horde',gain:.26*(1-gone),pan:away[0].exit==='west'?-1:1,far:.45+gone*.55,rate:.94});}
  }
  const next=campaignRaids(c)[p.defenseBatch],wait=next?p.started?next.at-p.time:0:99;if(next&&wait<=EYES_AHEAD)for(const g of next.lanes)out.push({name:'lurk',gain:p.started?.34*clamp((EYES_AHEAD-wait)/3,0,1):.3,pan:PAN[g.lane],far:.75});
  if(p.baitLeft>0)out.push({name:'fire',gain:.55*Math.min(1,p.baitLeft/2),pan:PAN[p.bait as Lane]*.8,far:.2});if(c.hull<60)out.push({name:'fire',gain:.16+.2*(1-c.hull/60)});
 }
 if(m==='train'){
  out.push({name:'rails',gain:.42},{name:ch===2?'waves':'cabinwind',gain:.22,pan:-.5},{name:'stove',gain:.14,pan:.7},{name:'sleep',gain:p.started?.10:.20,pan:-.35});
  if(beastWave(c)||p.dawn===0)out.push({name:'horde',gain:.55,pan:near.window>near.roof?-.8:0,far:.1,rate:.55});if(p.dawn)out.push({name:'waves',gain:.3,far:.3});
  if(near.window>.03)out.push({name:'glass',gain:.65*near.window,pan:-.9,far:1-near.window});if(near.roof>.03)out.push({name:'roofdrag',gain:.65*near.roof,pan:.05,far:1-near.roof});
 }
 return out;
}
/** 前後兩個時間點比一比，挑出剛剛發生的事。 */
export type Mark={key:string;hull:number;supplies:number;kills:number;flung:number;shot:number;dawn:number;batch:number;bait:string;picked:string;open:number;cracks:number;wave:number;waveAt:number;phase:string;level:number;screen:string;exitAt:number;crouch:number};
export const mark=(c:Campaign):Mark=>{const p=c.progress,e=nightPresentation(c);return {key:`${c.round}:${c.segment}:${p.used.retry??0}`,hull:c.hull,supplies:c.supplies,kills:p.kills,flung:p.flung,shot:p.shot,dawn:p.dawn??-1,batch:p.defenseBatch,bait:p.baitLeft>0?p.bait:'',picked:p.picked?.id??'',open:p.cracks.filter(k=>k.open).length,cracks:p.cracks.length,wave:p.wave,waveAt:p.waveAt,phase:e?.phase??'',level:c.level,screen:c.screen,exitAt:p.exitFeedback?.at??-1,crouch:p.enemies.filter(q=>q.state==='attack'&&q.slot<0).length};};
export function cues(a:Mark|null,c:Campaign):Cue[]{
 const b=mark(c),out:Cue[]=[];if(!a)return out;const p=c.progress,m=modeFor(c.segment),road=(x:number)=>clamp((x-180)/150,-1,1);
 if(a.screen!==b.screen){if(b.screen==='play')out.push(m==='train'?{name:'whistle',gain:.6,far:.5}:m==='convoy'?{name:'ignition',gain:.7}:{name:'gate',gain:.6,far:.5});if(b.screen==='stranded')out.push({name:'crash',gain:.9});if(b.screen==='report'&&m!=='train')out.push({name:'horn',gain:.45,far:.3});return out;}
 if(a.key!==b.key){out.push(m==='train'?{name:'whistle',gain:.6,far:.5}:m==='convoy'?{name:'ignition',gain:.7}:{name:'gate',gain:.6,far:.5});return out;}
 if(b.level>a.level)out.push({name:'wrench',gain:.6});if(c.screen!=='play')return out;
 if(b.shot>a.shot+.02){const t=p.enemies.find(e=>e.state==='hurt'||e.state==='walk');out.push({name:'shot',gain:.42,pan:t?road(t.x)*.4:0});}
 if(b.kills>a.kills){const e=p.enemies.find(q=>q.state==='death'&&q.age<.2);out.push({name:'fall',gain:.4,pan:e?road(e.x):0,far:.25});}
 if(b.kills>a.kills&&m==='defense')out.push({name:'body',gain:.36,pan:road(p.enemies.find(e=>e.state==='death'&&e.age<.1)?.x??180)});
 if(b.flung>a.flung)out.push({name:'skid',gain:.75},{name:'body',gain:.6,pan:-.5},{name:'body',gain:.5,pan:.5});
 if(b.picked&&b.picked!==a.picked)out.push({name:'climb',gain:.6});if(b.cracks>a.cracks)out.push({name:'icecreak',gain:.6,pan:road(90+90*(p.cracks.at(-1)?.lane??1))});if(b.open>a.open)out.push({name:'icebreak',gain:.8});if(b.waveAt!==a.waveAt)out.push({name:'wavehit',gain:.9,pan:.5});
 if(m==='defense'){if(b.bait&&b.bait!==a.bait)out.push({name:'bucket',gain:.7,pan:PAN[b.bait as Lane]*.8},{name:'ignite',gain:.6,pan:PAN[b.bait as Lane]*.8});if(b.batch>a.batch)for(const g of campaignRaids(c)[b.batch-1]?.lanes??[])out.push({name:'howl',gain:.6,pan:PAN[g.lane],far:.45});if(b.crouch>a.crouch)out.push({name:'lunge',gain:.6});}
 if(b.dawn>0&&a.dawn<=0)out.push({name:'whistle',gain:1},{name:'howl',gain:.9,rate:.55});
 if(m==='train'&&b.wave>a.wave&&b.wave>3)out.push({name:'howl',gain:.9,pan:b.wave===4?-.8:0,rate:.55});
 if(m==='train'){if(b.phase!==a.phase&&b.phase){const e=nightPresentation(c)!,pan=e.threat==='window'?-.85:0;if(b.phase==='selected')out.push(e.choice==='window'?{name:'shutter',gain:.7,pan:-.8}:e.choice==='roof'?{name:'chain',gain:.7}:e.choice==='whistle'?{name:'whistle',gain:.9}:{name:'climb',gain:.5});if(b.phase==='impact')out.push({name:e.threat==='window'?'glasshit':'roofhit',gain:e.outcome==='damaged'?.95:.6,pan});if(b.phase==='damaged')out.push({name:'howl',gain:.5,pan,far:.4});}}
 else if(b.hull<a.hull-.5)out.push({name:'crash',gain:clamp(.35+(a.hull-b.hull)/20,0,.9)});
 return out;
}
export const threatPan=(c:Campaign)=>modeFor(c.segment)==='train'?actualThreat(c)==='window'?-1:0:null;
export {onIce};
