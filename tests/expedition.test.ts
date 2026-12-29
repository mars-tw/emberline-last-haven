import {it,expect} from 'vitest';
import {newCampaign,begin,finish,advance,chooseRelay,type Campaign} from '../src/campaign';
import {board,seatWorks,setSeat} from '../src/roster';
import {parse} from '../src/storage';
import {act,atStation,condition,isSick,summary,validExpedition,view} from '../src/expedition';
import {stories} from '../src/expedition-stories';

const restore=(c:Campaign)=>parse(JSON.stringify(c))!;
function station(...ids:string[]){
 const c=newCampaign();begin(c);
 for(const id of ids)board(c,id,'上車。');
 finish(c);c.expedition={seed:42,visits:[]};
 return c;
}
function choose(c:Campaign,index:number){
 const a=view(c)!.actions[index];expect(a.disabled).toBe(false);
 expect(act(c,a.id)).toBe(true);
 return a;
}
function fever(){
 const c=station('tian','gang');
 atStation(c);choose(c,0);choose(c,1);
 return c;
}

it('64 個獨立場景都有兩個不同決定，至少一個選擇有後續消息和效果',()=>{
 expect(stories.length).toBe(64);
 for(const key of ['id','title','line'] as const)expect(new Set(stories.map(e=>e[key])).size).toBe(stories.length);
 for(const e of stories){
  const [a,b]=e.offers;
  expect([a[0]!==b[0],a[1]!==b[1],a[4]!==b[4],!!(a[5]||b[5])],e.title).toEqual([true,true,true,true]);
  for(const action of e.offers)expect(!!action[6]).toBe(!!action[5]);
 }
});

it('0.22.0 回來不扣款，點開和讀檔不重抽。撤回不丟原本所得，舊按鈕不能領第二次',()=>{
 const old=station();delete old.expedition;old.version='0.22.0';
 const c=restore(old);expect(c.supplies).toBe(old.supplies);expect(c.expedition).toBeUndefined();
 expect(atStation(c)).toBe(true);expect(view(c)!.person).toBeNull();
 const loaded=restore(c);expect(atStation(loaded)).toBe(false);expect(view(loaded)).toEqual(view(c));
 const button=choose(loaded,0),balance=loaded.supplies;
 expect(act(loaded,button.id)).toBe(false);
 const retreat=choose(loaded,0),back=restore(loaded);
 expect(act(back,retreat.id)).toBe(false);expect(back.supplies).toBe(balance);
 expect(back.people).toBe(3);expect(view(back)!.phase).toBe('done');
});

it('三站互助接到兩次回音，守點先選箱，交情能換照護，工具在下一站只送一次',()=>{
 const c=station('tian','gang');c.hull=60;
 atStation(c);expect(view(c)!.title).toBe('車輪底下的婚戒');
 choose(c,0);expect(condition(c,'tian')).toContain('阿剛');
 expect(c.roster.tian.trust).toBe(1);expect(view(c)!.actions[1].hint).toContain('30％');
 choose(c,1);expect(c.hull).toBe(50);expect(isSick(c,'tian')).toBe(true);
 const loaded=restore(c),before=loaded.supplies;
 choose(loaded,1);expect(loaded.supplies).toBe(before);expect(loaded.roster.gang.strain).toBe(1);
 expect(isSick(loaded,'tian')).toBe(false);
 advance(loaded);finish(loaded);expect(atStation(loaded)).toBe(false);
 chooseRelay(loaded,'rescue');atStation(loaded);
 expect(view(loaded)!.detail).toContain('兩支千斤頂');
 const hull=loaded.hull,action=choose(loaded,0);
 expect(act(loaded,action.id)).toBe(false);expect(loaded.hull).toBe(hull+8);
 advance(loaded);finish(loaded);atStation(loaded);
 const card=stories.find(e=>e.title===view(loaded)!.title)!;
 choose(loaded,card.offers.findIndex(a=>a[1]==='aid'));
 expect(summary(loaded)).toMatchObject({chains:2,rescues:3,resolved:3});
 expect(validExpedition(loaded)).toBe(true);
});

it('發燒會停用座位，休息一段恢復。付費用的是車上補給，不能再付一次',()=>{
 const c=fever();setSeat(c,'tail','tian');
 expect(seatWorks(c,'tail')).toBe(false);
 const treated=restore(c),before=treated.supplies,care=choose(treated,0);
 expect(act(treated,care.id)).toBe(false);expect(treated.supplies).toBe(before-1);
 expect(seatWorks(treated,'tail')).toBe(true);
 advance(c);expect(seatWorks(c,'tail')).toBe(false);
 finish(c);expect(seatWorks(c,'tail')).toBe(true);
});

it('離隊前先警告。下車清掉座位與人數，孩子不會自行下車',()=>{
 const c=station('tian');atStation(c);c.roster.tian.trust=-1;setSeat(c,'tail','tian');
 expect(view(c)!.actions[1].hint).toContain('田叔會下車');
 choose(c,1);expect(c.people).toBe(3);expect(c.seats.tail).toBeNull();expect(c.roster.tian.status).toBe('left');
 expect(summary(restore(c)).departed).toBe(1);
 const kid=station('mei');atStation(kid);kid.roster.mei.trust=-1;choose(kid,1);
 expect(kid.roster.mei.status).toBe('aboard');
});

it('保留餌錢，車體滿時不虛報修理量，深入成功重開後不能重領',()=>{
 const c=station();c.expedition!.seed=0;c.supplies=1;atStation(c);
 expect(view(c)!.actions[0].disabled).toBe(true);
 expect(act(c,view(c)!.actions[0].id)).toBe(false);
 choose(c,1);const push=choose(c,1);
 const back=restore(c);expect(back.supplies).toBe(3);
 expect(summary(back).explored).toBe(1);expect(act(back,push.id)).toBe(false);
 expect(view(back)!.body).not.toContain('車體 +');
});

it('直接開走可略過，不強迫選擇。拒絕壞檔、未上車者、重複站點與變造的獎勵',()=>{
 const c=station();atStation(c);advance(c);expect(c.expedition!.visits).toHaveLength(0);
 const f=fever();const s=f.expedition!.visits[0];
 for(const changed of [{id:'<b>'},{who:'mo'},{at:8},{pick:9},{hullChange:500},{out:'more'},{pick:undefined}]){
  const bad=structuredClone(f);bad.expedition!.visits=[{...s,...changed}] as any;
  expect(restore(bad)).toBeNull();
 }
 f.expedition!.visits.push(s);expect(validExpedition(f)).toBe(false);
});
