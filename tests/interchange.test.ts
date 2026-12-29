import {expect,it} from 'vitest';
import {newCampaign,begin,retry,inspect,seal,chooseRelay,counterCost,counter,type Campaign} from '../src/campaign';
import {boardTrain,canBoard,outfit,trainGearHint} from '../src/boarding';
import {nightControlParts} from '../src/dispatch-view';
import {miss,board} from '../src/roster';
import {rollCall,radioChat,seatHistory} from '../src/passengers';
import {parse} from '../src/storage';
import {iceAdvice,tickRoad} from '../src/crisis';
import {routeAt} from '../src/roads';
import {currentTalk,answer} from '../src/talks';

function station(){
 const c=newCampaign();c.screen='report';c.segment=1;
 expect(canBoard(c)).toBe(false);
 chooseRelay(c,'rescue');return c;
}
function depart(c:Campaign){
 for(let n=0;n<4&&currentTalk(c);n++)answer(c,-1);
 inspect(c,'passenger-breathing');inspect(c,'window-silhouette');expect(seal(c,'window')).toBe(true);
}
it('用掉護網後的回饋和下次費用分開，舊檔不重發',()=>{
 const c=station();
 expect(boardTrain(c,'direct','net')).toBe(true);
 depart(c);
 const before=c.supplies;
 expect(nightControlParts(c,'roof').cost).toContain('這次免費');
 expect(counter(c,'roof')).toBe(true);
 const saved=parse(JSON.stringify(c))!;
 expect(saved.supplies).toBe(before);
 expect(nightControlParts(saved,'roof').cost).toBe('・已用護網');
 expect(trainGearHint(saved)).toBe('護網已用掉，下次要 2 補給');
 saved.progress.nightFeedback!.age=1.51;
 expect(trainGearHint(saved)).toBe('');
 expect(nightControlParts(saved,'roof').cost).toBe('・2 補給');
 expect(counter(saved,'roof')).toBe(true);
 expect(saved.supplies).toBe(before-2);
 expect(nightControlParts(saved,'roof').cost).toBe('・2 補給');
});
it('電台求救者和繞道救回的人會出現在點名，正常上車不冒充繞道',()=>{
 const c=station();
 miss(c,'qing');
 expect(rollCall(c)).toContain('阿慶');
 expect(seatHistory(c)).toBe('還沒接到阿慶');
 const direct=structuredClone(c);
 board(direct,'qing','回應電台');
 expect(seatHistory(direct)).toBe('');
 c.detours={1:{state:'done',person:'qing'}};
 board(c,'qing','繞道救回');miss(c,'tian');
 expect(rollCall(c)).toContain('阿慶，這邊');
 expect(rollCall(c)).toContain('田叔沒上車');
 expect(seatHistory(c)).toBe('還沒接到田叔。繞道接回阿慶');
 c.roster.qing.status='arrived';
 expect(seatHistory(c)).toContain('繞道接回阿慶');
});
it('先挑一箱再綁車。護網僅擋第一次，讀回不重領，警鈴只多五秒',()=>{
 const net=station(),bell=structuredClone(net);
 expect(canBoard(net)).toBe(true);
 expect(boardTrain(net,'direct','net')).toBe(true);
 expect(boardTrain(net,'direct','bell')).toBe(false);
 expect(boardTrain(bell,'direct','bell')).toBe(true);
 depart(net);depart(bell);expect(bell.progress.warning-net.progress.warning).toBe(5);
 expect(outfit(bell)).toContain('警鈴');
 const supplies=net.supplies;
 expect(counterCost(net,'roof')).toBe(0);expect(counter(net,'roof')).toBe(true);
 expect(net.supplies).toBe(supplies);expect(counterCost(net,'roof')).toBe(2);
 expect(outfit(parse(JSON.stringify(net))!)).toContain('已用掉');
 net.screen='stranded';net.hull=0;expect(retry(net)).toBe(true);expect(counterCost(net,'roof')).toBe(2);
 bell.screen='stranded';bell.hull=0;expect(retry(bell)).toBe(true);expect(bell.progress.used.bell).toBe(1);
 net.progress.used.bell=1;expect(parse(JSON.stringify(net))).toBeNull();
});
it('繞道和登車一次確認，沒有額外扣款或重複換車',()=>{
 const c=station();miss(c,'tian');
 const before=c.supplies;expect(boardTrain(c,'detour','bell')).toBe(true);
 expect(c.segment).toBe(2);expect(c.supplies).toBe(before-1);
 expect(c.detours?.[2]?.person).toBe('tian');
 expect(boardTrain(c,'detour','net')).toBe(false);expect(c.supplies).toBe(before-1);
});
it('阿剛和田叔分流。讀檔後找得到漏接者，接回後不再報失',()=>{
 const c=newCampaign();begin(c);board(c,'gang','上車');miss(c,'tian');
 c.progress.picked={id:'gang',at:26};c.progress.time=29;
 expect(radioChat(c)).toContain('膠帶');c.progress.time=32;expect(radioChat(c)).toContain('老席');
 const saved=parse(JSON.stringify(c))!;expect(rollCall(saved)).toContain('田叔');
 expect(seatHistory(saved)).toContain('田叔');
 saved.segment=1;saved.detours={1:{state:'done',person:'tian'}};board(saved,'tian','繞道接回');
 expect(seatHistory(saved)).toBe('繞道接回田叔');expect(rollCall(saved)).toContain('這邊');
 const other=newCampaign();board(other,'tian','上車');miss(other,'gang');expect(rollCall(other)).toContain('扳手');
});
it('路段由里程決定，冰河兩車道同時裂開只提示剩下那側，搶修能早點脫困',()=>{
 const c=newCampaign();begin(c);
 expect([0,16,32].map(t=>{c.progress.time=t;return routeAt(c).id})).toEqual(['city','mountain','tunnel']);
 c.segment=6;expect(routeAt(c).id).toBe('coast');c.segment=3;expect(routeAt(c).id).toBe('snow');
 const p=c.progress;p.time=16.6;p.crisisNext=2;p.used.retry=2;tickRoad(c,.05);
 expect(iceAdvice(c)).toContain('往左邊');p.time=19.25;tickRoad(c,.05);
 expect(p.stuck).toBe(.45);expect(iceAdvice(c)).toContain('前輪');
 p.stuck=0;p.time=28;p.x=270;
 p.cracks=[0,1,2].map(lane=>({lane,at:28,warn:lane===2?1.4:2.6,self:lane===2,open:false}));
 expect(iceAdvice(c)).toContain('先往中間');
});
