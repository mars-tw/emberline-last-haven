import {describe,expect,it} from 'vitest';
import {advance,begin,drift,finish,newCampaign,retry,tick,VERSION,type Campaign} from '../src/campaign';
import {CRATE_PLAN,ICE_DAMAGE,ICE_PLAN,LANES,WAVE_DAMAGE,WAVE_PLAN,canFish,cratesLeft,crisisReward,fish,haul,haulSeconds,laneOf,waveIn} from '../src/crisis';
import {aboard,board,isAboard,setSeat} from '../src/roster';
import {FIRST_CAST} from '../src/people';
import {parse} from '../src/storage';
function at(segment:number,people:string[]=[],seats:Partial<Campaign['seats']>={}):Campaign{const c=newCampaign();c.screen='report';c.segment=segment-1;c.relay={0:'repair',1:'repair',2:'repair'};for(const id of people)board(c,id,'測試');for(const [s,id] of Object.entries(seats))setSeat(c,s as never,id!);advance(c);return c;}
const run=(c:Campaign,seconds:number,steer:number|((c:Campaign)=>number)=0)=>{for(let i=0;i<seconds*30&&c.screen==='play';i++)tick(c,1/30,typeof steer==='number'?steer:steer(c));};

describe('第二章：冰面裂開',()=>{
 it('任何時刻都留著至少一道沒有裂的冰',()=>{for(const n of ICE_PLAN)expect(new Set(ICE_PLAN.filter(q=>Math.abs(q.at-n.at)<2.6).map(q=>q.lane)).size).toBeLessThan(3);});
 it('放開方向還會滑，第一章不會',()=>{const ice=at(3),road=newCampaign();begin(road);run(ice,.5,1);run(road,.5,1);const a=ice.progress.x,b=road.progress.x;run(ice,.5);run(road,.5);expect(ice.progress.x-a).toBeGreaterThan(8);expect(road.progress.x-b).toBeCloseTo(0);});
 it('站在裂紋上會陷住受損，換一道就沒事；陷住時轉不動',()=>{
  const stay=at(3);stay.progress.spawn=99;run(stay,6.8);expect(stay.hull).toBe(100-ICE_DAMAGE);const x=stay.progress.x;run(stay,.5,1);expect(stay.progress.x).toBe(x);
  const move=at(3);move.progress.spawn=99;run(move,4);run(move,.9,1);run(move,2);expect(laneOf(move.progress.x)).toBe(2);expect(move.hull).toBe(100);
 });
 it('甩尾會把腳下的冰震裂',()=>{const c=at(3);run(c,8);const n=c.progress.cracks.filter(k=>k.self).length;for(const e of c.progress.enemies.slice(0,2))e.slot=c.progress.enemies.indexOf(e);c.progress.cooldown=0;expect(drift(c)).toBe(true);expect(c.progress.cracks.filter(k=>k.self).length).toBe(n+1);});
 it('車尾的人會被掃走，會繩索的人不會；搬運工讓車馬上脫困',()=>{
  const c=at(3,['gang'],{tail:'gang'});c.progress.spawn=99;run(c,6.8);expect(c.roster.gang.status).toBe('parted');expect(c.people).toBe(3);expect(c.seats.tail).toBeNull();
  const d=at(3,['tian'],{tail:'tian'});d.progress.spawn=99;run(d,6.8);expect(isAboard(d,'tian')).toBe(true);expect(d.progress.stuck).toBeGreaterThan(0);
  const e=at(3,['tubo'],{flank:'tubo'});e.progress.spawn=99;run(e,6.8);expect(e.progress.stuck).toBe(0);
 });
 it('撤退重來以後，損傷會變輕，不會卡死在同一段',()=>{const c=at(3);c.screen='stranded';retry(c);c.progress.spawn=99;run(c,6.8);expect(c.hull).toBe(60-(ICE_DAMAGE-2));for(let i=0;i<5;i++){c.screen='stranded';retry(c);}c.progress.spawn=99;run(c,6.8);expect(c.hull).toBe(59);});
 it('看到一隻就甩尾的人，重試兩次以內過得了冰河',()=>{
  const c=at(3);let tries=0;for(;tries<5&&c.screen!=='report';tries++){if(c.screen==='stranded')retry(c);for(let i=0;i<30*85&&c.screen==='play';i++){tick(c,1/30,0);if(c.progress.enemies.some(e=>e.slot>=0&&e.state!=='flung'))drift(c);}}
  expect(c.screen).toBe('report');expect(tries).toBeLessThanOrEqual(3);
 });
});

describe('第三章：漲潮',()=>{
 it('大浪前三秒有預告；待在右側受損，但攀車的會被沖走；左側沒事',()=>{
  const right=at(6);run(right,WAVE_PLAN[0]-1.5,1);expect(waveIn(right)).toBeGreaterThan(0);for(const [i,e] of right.progress.enemies.slice(0,2).entries())e.slot=i;const hull=right.hull,flung=right.progress.flung;run(right,1.6,1);expect(right.progress.flung).toBeGreaterThan(flung);expect(right.hull).toBeLessThanOrEqual(hull-WAVE_DAMAGE);
  const left=at(6);left.progress.spawn=99;run(left,WAVE_PLAN[0]+.2,-1);expect(left.hull).toBe(100);
 });
 it('潮水三次帶走補給；搬箱三秒，搬的時候守衛不開火；搬運工快一半',()=>{
  const c=at(7);c.progress.started=true;run(c,CRATE_PLAN[0]+.2);expect(c.progress.crates.filter(k=>k==='lost')).toHaveLength(1);
  const d=at(7);d.progress.started=true;run(d,6);expect(haul(d)).toBe(true);expect(haul(d)).toBe(false);d.progress.shots=[];run(d,2.5);expect(d.progress.shots).toHaveLength(0);run(d,.7);expect(cratesLeft(d)).toBe(2);run(d,CRATE_PLAN[0]-d.progress.time+.2);expect(d.progress.crates).not.toContain('lost');
  expect(haulSeconds(at(7,['haisheng'],{tail:'haisheng'}))).toBe(1.5);
 });
 it('搬上月台的箱子算進這一段的補給；繩索拉得回一箱',()=>{
  const c=at(7,['tian'],{tail:'tian'});c.progress.started=true;c.progress.crates=['saved','saved','lost'];expect(crisisReward(c)).toBe(4);expect(canFish(c)).toBe(true);fish(c);expect(crisisReward(c)).toBe(6);expect(canFish(c)).toBe(false);const s=c.supplies;finish(c);expect(c.supplies-s).toBeGreaterThanOrEqual(11);
 });
 it('第一章的公路和據點沒有冰、浪或潮水',()=>{const c=newCampaign();begin(c);run(c,30);expect(c.progress.cracks).toEqual([]);expect(c.progress.waveAt).toBe(-100);const d=at(1);d.progress.started=true;run(d,20);expect(d.progress.crates).toEqual([]);expect(haul(d)).toBe(false);});
});

/** 0.20.0 以前的存檔：沒有名冊欄位，只有同行人數。 */
function legacy(c:Campaign,version='0.20.0'){const o=JSON.parse(JSON.stringify(c));o.version=version;for(const k of ['roster','seats','cast','round','book','cooked','hints','talks','talkQueue','flags','ending','endings'])delete o[k];for(const k of ['stops','picked','lastMiss','vx','stuck','cracks','crisisNext','waveAt','crates','haul','weld','aim','aimCool','hold','used'])delete o.progress[k];return JSON.stringify(o);}
describe('舊存檔換成名冊',()=>{
 it('總人數、補給、段落與車體不變，換出來的名字都是走過的地方遇得到的人',()=>{
  for(const [segment,people,relay,screen] of [[0,3,{},'play'],[1,7,{},'play'],[2,9,{0:'rescue'},'report'],[4,12,{0:'rescue'},'play'],[5,8,{0:'repair',1:'repair'},'report'],[8,23,{0:'rescue',1:'rescue',2:'rescue'},'play']] as const){
   const c=newCampaign();c.screen=screen;c.segment=segment;c.people=people;c.supplies=17;c.hull=63;c.relay={...relay};const r=parse(legacy(c))!;expect(r).not.toBeNull();expect(r.version).toBe(VERSION);expect([r.people,r.supplies,r.segment,r.hull,r.screen]).toEqual([people,17,segment,63,screen]);
   expect(aboard(r).length).toBeLessThanOrEqual(people-3);if(people>3&&segment>0)expect(aboard(r).length).toBeGreaterThan(0);const reach=new Set(FIRST_CAST.slice(0,Math.floor(segment/3)+1).flat());for(const id of aboard(r))expect(reach.has(id)).toBe(true);
   for(const ch of Object.keys(relay))for(const id of FIRST_CAST[Number(ch)].slice(5,7))expect(isAboard(r,id)).toBe((relay as Record<string,string>)[ch]==='rescue');
   expect(parse(JSON.stringify(r))).toEqual(r);
  }
 });

 it('人數少於三人的舊檔補到三人，不當成損壞；接人以後照樣存得回來',()=>{
  const c=newCampaign();c.screen='play';c.segment=1;c.people=1;const r=parse(legacy(c,'0.11.4'))!;expect(r.people).toBe(3);board(r,'gang','');expect(parse(JSON.stringify(r))).not.toBeNull();
 });
 it('護航走到一半的舊檔：經過的不補，還沒到的人照樣會出現，接著玩得完',()=>{
  const c=newCampaign();begin(c);c.progress.time=25;const r=parse(legacy(c,'0.18.4'))!;expect(r.progress.stops.map(s=>s.id)).toEqual(['xia']);expect(r.progress.time).toBe(25);r.progress.flung=2;run(r,60);expect(['report','stranded']).toContain(r.screen);
 });
 it('0.21.0 的存檔原封不動讀進來，只換版本號',()=>{
  for(const segment of [0,3,6,7]){const c=segment?at(segment,['gang','mei'],{tail:'gang',stove:'mei'}):newCampaign();if(!segment)begin(c);run(c,12);c.version='0.21.0';const r=parse(JSON.stringify(c))!;expect(r).not.toBeNull();expect({...r,version:''}).toEqual({...JSON.parse(JSON.stringify(c)),version:''});expect(r.version).toBe(VERSION);}
 });
 it('舊的完結存檔看得到結局和每個人的下落',()=>{const c=newCampaign();c.screen='ending';c.segment=8;c.people=18;c.relay={0:'rescue',1:'rescue',2:'rescue'};const r=parse(legacy(c,'0.19.0'))!;expect(r.screen).toBe('ending');expect(r.ending).toBe('harbor');expect(Object.values(r.roster).some(e=>e.status==='arrived')).toBe(true);expect(r.people).toBe(18);});
 it('新版存檔缺欄位或名單對不上就視為損壞，不會默默補值',()=>{
  const c=newCampaign();begin(c);board(c,'gang','');expect(parse(JSON.stringify(c))).not.toBeNull();
  for(const mutate of [(o:any)=>delete o.roster,(o:any)=>delete o.progress.stops,(o:any)=>{o.roster.nobody=o.roster.gang;},(o:any)=>{o.seats.tail='xia';},(o:any)=>{o.people=3;},(o:any)=>{o.cast[0][1]=o.cast[0][0];},(o:any)=>{o.roster.gang.strain=9;},(o:any)=>{o.ending='relight';},(o:any)=>{o.flags.cheat=true;},(o:any)=>{o.progress.cracks=[{lane:5}];}]){const o=JSON.parse(JSON.stringify(c));mutate(o);expect(parse(JSON.stringify(o))).toBeNull();}
 });
});
