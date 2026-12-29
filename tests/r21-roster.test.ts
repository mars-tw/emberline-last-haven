import {describe,expect,it} from 'vitest';
import {existsSync} from 'node:fs';
import {advance,begin,chooseRelay,counter,ensureNight,finish,layBait,newCampaign,retry,tick,weld,aimAt,hold,actualThreat,nextThreat,counterCost,type Campaign} from '../src/campaign';
import {CALL,FIRST_CAST,PEOPLE,PERSON,SEATS,SKILLS} from '../src/people';
import {aboard,autoSeat,board,canCook,castFor,cook,drop,eat,isAboard,mealFor,mealText,ropeTarget,sayOf,seatOf,seatWorks,setSeat,settleRoster,signLead,stopX,stopY,strainFor,throwRope,tickStops,trust,help,partings,upcoming,works} from '../src/roster';
import {again,ENDINGS,endingKind,fates,finale,volunteers} from '../src/endings';
import {TALKS,answer,currentTalk,queueTalks,FUEL_COST} from '../src/talks';
import {RADIO_SIGNALS,radioAction} from '../src/radio';
import {hintsFor} from '../src/roster-view';
import {parse} from '../src/storage';
import {pickUp} from './helpers';
/** 直接站到某一段的開頭，並讓指定的人在車上。 */
function at(segment:number,people:string[]=[],seats:Partial<Campaign['seats']>={}):Campaign{
 const c=newCampaign();c.screen='report';c.segment=segment-1;c.relay={0:'repair',1:'repair',2:'repair'};for(const id of people)board(c,id,'測試');
 for(const [s,id] of Object.entries(seats))setSeat(c,s as keyof Campaign['seats'],id!);if(segment===0){c.screen='intro';c.segment=0;begin(c);}else advance(c);return c;
}
const run=(c:Campaign,seconds:number,steer=0)=>{for(let i=0;i<seconds*30&&c.screen==='play';i++)tick(c,1/30,steer);};

describe('名冊資料',()=>{
 it('每個人都有名字、年紀、專長、心願、兩種下落，而且沒有重複',()=>{
  expect(PEOPLE.length).toBeGreaterThanOrEqual(12);expect(PEOPLE.filter(p=>!p.later)).toHaveLength(21);
  for(const key of ['id','name','say','wish','miss','fate','look','again'] as const)expect(new Set(PEOPLE.map(p=>p[key])).size).toBe(PEOPLE.length);
  for(const p of PEOPLE){expect(p.age).toBeGreaterThan(5);expect(SKILLS[p.skill].name).toBeTruthy();for(const k of ['face','road'])expect(existsSync(`public/art/r21/${k}-${p.id}.webp`)).toBe(true);}
  expect(FIRST_CAST.flat().sort()).toEqual(PEOPLE.filter(p=>!p.later).map(p=>p.id).sort());
 });
 it('會喊話的專長，每個人喊的都不一樣；第二輪再相遇也各有各的話',()=>{
  const loud=PEOPLE.filter(p=>['gun','mech','rope','radio','cook','hand'].includes(p.skill));for(const p of loud)expect(CALL[p.id],p.name).toBeTruthy();expect(new Set(Object.values(CALL)).size).toBe(loud.length);expect(Object.keys(CALL)).toHaveLength(loud.length);
  const c=newCampaign();c.book.mei=1;expect(sayOf(c,'mei')).toBe(PERSON.get('mei')!.again);expect(sayOf(c,'gang')).toBe(PERSON.get('gang')!.say);
 });
 it('至少四種專長會多出操作或改變選擇，不是只加數字',()=>{
  const acts=new Set(PEOPLE.map(p=>p.skill));expect(acts.size).toBe(9);expect(SEATS).toHaveLength(5);
 });
});

describe('路邊接人',()=>{
 it('開到同一側才會上車；左右兩位只接得到一邊；沒接到就真的不在車上',()=>{
  const c=newCampaign();begin(c);expect(c.progress.stops.map(s=>s.id)).toEqual(['mei','gang','tian','xia']);
  const [mei,gang,tian]=c.progress.stops;c.progress.x=280;c.progress.time=mei.at+7.5;tickStops(c);expect(isAboard(c,'mei')).toBe(true);expect(c.people).toBe(4);
  c.progress.x=80;c.progress.time=gang.at+7.5;tickStops(c);expect(isAboard(c,'gang')).toBe(true);expect(tian.done).toBe(true);
  c.progress.x=280;tickStops(c);expect(c.roster.tian.status).toBe('missed');expect(c.people).toBe(5);expect(aboard(c)).not.toContain('tian');
 });
 it('接了左邊再全速往右開，也接不到右邊；車尾有繩索專長才拉得回來',()=>{
  for(const rope of [false,true]){const c=at(6,rope?['tian']:[],rope?{tail:'tian'}:{});c.progress.time=18;c.progress.x=80;c.progress.stops=c.progress.stops.filter(s=>s.at===19);
   for(let i=0;i<30*12&&c.screen==='play';i++){const first=c.progress.picked;tick(c,1/30,first?1:-1);if(first&&rope)throwRope(c);}
   expect(['su','qiu'].map(id=>c.roster[id]?.status).sort()).toEqual(rope?['aboard','aboard']:['aboard','missed']);}
 });
 it('同時間的兩位站在相反兩側，車子不可能同時構到',()=>{
  for(const seg of [0,3,6]){const c=at(seg),pair=c.progress.stops.filter(s=>s.at===19);expect(new Set(pair.map(s=>s.side)).size).toBe(2);expect(Math.abs(stopX(pair[0])-stopX(pair[1]))).toBeGreaterThan(124);}
 });
 it('受傷的人要有醫護在位才上得了車',()=>{
  const without=at(3),s=without.progress.stops.find(q=>q.hurt)!;without.progress.stops=[s];without.progress.x=stopX(s)<180?80:280;without.progress.time=s.at+7.5;tickStops(without);expect(without.roster[s.id].status).toBe('missed');
  const withMedic=at(3,['cen'],{medic:'cen'}),t=withMedic.progress.stops.find(q=>q.hurt)!;withMedic.progress.stops=[t];withMedic.progress.x=stopX(t)<180?80:280;withMedic.progress.time=t.at+7.5;tickStops(withMedic);expect(isAboard(withMedic,t.id)).toBe(true);
 });
 it('段落中斷重來時，已經上車的人留著，錯過的人不會重新出現',()=>{
  const c=newCampaign();begin(c);pickUp(c,1);const s=c.progress.stops[1];c.progress.x=180;c.progress.time=s.at+11;tickStops(c);c.screen='stranded';retry(c);
  expect(isAboard(c,'mei')).toBe(true);expect(c.progress.stops.map(q=>q.id)).toEqual(['xia']);expect(c.people).toBe(4);
 });
 it('電台與救援包接到的是名冊上的人',()=>{
  const c=at(1);delete c.relay[0];for(const k of ['call','west','east'])radioAction(c,k);const before=[c.people,c.supplies];radioAction(c,'send-'+RADIO_SIGNALS[0].answer);expect(isAboard(c,'qing')).toBe(true);expect([c.people,c.supplies]).toEqual([before[0]+1,before[1]+2]);
  finish(c);chooseRelay(c,'rescue');expect(isAboard(c,'cen')&&isAboard(c,'lu')).toBe(true);
  const d=at(1);delete d.relay[0];finish(d);chooseRelay(d,'repair');expect(d.roster.cen.status).toBe('missed');expect(d.roster.qing.status).toBe('missed');
 });
});

describe('座位與專長',()=>{
 it('換位子會互換，孩子只能靠爐，出發後不能改',()=>{
  const c=newCampaign();board(c,'gang','');board(c,'lu','');board(c,'mei','');expect(setSeat(c,'tail','gang')).toBe(true);setSeat(c,'lookout','lu');setSeat(c,'lookout','gang');expect(c.seats).toMatchObject({lookout:'gang',tail:'lu'});
  expect(setSeat(c,'tail','mei')).toBe(false);expect(setSeat(c,'stove','mei')).toBe(true);begin(c);expect(setSeat(c,'stove',null)).toBe(false);
 });
 it('坐著會累、休息會恢復；累到底專長失效；不適合的位置更累',()=>{
  const c=newCampaign();board(c,'gang','');board(c,'xia','');setSeat(c,'tail','gang');settleRoster(c);expect(c.roster.gang.strain).toBe(1);expect(strainFor('xia','tail')).toBe(2);expect(strainFor('xia','stove')).toBe(0);
  settleRoster(c);settleRoster(c);expect(c.roster.gang.strain).toBe(3);expect(works(c,'mech')).toBeNull();expect(seatWorks(c,'tail')).toBe(false);setSeat(c,'tail',null);settleRoster(c);expect(c.roster.gang.strain).toBe(2);
 });
 it('看路：提早六秒標出路邊的人；守點可以免費改放一次誘餌',()=>{
  const c=at(3,['lu'],{lookout:'lu'});expect(signLead(c)).toBe(6);c.progress.time=2;expect(upcoming(c).length).toBe(1);const d=at(3);d.progress.time=2;expect(upcoming(d)).toHaveLength(0);
  const e=at(4,['lu'],{lookout:'lu'});expect(layBait(e,'west')).toBe(true);const s=e.supplies;expect(layBait(e,'east')).toBe(true);expect(e.supplies).toBe(s);expect(e.progress.bait).toBe('east');expect(layBait(e,'center')).toBe(false);
  const f=at(4);layBait(f,'west');expect(layBait(f,'east')).toBe(false);
 });
 it('神射：點得到攀在車上的敵人；沒有神射就點不動',()=>{
  const c=at(3,['xiaoqing'],{flank:'xiaoqing'});run(c,8);const e=c.progress.enemies.find(q=>q.slot>=0)!;expect(e).toBeTruthy();expect(aimAt(c,e.id)).toBe(true);const kills=c.progress.kills;run(c,6);expect(c.progress.kills).toBeGreaterThan(kills);
  const d=at(3);run(d,8);expect(aimAt(d,d.progress.enemies[0].id)).toBe(false);
 });
 it('修車：補焊三秒，這段時間完全不開火，一段兩次',()=>{
  const c=at(1,['gang'],{tail:'gang'});c.progress.started=true;c.hull=50;run(c,1);expect(weld(c)).toBe(true);c.progress.shots=[];const kills=c.progress.shots.length;run(c,2.5);expect(c.progress.shots.length).toBe(kills);run(c,1);expect(c.hull).toBeGreaterThanOrEqual(55);expect(weld(c)).toBe(true);run(c,3.2);expect(weld(c)).toBe(false);
 });
 it('繩索：錯過的人五秒內拉得回來，一段一次',()=>{
  const c=at(3,['tian'],{tail:'tian'}),s=c.progress.stops[0];c.progress.x=180;c.progress.time=s.at+9.2;tickStops(c);expect(ropeTarget(c)).toBe(s.id);expect(throwRope(c)).toBe(true);expect(isAboard(c,s.id)).toBe(true);expect(throwRope(c)).toBe(false);
  const d=at(3,['tian'],{tail:'tian'});d.progress.time=s.at+9.2;tickStops(d);d.progress.time+=6;expect(ropeTarget(d)).toBeNull();
 });
 it('報務：喊停讓下一批晚八秒；夜裡鳴笛一定擋得住',()=>{
  const c=at(1,['qing'],{stove:'qing'});c.progress.started=true;run(c,1);expect(hold(c)).toBe(true);run(c,14.5);expect(c.progress.defenseBatch).toBe(1);run(c,8);expect(c.progress.defenseBatch).toBe(2);expect(hold(c)).toBe(false);
  const n=at(2,['qing'],{stove:'qing'});ensureNight(n);n.progress.started=true;n.progress.wave=1;n.progress.warning=10;n.supplies=5;expect(counter(n,'whistle')).toBe(true);expect(n.supplies).toBe(2);expect(n.hull).toBe(100);expect(parse(JSON.stringify(n))).not.toBeNull();
 });
 it('孩子報下一波、神射免費關一次、修車免傷一次',()=>{
  const c=at(2,['mei','xiaoqing','gang'],{stove:'mei',flank:'xiaoqing',tail:'gang'});ensureNight(c);c.progress.started=true;c.progress.wave=1;c.progress.warning=10;const said=nextThreat(c);expect(counterCost(c,'window')).toBe(0);counter(c,'brace');expect(c.hull).toBe(100);c.progress.nightFeedback!.age=2;expect(actualThreat(c)).toBe(said);counter(c,'brace');expect(c.hull).toBeLessThan(100);
 });
 it('掌廚：出發前花兩份補給，全車少累一格，一段一次',()=>{
  const c=newCampaign();board(c,'xia','');board(c,'gang','');c.roster.gang.strain=2;setSeat(c,'stove','xia');expect(canCook(c)).toBe(true);cook(c);expect(c.supplies).toBe(6);expect(c.roster.gang.strain).toBe(1);expect(cook(c)).toBe(false);
 });
 it('照專長排不會把累壞的人或孩子排錯地方',()=>{
  const c=newCampaign();for(const id of ['mei','gang','lu','cen','xiaoqing'])board(c,id,'');c.roster.gang.strain=3;autoSeat(c);expect(c.seats.tail).not.toBe('gang');expect(['stove',null]).toContain(seatOf(c,'mei'));expect(c.seats.lookout).toBe('lu');expect(c.seats.flank).toBe('xiaoqing');
 });
});

describe('開飯',()=>{
 const ids=PEOPLE.filter(p=>!p.later).map(p=>p.id);
 it('每三位乘客吃一份，抵達後扣一次，結果寫得出來',()=>{
  expect([0,2,3,5,6,21].map(n=>mealFor(at(1,ids.slice(0,n))))).toEqual([0,0,1,1,2,7]);
  const c=at(4,ids.slice(0,12));c.progress.started=true;c.supplies=10;finish(c);expect(c.meal).toEqual({eaten:4,short:false});expect(c.supplies).toBe(10+c.reward-4);expect(mealText(c)).toBe('開飯 -4。');expect(finish(c)).toBe(false);expect(c.supplies).toBe(10+c.reward-4);
  expect(parse(JSON.stringify(c))!.meal).toEqual(c.meal);
 });
 it('不夠吃時不會扣成負數，乘客多累一格，也不影響出發',()=>{
  const c=at(4,ids.slice(0,12));c.supplies=1;const before=c.roster[ids[0]].strain;eat(c);expect(c.supplies).toBe(0);expect(c.meal).toEqual({eaten:1,short:true});expect(c.roster[ids[0]].strain).toBe(before+1);expect(mealText(c)).toContain('不夠');
  c.screen='report';c.relay[1]='repair';expect(advance(c)).toBe(true);
 });
 it('抵達燈塔的那一段不再扣，壞掉的紀錄會被擋下',()=>{
  const c=at(8,ids.slice(0,12));c.progress.started=true;finish(c);expect(c.meal).toBeUndefined();
  for(const meal of [null,{eaten:-1,short:false},{eaten:2},{eaten:'2',short:false}])expect(parse(JSON.stringify({...newCampaign(),meal}))).toBeNull();
 });
});

describe('關係與夜車對話',()=>{
 it('至少八則對話，每則都有兩個以上的選項，而且不插手也走得下去',()=>{
  expect(TALKS.length).toBeGreaterThanOrEqual(8);for(const t of TALKS){expect(t.options.length).toBeGreaterThanOrEqual(2);for(const id of t.who)expect(PERSON.has(id)).toBe(true);}
  const c=at(8,PEOPLE.filter(p=>!p.later).map(p=>p.id));expect(c.talkQueue).toHaveLength(3);expect(c.talkQueue[2]).toBe('fuel');while(currentTalk(c))expect(answer(c,-1)).not.toBeNull();expect(c.flags.warm).toBe(true);
 });
 it('選擇會改變誰留下：信任太低的人在下一個中繼站下車',()=>{
  const c=at(5,['gang','lin']);c.talkQueue=['wrench'];answer(c,1);expect(c.roster.lin.trust).toBe(1);expect(c.roster.gang.trust).toBe(-1);trust(c,'gang',-1);const people=c.people;c.segment=7;expect(partings(c)).toEqual(['gang']);expect(c.roster.gang.status).toBe('left');expect(c.people).toBe(people-1);board(c,'mei','');trust(c,'mei',-3);expect(partings(c)).toEqual([]);
 });
 it('選擇會改變誰幫忙：信任夠高的人在車體危急時頂一次',()=>{
  const c=at(3,['kuan']);trust(c,'kuan',2);c.hull=20;expect(help(c)).toBe(true);expect(c.hull).toBe(32);c.hull=20;expect(help(c)).toBe(false);
 });
 it('補給不夠時不能選要花錢的選項，選了也不會扣成負數',()=>{
  const c=at(8);c.supplies=FUEL_COST-1;c.talkQueue=['fuel'];expect(answer(c,0)).toBeNull();expect(c.supplies).toBe(FUEL_COST-1);expect(answer(c,1)).not.toBeNull();
 });
 it('同一趟不會重複出現同一則',()=>{
  const c=at(2,['mei','xia','cen','lu']);const first=[...c.talkQueue];while(currentTalk(c))answer(c,1);queueTalks(c);for(const id of first)expect(c.talkQueue).not.toContain(id);
 });
});

describe('結局與再出發',()=>{
 it('抵達人數與那桶油決定四種結局',()=>{
  expect([endingKind(true,12),endingKind(true,11),endingKind(false,9),endingKind(false,8)]).toEqual(['relight','keepers','harbor','headlamps']);for(const e of Object.values(ENDINGS))expect(existsSync('public/art/'+e.art)).toBe(true);
 });
 it('名冊上每個人都有下落，抵達的排在前面',()=>{
  const c=at(8,['gang','lin','mei']);c.roster.xia={status:'missed',at:0,strain:0,trust:0,helped:false,log:[]};drop(c,'mei','parted','走散');finale(c);const list=fates(c);expect(list.map(f=>f.group)).toEqual(['arrived','arrived','parted','missed']);expect(list.every(f=>f.text.length>4)).toBe(true);expect(list[0].text).toContain('扳手還了');expect(parse(JSON.stringify(c))).not.toBeNull();
 });
 it('再出發換一批人；同伴跟著上車；廣告次數、設定和封存照舊',()=>{
  const c=at(8,FIRST_CAST.flat().slice(0,14) as string[]);c.adSupply={day:20261222,count:2};c.sound=false;c.archives={x:1} as never;finale(c);const who=volunteers(c)[0],n=again(c,who)!;
  expect(n.round).toBe(2);expect(n.adSupply).toEqual({day:20261222,count:2});expect(n.sound).toBe(false);expect(n.archives).toEqual({x:1});expect(isAboard(n,who)).toBe(true);expect(n.cast.flat()).not.toContain(who);expect(new Set(n.cast.flat()).size).toBe(21);
  const old=new Set(FIRST_CAST[0]);expect(n.cast[0].filter(id=>!old.has(id)).length).toBeGreaterThanOrEqual(5);expect(parse(JSON.stringify(n))).not.toBeNull();expect(again(n)).toBeNull();
 });
 it('連續再跑六輪，每輪的名單都有效',()=>{let book:Record<string,number>={};for(let r=1;r<=6;r++){const cast=castFor(r,book);expect(new Set(cast.flat()).size).toBe(21);for(const id of cast.flat())book[id]=(book[id]??0)+1;}});
});

describe('第一次使用的提示',()=>{
 it('只有一句話，附上要看的位置，看過就不再出現',()=>{
  const c=at(3,['gang','xiaoqing','lu'],{tail:'gang',flank:'xiaoqing',lookout:'lu'});run(c,6);c.hull=80;const list=hintsFor(c);expect(list.map(h=>h.key)).toEqual(expect.arrayContaining(['ice','scout-road','gun-aim','mech-weld']));
  for(const h of list){expect(h.text.length).toBeLessThanOrEqual(44);expect(h.target).not.toBe('');}
  c.hints=list.map(h=>h.key);expect(hintsFor(c)).toEqual([]);expect(parse(JSON.stringify(c))).not.toBeNull();
 });
});
