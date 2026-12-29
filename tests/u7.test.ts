import {expect,it} from 'vitest';
import {begin,newCampaign,advance,actualThreat,inspect,seal,nightPresentation,counter,callLight,drift,tick,chooseRelay,layBait,upgrade,refitRetry,modeFor} from '../src/campaign';
import {autoSeat,stopX,board} from '../src/roster';
import {parse} from '../src/storage';
import {again,ENDINGS,finale} from '../src/endings';
import {currentTalk,answer,queueTalks} from '../src/talks';
import {stories} from '../src/expedition-stories';
import {view,act,atStation,summary} from '../src/expedition';
import {Impact} from '../src/impact';
import {detourResult} from '../src/detours';
import {guardTransitions} from '../src/touch';

it('四條原路仍能抵達，舊結局和新紀錄可以一起帶往下一趟',()=>{
 for(const [light,count,ending] of [[true,12,'relight'],[true,11,'keepers'],[false,9,'harbor'],[false,8,'headlamps']] as const){
  const c=newCampaign();c.segment=8;c.endings=['relay'];
  for(const id of c.cast.flat().slice(0,count))board(c,id,'出發');
  if(light)c.flags.light=true;
  finale(c);
  expect(c.ending).toBe(ending);
  expect(again(c)?.endings).toEqual(['relay',ending]);
 }
 expect(Object.keys(ENDINGS)).toHaveLength(5);
});
it('四隻同時甩落只停一次 120 毫秒，揮空、重開和減少動態不再停',()=>{
 const c=newCampaign();begin(c);const p=new Impact();
 p.sample(c,1000);expect(drift(c)).toBe(false);
 p.sample(c,1010);expect(p.frozen(1010)).toBe(false);
 c.progress.flung=4;p.sample(c,1020);p.sample(c,1050);
 expect(p.frozen(1139)).toBe(true);expect(p.frozen(1140)).toBe(false);
 const restored=new Impact();restored.sample(c,2000);expect(restored.frozen(2000)).toBe(false);
 c.reduced=true;c.progress.kills++;p.sample(c,3000);expect(p.strength(3000)).toBe(0);
});
it('合併搶修須有六份，不重扣，守點仍留三份並保留防撞墊',()=>{
 const c=newCampaign();begin(c);c.segment=1;c.screen='stranded';c.hull=0;c.supplies=5;c.adArmor=1;
 expect(refitRetry(c)).toBe(false);expect(c.supplies).toBe(5);c.supplies=6;
 expect(refitRetry(c)).toBe(true);expect(refitRetry(c)).toBe(false);
 expect([c.level,c.hull,c.supplies,c.adArmor,c.defenseRetries[0]]).toEqual([1,75,3,1,1]);
});
it('失約以整群離站計，不以單隻數量計',()=>{
 const c=newCampaign();c.segment=4;c.screen='report';c.progress.attracted=8;
 c.progress.divertedGroups=['1:west'];c.detours={4:{person:null,state:'lost'}};
 expect(detourResult(c)).toContain('還差 1 整群');
});
it('換頁卡住 700 毫秒，從呈現後才開始阻擋同位置連點',()=>{
 const saved=Object.getOwnPropertyDescriptors(globalThis);
 const frames:Function[]=[];let handler:Function=()=>{},page='report',now=0,blocked=0;
 class Target{isConnected=true;closest(){return this;}}
 class ElementProxy extends Target {}
 const install=(k:string,value:unknown)=>Object.defineProperty(globalThis,k,{value,configurable:true});
 try{
  install('Element',ElementProxy);install('requestAnimationFrame',(f:Function)=>frames.push(f));install('performance',{now:()=>now});
  guardTransitions({querySelector:(s:string)=>s==='#app'?{dataset:{screen:page}}:null,addEventListener:(_:string,f:Function)=>handler=f} as unknown as Document);
  const tap=(x:number)=>handler({target:new ElementProxy(),clientX:x,clientY:300,detail:1,preventDefault(){blocked++},stopImmediatePropagation(){}});
  tap(100);page='next';now=700;tap(100);frames.shift()!();now=716;frames.shift()!();now=1150;tap(100);
  expect(blocked).toBe(2);tap(200);expect(blocked).toBe(2);
 }finally{for(const k of ['Element','requestAnimationFrame','performance'])if(saved[k])Object.defineProperty(globalThis,k,saved[k]);else Reflect.deleteProperty(globalThis,k);}
});
it('固定一趟不看廣告，九段經正常操作走到接班結局，每段可讀檔',()=>{
 const c=newCampaign();begin(c);
 // 固定唯一的一次抽牌亂數，遊戲照常發牌。沒有改補給、戰鬥結果、波次或人物。
 const original=Math.random;
 const log=[];
 try{
  for(let i=0;i<9;i++){
   expect(c.segment).toBe(i);
   for(let f=0;f<7200&&c.screen==='play';f++){
    const p=c.progress;let dir=0;
    if(modeFor(i)==='convoy'){
     const stop=p.stops.find(s=>!s.done&&s.at<=p.time);
     const dx=(stop?stopX(stop):180)-p.x;dir=Math.abs(dx)<16?0:Math.sign(dx);
     if(p.cooldown<=p.time&&p.enemies.some(e=>e.slot>=0))drift(c);
    }else if(modeFor(i)==='defense'){
     if(p.baitCooldown<=0&&c.supplies>0){
      const lanes=['west','east','center'] as const;
      const lane=lanes.find(l=>p.enemies.some(e=>e.lane===l&&e.state==='walk'&&!e.exit));
      if(lane||!p.started)layBait(c,lane??'west');
     }
    }else if(!p.started){
     if(currentTalk(c)){answer(c,-1);continue;}
     inspect(c,'passenger-breathing');inspect(c,'window-silhouette');seal(c,'window');
    }else if(!nightPresentation(c)){
     if(p.dawn===0)callLight(c);
     else if(p.dawn===undefined&&f%65===0)counter(c,c.supplies>=4?actualThreat(c):'brace');
    }
    tick(c,.05,dir);
   }
   expect(c.screen,'第 '+(i+1)+' 段').toBe('report');
   if(i%3===1)chooseRelay(c,'rescue');
   if(i<8){
    if(i===0)Math.random=()=>42/0x100000000;
    atStation(c);Math.random=original;
    const v=view(c)!;const card=stories.find(e=>e.title===v.title)!;
    const best=v.actions.find((a,n)=>!a.disabled&&card.offers[n][1]==='aid')??v.actions.find(a=>!a.disabled);
    if(best){act(c,best.id);act(c,view(c)!.actions[0].id);}
    if(c.supplies>=9)upgrade(c);autoSeat(c);
   }
   expect(parse(JSON.stringify(c)), '抵達後讀檔 '+i).not.toBeNull();
   log.push({segment:i+1,supplies:c.supplies,hull:c.hull,people:c.people,refit:c.level});
   expect(advance(c)).toBe(true);
  }
  expect(c.adSupply.count).toBe(0);
  expect(c.ending).toBe('relay');
  const last=parse(JSON.stringify(c))!;
  expect(last.ending).toBe('relay');expect(again(last)?.round).toBe(2);
  console.log(JSON.stringify({log,ending:last.ending,ads:last.adSupply.count,stations:summary(last)}));
 }finally{Math.random=original;}
});
it('最後一夜搶修不會再次分油，舊隊列也不重扣或重複加信任',()=>{
 const c=newCampaign();c.segment=8;c.supplies=18;begin(c);
 while(currentTalk(c)&&currentTalk(c)?.id!=='fuel')answer(c,-1);
 expect(currentTalk(c)?.id).toBe('fuel');answer(c,0);
 expect(c.supplies).toBe(6);queueTalks(c);
 expect(c.talkQueue).not.toContain('fuel');
 c.talkQueue=['fuel'];answer(c,1);
 expect(c.supplies).toBe(6);expect(c.flags.warm).toBeUndefined();expect(c.flags.light).toBe(true);
});
it('替發燒者保留座位，實際按休息算，說明和名冊一致',async()=>{
 const {setSeat,seatWorks,settleRoster}=await import('../src/roster');
 const {swapNote}=await import('../src/roster-view');
 const c=newCampaign();begin(c);board(c,'tian','上車');c.screen='report';
 c.expedition={seed:42,visits:[{at:0,id:'bell',who:'tian',other:null,pick:0,out:'hit',hullChange:-6}]};
 const before={...c.seats};expect(setSeat(c,'tail','tian')).toBe(true);
 expect(swapNote(before,c,'tail','defense')).toContain('這一段休息');
 expect(advance(c)).toBe(true);c.roster.tian.strain=2;
 expect(seatWorks(c,'tail')).toBe(false);settleRoster(c);
 expect(c.roster.tian.strain).toBe(1);
});
