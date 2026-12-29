import {it,expect} from 'vitest';
import {newCampaign,begin,finish,chooseRelay,tick,layBait,VERSION} from '../src/campaign';
import {repairAccount,dispatchView,crewEffectView} from '../src/dispatch-view';
import {fatigueAfter,settle,assign} from '../src/journey';
import {lureState} from '../src/feedback';
import {parse} from '../src/storage';
it('migrates the immediately previous R5 version without losing the campaign',()=>{const c=newCampaign();c.version='0.11.0';c.crew.fatigue=[3,1,0];c.relay={'0':'rescue'};const restored=parse(JSON.stringify(c))!;expect(restored).toEqual({...c,version:VERSION});});
it.each([[4,69,18,0],[7,95,5,13],[7,100,0,18]])('chapter relay %s computes gain, loss, commit and saved credit', (segment,hull,repaired,stored)=>{
 const c=newCampaign();c.segment=segment;begin(c);finish(c);c.hull=hull;
 const before=structuredClone(c),text=repairAccount(c.hull),html=dispatchView(c,'repair');
 expect(html.split(text).length).toBe(2);expect(html).toContain(hull===100?'少 18％ 備用零件':`車體少修 ${repaired}％`);expect(html).not.toContain('另存 0');expect(html).not.toContain('100→100');expect(html).not.toContain('18％即修／備修');expect(html).toContain('選好了：工具箱');expect(html.match(/帶了會怎樣/g)).toHaveLength(2);expect(c).toEqual(before);
 if(hull<100)expect(html).toContain(`車體 ${hull}→${hull+repaired}％`);else expect(html).toContain('18％ 零件全部留著');
 expect(chooseRelay(c,'repair')).toBe(true);expect(c.hull).toBe(hull+repaired);expect(c.repairCredit).toBe(stored);expect(c.relayResults[String(Math.floor(segment/3))]).toEqual({before:hull,repaired,stored});
 const saved=parse(JSON.stringify(c))!;expect(saved.version).toBe(VERSION);expect(chooseRelay(saved,'rescue')).toBe(false);expect(saved).toEqual(c);
});
it('never calls a committed exit turning after bait expiration and survives reload',()=>{
 const c=newCampaign();c.segment=1;begin(c);layBait(c,'west');for(let i=0;i<245;i++)tick(c,.05);
 expect(c.progress.baitLeft).toBe(0);expect(c.progress.enemies.some(e=>e.exit)).toBe(true);expect(c.progress.enemies.filter(e=>e.exit).every(e=>['turning','diverted'].includes(lureState(c,e)))).toBe(true);
 const saved=parse(JSON.stringify(c))!;for(let i=0;i<140;i++)tick(saved,.05);expect(saved.progress.attracted).toBe(4);expect(saved.progress.divertedGroups).toEqual(['1:west']);
});
it.each([0,1,2,3])('fatigue %s forecast matches settlement and does not mutate preview',fatigue=>{
 const c=newCampaign();c.crew.fatigue=[fatigue,fatigue,fatigue];c.crew.rested=1;const before=structuredClone(c);
 const text=crewEffectView(c,{person:1,role:'watch'});expect(c).toEqual(before);expect(text).toContain('上一段有休息，扛得動護板');expect(text).toContain(fatigue?'安很會睡，一次能消 3 格':'本來就不累，躺著也好');
 assign(c.crew,'watch',1);const predicted=fatigueAfter(c.crew);expect(predicted).toEqual([Math.min(3,fatigue+1),Math.min(3,fatigue+1),Math.max(0,fatigue-3)]);
 for(const [i,name] of ['老席','熹','安'].entries())expect(text).toContain(`${name} ${fatigue}→${predicted[i]} 格`);
 settle(c.crew,0);expect(c.crew.fatigue).toEqual(predicted);settle(c.crew,0);expect(c.crew.fatigue).toEqual(predicted);expect(parse(JSON.stringify(c))!.crew.fatigue).toEqual(predicted);
});
