import {expect,it} from 'vitest';
import {begin,drift,newCampaign,tick,type Campaign} from '../src/campaign';
import {ambushView,ambushWeight,liveThrow,roadAlert,validAmbush,wheelGrip} from '../src/ambush';
import {parse} from '../src/storage';

// 第一題走實際發車節拍。其餘對準單一敵人的視窗，固定 50 ms 一幀。
function road(previous=0){
 const c=newCampaign();
 begin(c);
 c.progress.serial=previous;
 tick(c,.05);
 return c;
}
function drive(c:Campaign,n:number,steer=0){
 for(let i=0;i<n;i++)tick(c,.05,steer);
}

it('發車先撲車頂，再抓輪胎。轉向變慢，兩隻一起甩只領一次補給，馬上恢復轉向',()=>{
 const c=road(),p=c.progress;
 drive(c,38);
 expect(roadAlert(p)).toContain('車頂');
 drive(c,57);
 const [a,b]=p.enemies;
 expect([a.ambush,b.ambush]).toEqual(['roof','tire']);
 expect(a.slot).toBeGreaterThanOrEqual(0);expect(b.slot).toBeGreaterThanOrEqual(0);
 expect(a.slot).not.toBe(b.slot);
 expect(roadAlert(p)).toContain('輪胎');
 expect(ambushWeight(a)).not.toBe(ambushWeight(b));
 const x=p.x;
 tick(c,.05,1);
 expect(p.x-x).toBeCloseTo(155*.05*.62);
 const before=c.supplies;
 expect(drift(c)).toBe(true);
 expect(drift(c)).toBe(false);
 expect([p.flung,c.supplies,wheelGrip(p)]).toEqual([2,before+1,1]);
 expect(parse(JSON.stringify(c))?.progress.enemies.map(e=>e.fallSlot)).toEqual([a.fallSlot,b.fallSlot]);
});

it('車頂那隻蹲下後鎖定位置，轉開能躲過；沒抓到車就不扣血',()=>{
 const c=road(),p=c.progress,e=p.enemies[0];
 drive(c,21);
 expect(ambushView(e,p)).toMatchObject({clip:'crouch',targetX:180});
 drive(c,20,1);
 expect(e.slot).toBe(-1);expect(e.hit).toBe(true);expect(c.hull).toBe(100);
 expect(roadAlert(p)).toBe('');
});

it('擋路的撞上車才扣 3%，第一輪不多咬一口，能用甩尾反擊',()=>{
 const c=road(3),p=c.progress,e=p.enemies[0];
 expect(ambushView(e,p)).toMatchObject({look:'shambler2',targetX:180});
 expect(roadAlert(p)).toContain('堵');
 drive(c,39);
 expect(c.hull).toBe(100);
 drive(c,7);
 expect(c.hull).toBe(97);
 expect(drift(c)).toBe(true);
 expect(e.state).toBe('flung');
});

it('出手前擊倒投手就能阻止，石頭離手後即使倒下仍會飛，途中存讀檔只結算一次',()=>{
 const c=road(4),p=c.progress,e=p.enemies[0];
 expect(e.ambush).toBe('throw');expect(roadAlert(p)).toContain('石頭');
 const early=structuredClone(c);
 early.progress.enemies[0].hp=1;
 drive(early,41);
 expect(early.hull).toBe(100);
 drive(c,23);
 const v=ambushView(e,p)!;
 expect(v.rock!.t).toBeGreaterThan(0);expect(v.rock!.t).toBeLessThan(1);
 expect(v.rock!.x).toBeGreaterThan(e.x);expect(v.rock!.x).toBeLessThan(p.x);
 expect(v.rock!.y).toBeLessThan(e.y);expect(c.hull).toBe(100);
 const resume=parse(JSON.stringify(c))!;
 expect(ambushView(resume.progress.enemies[0],resume.progress)).toEqual(v);
 drive(resume,13);
 const fallen=resume.progress.enemies[0];
 expect(fallen.state).toBe('death');expect(liveThrow(resume.progress,fallen)).toBe(true);
 expect(resume.hull).toBe(100);
 drive(resume,18);
 expect(resume.hull).toBe(96);
 expect(liveThrow(resume.progress,fallen)).toBe(false);
});

it('換道能閃過路障和石頭。不中就不扣護板、車體或甩尾次數',()=>{
 for(const offset of [3,4]){
  const c=road(offset),p=c.progress;
  c.crew.shield=1;
  drive(c,16,-1);
  expect(roadAlert(p)).toBe('');
  drive(c,35);
  expect([c.crew.shield,c.hull,p.flung]).toEqual([1,100,0]);
 }
});

it('原本的追兵和守點不套用新規則。拒絕不存在的敵種、未來起手或少半份瞄準資料',()=>{
 const c=road(2),old=c.progress.enemies[0];
 expect(old.ambush).toBeUndefined();
 expect(validAmbush(old,c.progress.time,0)).toBe(true);
 const d=newCampaign();d.segment=1;begin(d);d.progress.started=true;tick(d,.05);
 expect(d.progress.enemies.length).toBeGreaterThan(0);
 expect(d.progress.enemies.every(e=>e.ambush===undefined)).toBe(true);
 const e=road(4).progress.enemies[0];
 expect(validAmbush(e,1,1)).toBe(false);
 expect(validAmbush({...e,ambush:'bad' as never},1,0)).toBe(false);
 expect(validAmbush({...e,startedAt:5},1,0)).toBe(false);
 expect(validAmbush({...e,lockedX:undefined},1,0)).toBe(false);
});
