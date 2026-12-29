import {expect,it} from 'vitest';
import {advance,begin,campaignRaids,chooseRelay,drift,finish,newCampaign,retry,type Campaign} from '../src/campaign';
import {detourMeter,detourOffer,detourResult,warningTime} from '../src/detours';
import {detourHistory,detourView} from '../src/detour-view';
import {board,miss} from '../src/roster';
import {tickRoad} from '../src/crisis';
import {parse} from '../src/storage';

function afterRoad(){
 const c=newCampaign();begin(c);finish(c);return c;
}
const restore=(c:Campaign)=>parse(JSON.stringify(c))!;

it('八個轉場各有選擇，原路不扣款也不加壓。中繼站選箱在先，最後一站沒有岔路',()=>{
 const c=afterRoad(),titles=new Set<string>();
 while(c.segment<8){
  if(c.segment%3===1){
   expect(advance(c,'detour')).toBe(false);
   chooseRelay(c,'repair');
  }
  const before=JSON.stringify(c),q=detourOffer(c)!;
  titles.add(q.title);expect(detourView(c)).toContain(q.goal);
  expect(JSON.stringify(c)).toBe(before);
  const supplies=c.supplies;
  advance(c);expect(c.supplies).toBe(supplies);
  expect(detourMeter(c)).toBe('');
  expect(warningTime(c,16)).toBe(16);
  if(c.segment===1)expect(campaignRaids(c)[1].at).toBe(14);
  finish(c);
 }
 expect(titles.size).toBe(8);expect(detourOffer(c)).toBeNull();expect(advance(c,'detour')).toBe(false);
});

it('留盞燈先付一份並保留誘餌。提前兩秒迎戰，重讀、搶修與重複點擊不重扣，救回的人真的進名冊',()=>{
 const c=afterRoad();c.supplies=1;
 expect(detourView(c)).toContain('還得留 1 份放餌');expect(advance(c,'detour')).toBe(false);
 expect(c.supplies).toBe(1);
 c.supplies=9;expect(advance(c,'detour')).toBe(true);expect(advance(c,'detour')).toBe(false);
 expect(c.supplies).toBe(8);expect(campaignRaids(c)[1].at).toBe(12);
 const loaded=restore(c);expect(detourMeter(loaded)).toContain('小梅');
 loaded.screen='stranded';retry(loaded);
 expect(loaded.supplies).toBe(6);expect(loaded.detours![1].person).toBe('mei');
 loaded.progress.divertedGroups.push('1:west');expect(detourMeter(loaded)).toContain('1／1');
 finish(loaded);expect(loaded.roster.mei.status).toBe('aboard');expect(loaded.people).toBe(4);
 expect(finish(loaded)).toBe(false);expect(loaded.people).toBe(4);
 expect(detourHistory(restore(loaded))).toContain('小梅趕上了');
});

it('夜車反應時間縮短且有下限，失約不退費，工具箱留下的人不會被繞道接走',()=>{
 const c=afterRoad();advance(c);finish(c);chooseRelay(c,'repair');c.supplies=10;
 const person=detourOffer(c)!.person!;expect(['cen','lu']).not.toContain(person);
 advance(c,'detour');expect(c.supplies).toBe(9);
 expect(warningTime(c,16)).toBe(13);expect(warningTime(c,7)).toBe(6);
 c.progress.countered=1;finish(c);expect(c.supplies).toBe(12);
 expect(c.roster[person].status).toBe('missed');expect(detourResult(c)).toContain('沒等到');
 expect(detourOffer(c)!.person).not.toBe(person);
});

it('繩梯拖慢甩尾，浪打兩次真的會斷，搶回兩箱改變後車的回禮',()=>{
 const c=newCampaign();c.segment=5;begin(c);finish(c);
 miss(c,'mei');advance(c,'detour');
 c.progress.time=9;c.progress.x=290;tickRoad(c);
 c.progress.enemies.push({id:1,x:290,y:340,hp:4,state:'attack',age:0,slot:0,type:'runner',hit:false,attracted:false});
 expect(drift(c)).toBe(true);expect(c.progress.cooldown-c.progress.time).toBe(7.25);
 c.progress.time=20;tickRoad(c);expect(detourMeter(c)).toContain('繩子斷了');
 for(const stop of c.progress.stops){board(c,stop.id,'上車');stop.done=true;}
 finish(c);expect(c.detours![6].state).toBe('lost');
 expect(detourOffer(c)!.person).toBeNull();
 advance(c,'detour');c.progress.crates=['saved','lost','saved'];finish(c);
 expect(c.reward).toBe(5+4+4);
 expect(detourResult(c)).toContain('後車送來 4 補給');
});

it('匿名舊檔不會補扣，拒絕變造對象、尚未抵達的段號與不符進度的結果',()=>{
 const c=afterRoad();c.version='0.21.2';expect(restore(c).supplies).toBe(c.supplies);
 advance(c,'detour');const q=c.detours![1];
 q.person='<img>';expect(restore(c)).toBeNull();
 q.person='mei';q.state='done';expect(restore(c)).toBeNull();
 q.state='active';c.detours![8]=q;expect(restore(c)).toBeNull();
});
