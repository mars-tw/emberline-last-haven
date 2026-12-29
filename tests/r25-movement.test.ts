import {it,expect} from 'vitest';
import {attackFrame,fallPhase,BITE,SWIPE} from '../src/animation';
import {begin,newCampaign,drift} from '../src/campaign';
import {Foes} from '../src/foes';
import {parse} from '../src/storage';
import {stationView} from '../src/scene';
import atlas from '../src/enemy-atlas.json';

it('四種地面外觀每段八格，爬車和巨獸各有獨立動作',()=>{
 for(const [look,sheet] of Object.entries(atlas.frames)){
  const keys=look==='beast'?['run','attack']:look==='climber'?['attack','death','flung']:['walk','run','attack','death'];
  for(const key of keys){
   const cells=(sheet as Record<string,{0:number[][]}>)[key][0];
   expect(cells).toHaveLength(8);
   expect(new Set(cells.map(q=>q.slice(0,4).join(','))).size).toBe(8);
   for(const [,,w,h,x,y,l,t,r,b,lit] of cells){
    expect(x>0&&x<w&&y>0&&y<=h).toBe(true);
    if(lit)expect([l,r].every(v=>v>0&&v<w)&&[t,b].every(v=>v>0&&v<h)).toBe(true);
   }
  }
 }
});
it('攻擊與倒下在每次更新間隔 50 毫秒時都能播完，不會播回第一格',()=>{
 for(const latched of [false,true]){
  const {duration,impact}=latched?BITE:SWIPE;
  const frames=new Set<number>(),fall=new Set<number>();
  for(let i=0;i*0.05<duration;i++){
   const t=i*.05;
   const f=attackFrame(t,latched);
   frames.add(f);fall.add(Math.floor(fallPhase(t,latched)*8));
   expect(f>=2).toBe(t>=impact);
  }
  expect([...frames]).toEqual([0,1,2,3,4,5,6,7]);
  expect([...fall]).toEqual([...frames]);
 }
});
it('守點同一時刻重畫不閃回走路，關掉額外動態仍有步伐',()=>{
 const c=newCampaign();begin(c);c.segment=1;c.reduced=true;
 const e=c.progress.enemies[0]={type:'runner',id:3,x:100,y:32,hp:3,state:'walk',slot:-1,age:0,hit:false,attracted:false};
 const f=new Foes(),view=stationView(0,390,844,120);
 f.update(c,view,null,0);e.y+=55;
 const moved=f.update(c,view,null,.05)[0],same=f.update(c,view,null,.05)[0];
 expect(moved.clip).toBe('run');expect(same).toEqual(moved);
});
it('2.1.2 存檔保留補給、整備和同行者，甩落時仍認得原本的車側',()=>{
 const c=newCampaign();begin(c);c.version='0.21.2';c.level=2;c.supplies=17;
 c.progress.enemies=[{type:'runner',id:1,x:212,y:350,hp:2,state:'attack',slot:1,age:.1,hit:false,attracted:false}];
 const restored=parse(JSON.stringify(c))!;
 expect([restored.version,restored.supplies,restored.level,restored.people]).toEqual(['0.23.0',17,2,c.people]);
 expect(drift(restored)).toBe(true);
 expect(parse(JSON.stringify(restored))?.progress.enemies[0]).toMatchObject({state:'flung',slot:-1,fallSlot:1});
});
