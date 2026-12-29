/** 2.1.2（7）：守點不靠圈線看懂、光、聲音、夜車會動。舊版沒有這些模組，全部失敗。 */
import {describe,it,expect} from 'vitest';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {newCampaign,begin,tick,layBait,drift,ensureNight,inspect,seal,counter,actualThreat,modeFor,impact,retry,FIRST_WARNING,beastWave,callLight,type Campaign} from '../src/campaign';
import {parse} from '../src/storage';
import {nightControlText} from '../src/dispatch-view';
import {STATIONS,DAY,DUSK,NIGHT,ground,hatch,stationView} from '../src/scene';
import {Foes,lurking,LOOK_SECONDS,EYES_AHEAD} from '../src/foes';
import {campaignRaids} from '../src/campaign';
import {cues,holdoutAt,HOLDOUT_HIT,loops,mark,musicLevel,trackFor} from '../src/cues';
import {joint,JOINT_SECONDS} from '../src/carriage';
const at=(segment:number)=>{const c=newCampaign();c.segment=segment;begin(c);c.supplies=20;return c;},run=(c:Campaign,s:number,each?:(t:number)=>void)=>{for(let t=0;t<s;t+=.05){tick(c,.05);each?.(t);}};
const SIZES:[number,number][]=[[390,844],[375,667],[568,320],[600,300],[667,375],[844,390],[768,1024],[1024,768]];
const src=(f:string)=>readFileSync('src/'+f,'utf8');

describe('地上沒有圈、線、箭頭',()=>{
 it('畫面程式裡沒有描邊、虛線、畫圓、畫多邊形',()=>{for(const f of ['render.ts','carriage.ts','light.ts','foes.ts','scene.ts'])expect(src(f)).not.toMatch(/\.stroke\(|setLineDash|\.ellipse\(|\.arc\(|lineTo\(|strokeRect/);});
 it('整個專案沒有 SVG，教學也不再教人看線',()=>{const walk=(d:string):string[]=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);expect(walk('public').filter(f=>f.endsWith('.svg'))).toEqual([]);for(const f of readdirSync('src').filter(f=>f.endsWith('.ts')))expect(src(f)).not.toMatch(/虛線|紅圈|<svg/);});
});
describe('敵人自己講清楚要去哪裡',()=>{
 const view=stationView(0,390,844,120);
 it('從大門走到柵欄：越近越大、越往下，左右不會跑出場地',()=>{for(const [w,h] of SIZES)for(const ch of [0,1,2]){const v=stationView(ch,w,h,w>h?0:120),far=ground(v,180,30),near=ground(v,180,455);expect(near.y).toBeGreaterThan(far.y+h*.15);expect(near.scale).toBeGreaterThan(far.scale*1.5);for(const id of ['west','center','east'] as const){const p=hatch(v,id);expect(p.x).toBeGreaterThan(18);expect(p.x).toBeLessThan(w-18);expect(p.y).toBeGreaterThan(60);expect(p.y).toBeLessThan(h-40);}}});
 it('衝卡車的眼睛亮；放了餌先轉頭、眼睛暗下去，再往火光走',()=>{
  const c=at(1),f=new Foes();c.progress.started=true;let now=0;const step=(s:number)=>{let v=f.update(c,view,null,now);for(let t=0;t<s;t+=.05){tick(c,.05);now+=.05;v=f.update(c,view,null,now);}return v;};
  let v=step(4);expect(v).toHaveLength(4);for(const e of v){expect(e.intent).toBe('charge');expect(e.eyes).toBeGreaterThan(.5);}
  layBait(c,'west');v=step(.3);for(const e of v){expect(e.clip).toBe('look');expect(e.intent).toBe('lured');expect(e.eyes).toBeLessThan(.25);}
  const y=v.map(e=>e.y);v=step(LOOK_SECONDS+.6);for(const [i,e] of v.entries())expect(['walk','run']).toContain(e.clip);expect(v.map(e=>e.y).sort()).not.toEqual(y.sort());
  let sniffed=false;for(let i=0;i<14;i++){v=step(.5);sniffed||=v.some(e=>e.clip==='sniff');}expect(sniffed).toBe(true);v=step(3);expect(v.filter(e=>c.progress.enemies.find(q=>q.id===e.id)!.lane==='west').every(e=>e.x<195)).toBe(true);
 });
 it('先問問看：那一側抬頭聞，別側壓低身體盯著卡車，不花補給',()=>{const c=at(4),f=new Foes();c.progress.started=true;run(c,11);const before=JSON.stringify(c);f.update(c,view,null,0);const v=f.update(c,view,'east',.05),lane=(id:number)=>c.progress.enemies.find(e=>e.id===id)!.lane;expect(new Set(v.map(e=>lane(e.id))).size).toBe(2);for(const e of v.filter(e=>e.clip!=='hurt'))expect(e.clip).toBe(lane(e.id)==='east'?'sniff':'crouch');expect(JSON.stringify(c)).toBe(before);});
 it('撲上來以前一定先壓低身體',()=>{const c=at(1),f=new Foes(),seen=new Map<number,string[]>();c.progress.started=true;c.people=3;let now=0;for(let i=0;i<440;i++){tick(c,.05);c.hull=100;for(const e of c.progress.enemies)e.hp=99;now+=.05;for(const e of f.update(c,view,null,now)){const s=seen.get(e.id)??[];if(s.at(-1)!==e.clip)s.push(e.clip);seen.set(e.id,s);}}const hit=[...seen.values()].filter(s=>s.includes('attack'));expect(hit.length).toBeGreaterThan(0);for(const s of hit)expect(s.slice(0,s.indexOf('attack'))).toContain('crouch');});
 it('下一批來以前，那一側門口先亮起一樣多雙眼睛',()=>{const c=at(4),raids=campaignRaids(c);expect(lurking(raids,0,0,false)).toHaveLength(5);expect(new Set(lurking(raids,0,0,false).map(e=>e.lane))).toEqual(new Set(['east']));expect(lurking(raids,1,raids[1].at-EYES_AHEAD-1,true)).toEqual([]);const soon=lurking(raids,1,raids[1].at-1,true);expect(soon).toHaveLength(6);expect(soon.every(e=>e.lane==='center'&&e.glow>.6)).toBe(true);});
});
describe('橫放',()=>{it('右邊一排按鈕不會蓋住東側的餵食機',()=>{for(const [w,h,right] of [[568,320,144],[600,300,144],[667,375,144],[844,390,176]])for(const ch of [0,1,2]){const v=stationView(ch,w,h,0,right);expect(hatch(v,'east').x).toBeLessThanOrEqual(w-right+4);expect(hatch(v,'west').x).toBeGreaterThan(14);expect(v.ox).toBeLessThanOrEqual(.01);expect(v.ox+v.place.w*v.k).toBeGreaterThanOrEqual(w-.01);}});});
describe('三段的光不一樣',()=>{
 const lum=(m:{ambient:number[]})=>m.ambient[0]*.3+m.ambient[1]*.59+m.ambient[2]*.11;
 it('白天最亮、傍晚暗一截、夜裡最暗；三章的顏色也分得開',()=>{for(const i of [0,1,2]){expect(lum(DAY[i])).toBeGreaterThan(lum(DUSK[i])*1.35);expect(lum(DUSK[i])).toBeGreaterThan(lum(NIGHT[i])*1.5);}for(const set of [DAY,DUSK,NIGHT])expect(new Set(set.map(m=>(m.ambient[0]/m.ambient[2]).toFixed(1))).size).toBe(3);});
 it('每個場地都有畫好的燈，燈在畫面裡',()=>{for(const s of STATIONS)for(const p of [s.tall,s.wide]){expect(existsSync('public/art/'+p.art)).toBe(true);expect(p.lamps.length).toBeGreaterThanOrEqual(5);expect(p.lamps.length).toBeLessThanOrEqual(7);}});
});
describe('聲音聽得出方位和遠近，畫面也有一樣的',()=>{
 const near={window:0,roof:0},pan=(c:Campaign,name:string)=>loops(c,near).filter(l=>l.name===name);
 it('西側的在左耳、東側的在右耳，越近越大聲、越清楚',()=>{const c=at(1);c.progress.started=true;run(c,1);const far=pan(c,'horde')[0];expect(far.pan).toBeLessThan(-.6);run(c,8);const close=pan(c,'horde')[0];expect(close.gain).toBeGreaterThan(far.gain);expect(close.far!).toBeLessThan(far.far!);});
 it('被引開的往旁邊走，聲音跟著變小變悶',()=>{const c=at(1);layBait(c,'west');const heard:number[]=[];run(c,17,()=>{const away=c.progress.enemies.filter(e=>e.exit&&e.escapedAt===undefined);if(away.length===4)heard.push(pan(c,'horde').find(l=>l.pan===-1)!.gain);});expect(heard.length).toBeGreaterThan(10);expect(heard.at(-1)!).toBeLessThan(heard[0]*.7);});
 it('下一批還沒到，那一側先有低低的喘氣聲',()=>{const c=at(1);expect(pan(c,'lurk')[0].pan).toBeLessThan(0);c.progress.started=true;run(c,10);expect(pan(c,'lurk')[0].pan).toBeGreaterThan(0);});
 it('夜車：窗戶在左邊敲，車頂在正上方拖',()=>{const c=at(2);expect(loops(c,{window:.8,roof:0}).find(l=>l.name==='glass')!.pan).toBeLessThan(-.7);expect(Math.abs(loops(c,{window:0,roof:.8}).find(l=>l.name==='roofdrag')!.pan!)).toBeLessThan(.2);});
 it('放餌、甩尾、被撞、撐不住，各有自己的聲音',()=>{const c=at(1);let m=mark(c);layBait(c,'east');tick(c,.05);expect(cues(m,c).map(q=>q.name)).toEqual(expect.arrayContaining(['bucket','ignite','howl']));m=mark(c);impact(c,10);expect(cues(m,c).map(q=>q.name)).toContain('crash');const r=at(0);r.progress.enemies=[0,1].map(i=>({id:i+1,x:180,y:350,hp:9,state:'attack' as const,age:0,slot:i,type:'runner' as const,hit:true,attracted:false}));m=mark(r);drift(r);expect(cues(m,r).map(q=>q.name)).toContain('skid');m=mark(r);r.screen='stranded';expect(cues(m,r)[0].name).toBe('crash');m=mark(r);retry(r);expect(cues(m,r)[0].name).toBe('ignition');});
 it('五首配樂各在自己的地方，聽方位的時候讓路',()=>{expect([0,1,2].map(s=>trackFor(at(s)))).toEqual(['convoy','holdout','nightwatch']);const c=at(0);c.screen='report';expect(trackFor(c)).toBe('title');c.screen='ending';expect(trackFor(c)).toBe('lighthouse');const n=at(2),calm=musicLevel(n,false);n.progress.started=true;expect(musicLevel(n,false)).toBeLessThan(calm);expect(musicLevel(n,true)).toBeLessThan(.5);});
 it('守點那首壓過來的一下，對準最後一批進門',()=>{for(const s of [1,4,7]){const c=at(s);c.progress.started=true;c.progress.time=campaignRaids(c)[2].at;expect(holdoutAt(c)).toBe(HOLDOUT_HIT);}});
 it('聲音程式不用振盪器合成；跟著靜音鍵；清單裡每個檔都在',()=>{const s=src('sound.ts');expect(s+src('main.ts')).not.toContain('createOscillator');expect(s).toContain("session.type='ambient'");const map=JSON.parse(readFileSync('src/sound-map.json','utf8'));for(const e of Object.values(map) as any[])for(const f of e.files)expect(existsSync('public/audio/'+f)).toBe(true);});
});
describe('夜車',()=>{
 it('車輪壓過接縫有節奏，兩下一組',()=>{expect(joint(0)).toBeCloseTo(1);expect(joint(.22)).toBeGreaterThan(.6);expect(joint(.8)).toBe(0);expect(joint(JOINT_SECONDS*3+.01)).toBeGreaterThan(.9);});
 it('第一波不會叫人乾等九十幾秒',()=>{for(const s of [2,5,8]){const c=at(s);ensureNight(c);inspect(c,'passenger-breathing');inspect(c,'window-silhouette');expect(seal(c,actualThreat(c))).toBe(true);expect(c.progress.warning).toBeGreaterThanOrEqual(6);expect(c.progress.warning).toBeLessThanOrEqual(FIRST_WARNING+2);expect(counter(c,'brace')).toBe(true);}expect(modeFor(8)).toBe('train');});
});
describe('抵達燈塔前最後一夜',()=>{
 const last=(hull=100)=>{const c=at(8);c.talkQueue=[];c.hull=hull;ensureNight(c);inspect(c,'passenger-breathing');inspect(c,'window-silhouette');seal(c,actualThreat(c));return c;};
 const settle=(c:Campaign)=>{while(c.progress.nightFeedback&&c.progress.nightFeedback.age<1.5&&c.screen==='play')tick(c,.05);};
 it('三波以後大傢伙先撞窗、再上車頂；兩次都擋對，叫燈塔照過來才算到站',()=>{
  const c=last();for(let w=1;w<=3;w++){expect(beastWave(c)).toBe(false);counter(c,actualThreat(c));settle(c);}expect(c.screen).toBe('play');expect(beastWave(c)).toBe(true);expect([c.progress.wave,actualThreat(c)]).toEqual([4,'window']);counter(c,'window');settle(c);expect(actualThreat(c)).toBe('roof');counter(c,'roof');settle(c);
  expect(c.progress.dawn).toBe(0);expect(counter(c,'brace')).toBe(false);expect(parse(JSON.stringify(c))!.progress.dawn).toBe(0);const s=c.supplies;expect(callLight(c)).toBe(true);expect(c.supplies).toBe(s);expect(callLight(c)).toBe(false);run(c,5);expect(c.screen).toBe('report');expect(c.progress.countered).toBe(5);expect(c.lastReport).toContain('五波擋下 5 波');
 });
 it('都沒按也走得完：燈塔會自己照過來，剩一口氣的車不會倒在門口',()=>{const c=last(60);run(c,140);expect(c.screen).toBe('report');const d=last(100);for(let w=1;w<=5;w++){counter(d,actualThreat(d));settle(d);}d.hull=3;run(d,20);expect(d.screen).toBe('report');expect(d.hull).toBeGreaterThan(0);});
 it('大傢伙撞得比較重，按鈕上寫的跟實際扣的一樣',()=>{const c=last();c.crew.shield=0;c.repairCredit=0;for(let w=1;w<=3;w++){counter(c,actualThreat(c));settle(c);}const says=Number(nightControlText(c,'brace').match(/車體 -(\d+)％/)![1]),before=c.hull;counter(c,'brace');expect(before-c.hull).toBe(says);expect(says).toBe(10);});
 it('前兩章的夜車還是三波',()=>{for(const s of [2,5]){const c=at(s);c.talkQueue=[];ensureNight(c);inspect(c,'passenger-breathing');inspect(c,'window-silhouette');seal(c,actualThreat(c));for(let w=1;w<=3;w++){counter(c,actualThreat(c));settle(c);}expect(c.screen).toBe('report');}});
});
