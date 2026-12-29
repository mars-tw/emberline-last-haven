import {it,expect} from 'vitest';
import {newCampaign,begin,advance,finish,assignCrew,inspect,seal,counter,actualThreat,upgrade,visibleResources,shieldSource,VERSION} from '../src/campaign';
import {freshCrew,driftSeconds,watchNumbers,fatigueAfter,type Role} from '../src/journey';
import {crewComparison,crewEffectView,dispatchView} from '../src/dispatch-view';
import {parse} from '../src/storage';

// 畫面不再攤公式，只說「為什麼」。這裡把說明裡提到的秒數加回平常的秒數，要等於畫面寫的結果。
// 不用正式的規則函式，數字對不上就是文字騙人。
const reasons=(html:string)=>[...html.matchAll(/data-why="(driver|watch|rest)">([^<]+)</g)].map(m=>{
 const sum=(pattern:RegExp)=>[...m[2].matchAll(pattern)].reduce((n,x)=>n+Number(x[1]),0);
 return {role:m[1],text:m[2],change:sum(/多(?:等)? ([\d.]+) 秒/g)-sum(/少(?:等)? ([\d.]+) 秒/g)};
});
const shown=(html:string)=>[/甩完等 ([\d.]+) 秒能再甩/,/提早 (\d+) 秒發現/,/疲勞少 (\d+) 格/].map(p=>Number(html.match(p)?.[1]??0));
const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
it('explains every number with reasons that add up across 6144 live roster states, including every role, fatigue, grade and rest source',()=>{
 let count=0;
 for(const [driver,watch,rest] of permutations)for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let d=0;d<4;d++)for(let level=0;level<4;level++)for(const rested of [null,0,1,2]){
  const c=newCampaign();c.level=level;c.crew={...freshCrew(),plan:{driver,watch,rest},fatigue:[a,b,d],rested,driftPenalty:999,warningPenalty:999};
  const html=crewEffectView(c),why=reasons(html),[drift,early,less]=shown(html);expect(why).toHaveLength(3);
  expect(drift).toBe(5.5+c.crew.fatigue[driver]*.75-(driver===1?.5:0));expect(5.5+why[0].change).toBe(drift);
  expect(early).toBe(Math.max(6,16+level*2-c.crew.fatigue[watch]*2)+(watch===0?2:0));expect(16+why[1].change).toBe(early);
  expect(c.crew.fatigue[rest]-less).toBe(Math.max(0,c.crew.fatigue[rest]-(rest===2?3:2)));expect(html).not.toMatch(/[×＝]|\d＋|＋\d/);
  expect(why[1].text.includes('扛得動護板')).toBe(rested===watch);
  expect(driftSeconds(c.crew)).toBe(drift);expect(watchNumbers(c.crew,level).seconds).toBe(early);expect(fatigueAfter(c.crew)[rest]).toBe(c.crew.fatigue[rest]-less);
  const comparison=reasons(crewComparison(c,watch,'rest'));expect(comparison).toHaveLength(6);
  expect(comparison.slice(0,3).map(e=>e.role).sort()).toEqual(['driver','rest','watch']);count++;
 }
 expect(count).toBe(6144);
});
it('R12 regression: driver 7.75 is 5.5 plus 2.25 for being tired, never the watcher numbers',()=>{
 const c=newCampaign();c.level=1;c.crew.plan={driver:0,watch:2,rest:1};c.crew.fatigue=[3,0,2];
 const html=crewComparison(c,1,'watch');expect(reasons(html).filter(e=>e.role==='driver').map(e=>e.text)).toEqual(['累了手慢，多等 2.25 秒。','累了手慢，多等 2.25 秒。']);expect(html.match(/甩完等 7\.75 秒/g)).toHaveLength(2);
});
it('current fatigue ignores stale history snapshots before preview, cancel, apply and save/reload',()=>{
 const c=newCampaign();c.screen='report';c.segment=4;c.relay['1']='passed';c.crew.fatigue=[3,0,2];c.crew.plan={driver:0,watch:2,rest:1};
 c.crew.history=[{segment:4,plan:{driver:0,watch:1,rest:2},fatigue:[3,3,0]}];
 const before=structuredClone(c);expect(dispatchView(c)).toContain('現在的疲勞：老席 3・熹 0・安 2');expect(dispatchView(c)).not.toContain('第5段 老席 3・熹 3・安 0');
 crewComparison(c,1,'watch');expect(c).toEqual(before);assignCrew(c,'watch',1);
 const saved=parse(JSON.stringify(c))!;expect(saved.crew).toEqual(c.crew);expect(dispatchView(saved)).toContain('現在的疲勞：老席 3・熹 0・安 2');
});
it('upgrade grade is not shield inventory: cost4 and repair15 never replenish a consumed shield',()=>{
 const c=newCampaign();c.screen='report';c.supplies=20;c.hull=80;c.crew.shield=0;c.crew.rested=1;
 expect(upgrade(c)).toBe(true);expect(visibleResources(c)).toEqual({level:1,people:3,supplies:16,hull:95,shield:0});
 expect(c.log.at(-1)).toBe('整備升到 1 級，花 4 補給。車體 80→95％，守衛火力 +1，守夜的人早 2 秒發現。');expect(shieldSource(c)).toContain('護板用過了');c.crew.shield=1;expect(shieldSource(c)).toContain('扛得動護板');c.crew.shield=0;c.crew.rested=2;expect(shieldSource(c)).toContain('上一段沒休息');
 expect(parse(JSON.stringify(c))!.crew.shield).toBe(0);
});
it.each(['roof','window'] as const)('%s: HUD and watcher use the same before/after transaction, then remain consumed across waves and reload',zone=>{
 const c=newCampaign();c.segment=1;begin(c);finish(c);c.relay['0']='rescue';c.crew.rested=1;c.crew.plan={driver:0,watch:1,rest:2};advance(c);
 inspect(c,'passenger-breathing');inspect(c,'window-silhouette');seal(c,actualThreat(c));
 if(actualThreat(c)!==zone){counter(c,actualThreat(c));c.progress.nightFeedback!.age=1.8;}
 const before=visibleResources(c);counter(c,'brace');expect(visibleResources(c)).toEqual(before);
 c.progress.nightFeedback!.age=.5;const after=visibleResources(c);expect(after.shield).toBe(0);expect(after.supplies).toBe(before.supplies);expect(after.hull).toBe(before.hull);
 c.progress.nightFeedback!.age=.9;expect(visibleResources(c)).toEqual(after);
 const saved=parse(JSON.stringify(c))!;expect(visibleResources(saved)).toEqual(after);expect(saved.crew.shield).toBe(0);
});
it('previous 0.13.1 saves retain all decisions, resources, fatigue and shields while migrating version',()=>{
 const c=newCampaign();c.version='0.13.1';c.crew.fatigue=[3,0,2];c.level=1;expect(parse(JSON.stringify(c))).toEqual({...c,version:VERSION});
});
