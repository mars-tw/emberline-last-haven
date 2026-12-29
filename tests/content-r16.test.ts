import {it,expect} from 'vitest';
import {newCampaign,begin,chooseRelay,finish,tick} from '../src/campaign';
import {nightControlText,crewCardView} from '../src/dispatch-view';
import {parse} from '../src/storage';

it.each([0,1,2,3])('no starting shield at grade%s never promises or claims a spent shield',level=>{
 const c=newCampaign();c.segment=2;c.screen='play';c.level=level;
 for(const choice of ['roof','window','brace'] as const)expect(nightControlText(c,choice)).not.toMatch(/用掉護板|護板用/);
 expect(nightControlText(c,'brace')).toContain(`沒有護板，車體 -${Math.max(3,7-level)}％`);
 expect(nightControlText(c,'roof')).toBe('擋車頂・2 補給，擋對邊車就沒事');
 c.progress.nightFeedback={age:.8,wave:1,threat:'roof',choice:'roof',beforeShield:0,afterShield:0,beforeHull:90,afterHull:90,outcome:'countered'};
 expect(nightControlText(c,'roof')).toContain('車沒事');expect(nightControlText(c,'roof')).not.toMatch(/用掉護板|護板用/);
});
it('spent wording survives reload only for a genuinely granted shield',()=>{
 const c=newCampaign();c.segment=2;begin(c);c.crew.rested=c.crew.plan.watch;c.crew.shield=0;
 expect(nightControlText(parse(JSON.stringify(c))!,'brace')).toContain('護板用過了');
 c.crew.rested=null;expect(nightControlText(c,'brace')).toContain('沒有護板');
});
it('decreasing forecast has two hollow unfilled change cells; increase stays striped',()=>{
 const c=newCampaign();c.crew.fatigue=[3,0,2];c.crew.plan={driver:0,watch:1,rest:2};
 const html=crewCardView(c,2),forecast=html.split('data-time="forecast"')[1];
 expect(forecast.match(/data-filled="true"/g)??[]).toHaveLength(0);
 expect(forecast.match(/data-change="true" data-direction="decrease"/g)).toHaveLength(2);
 expect(crewCardView(c,1)).toContain('data-change="true" data-direction="increase"');
});
it('central spawn and physical movement never cross into west/east lanes',()=>{
 const c=newCampaign();c.segment=1;begin(c);c.progress.started=true;c.progress.time=29.9;c.progress.defenseBatch=2;
 for(let i=0;i<100;i++)tick(c,.05);
 const group=c.progress.enemies.filter(e=>e.lane==='center');expect(group.length).toBeGreaterThan(0);
 for(const e of group){expect(e.x).toBeGreaterThanOrEqual(150);expect(e.x).toBeLessThanOrEqual(210);}
});
it.each([98,99,100])('rescue settles actual hull%s with correct capped extra',hull=>{
 const c=newCampaign();c.segment=4;begin(c);finish(c);expect(chooseRelay(c,'rescue')).toBe(true);
 c.segment=5;c.screen='play';c.hull=hull-8;c.people=5;finish(c);
 expect(c.nightRepair?.base).toBe(8);expect(c.nightRepair?.extra).toBe(Math.min(2,100-hull));expect(c.hull).toBe(100);
 expect(parse(JSON.stringify(c))?.nightRepair).toEqual(c.nightRepair);
});
