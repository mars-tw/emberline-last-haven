/** 0.21.2 出貨前深度找錯修掉的問題。每一項舊版都會失敗。觸控、捲動和畫面的部分在 scripts/r23-touch.mjs。 */
import {describe,it,expect} from 'vitest';
import {readFileSync,readdirSync} from 'node:fs';
import {newCampaign,begin,finish,advance,chooseRelay,modeFor,tick,drift,retry,layBait,RETRY_BAIT,retryLabel,type Campaign} from '../src/campaign';
import {parse} from '../src/storage';
import {board} from '../src/roster';
import {rosterView} from '../src/roster-view';
import {baitForecast} from '../src/feedback';
import {relayReceipt} from '../src/dispatch-view';
import {backupCode,readBackup,plain} from '../src/backup';
import {Steering,sameButton,secondFinger} from '../src/touch';
import {nativeHtml} from '../native/payload.mjs';
const copy=(c:Campaign)=>JSON.parse(JSON.stringify(c));

describe('備份碼',()=>{
 it('壓過再解回來一字不差，貼上時多出空白和換行也讀得懂',async()=>{
  const c=newCampaign();for(const id of ['mei','gang','qing'])board(c,id,'在南岸公路上車。');const code=await backupCode(c);
  expect(code).toMatch(/^EMBER1\.[A-Za-z0-9+/=]+$/);expect(code.length).toBeLessThan(JSON.stringify(c).length);
  expect(JSON.parse((await readBackup(`\n ${code.slice(0,60)}\r\n${code.slice(60)}  `))!)).toEqual(copy(c));
 });
 it('直接貼原始文字或舊的備份檔內容也可以；被剪掉一段的備份碼會說讀不懂',async()=>{
  const text=JSON.stringify(newCampaign());expect(await readBackup(text)).toBe(text);const code=await backupCode(newCampaign());expect(await readBackup(code.slice(0,-40))).toBeNull();expect(await readBackup('EMBER1.亂寫')).toBeNull();
 });
 it('系統不會壓縮時給原本的文字，一樣接得回來',async()=>{
  const keep=globalThis.CompressionStream;(globalThis as any).CompressionStream=undefined;try{const c=newCampaign(),code=await backupCode(c);expect(parse(await readBackup(code))).toEqual(c);}finally{globalThis.CompressionStream=keep;}
 });
 it('解開來大得不合理的檔案直接退回，不會把記憶體吃光',async()=>{expect(await readBackup(await backupCode('0'.repeat(9_000_000)))).toBeNull();});
});

describe('別人給的備份檔',()=>{
 const evil='<img src=x onerror=alert(1)>';
 it('行車紀錄裡夾帶的網頁碼只會當文字顯示',()=>{
  const c=newCampaign();board(c,'mei','上車。');c.roster.mei.log=[evil];const html=rosterView(parse(JSON.stringify(c))!,'aboard','mei');expect(html).not.toContain('<img src=x');expect(html).toContain('&#60;img src=x');expect(plain(evil)).not.toContain('<');
 });
 it('只拿來顯示的欄位型別不對就清掉，不讓它混進畫面，也不必整份作廢',()=>{
  const c:any=newCampaign();c.segment=1;begin(c);finish(c);chooseRelay(c,'rescue');c.reward=evil;c.lastReport={html:evil};const r=parse(JSON.stringify(c))!;expect(r).not.toBeNull();expect(r.reward).toBe(0);expect(r.lastReport).toBe('');expect(relayReceipt(r)).not.toContain('onerror');
 });
});

describe('第二根手指',()=>{
 /** 只做出會用到的那一小塊瀏覽器：事件收發、最近的按鈕。 */
 function screen(){
  const on:Record<string,((e:any)=>void)[]>={},g=globalThis as any;class El{constructor(public id:string,public clicks=0){}isConnected=true;closest(){return this;}dispatchEvent(){this.clicks++;}}
  g.Element=El;g.HTMLButtonElement=class{};g.MouseEvent=class{constructor(public type:string,public init:object){}};secondFinger({addEventListener:(t:string,f:any)=>(on[t]??=[]).push(f),defaultView:null} as any);
  const fire=(type:string,e:any)=>{let stopped=false;for(const f of on[type]??[])f({pointerType:'touch',clientX:0,clientY:0,stopImmediatePropagation(){stopped=true;},preventDefault(){},...e});return stopped;};
  return {El,down:(id:number,target:any,isPrimary:boolean,t=0)=>fire('pointerdown',{pointerId:id,target,isPrimary,timeStamp:t}),up:(id:number,target:any,t=0,x=0)=>fire('pointerup',{pointerId:id,target,timeStamp:t,clientX:x}),click:(target:any,t=0)=>fire('click',{target,isTrusted:true,timeStamp:t})};
 }
 it('只有一根手指時完全不插手',()=>{const s=screen(),b=new s.El('甩尾');s.down(1,b,true);s.up(1,b);expect(b.clicks).toBe(0);expect(s.click(b,5)).toBe(false);});
 it('按著左轉時點甩尾算一次；瀏覽器事後又自己送來的那一下會擋掉，下一次真的點擊不會',()=>{
  const s=screen(),left=new s.El('左'),b=new s.El('甩尾');s.down(1,left,true);s.down(2,b,false);s.up(2,b,100);expect(b.clicks).toBe(1);expect(s.click(b,120)).toBe(true);expect(s.click(b,150)).toBe(false);s.up(1,left,900);
 });
 it('兩手幾乎同時點兩顆不同的按鈕，各算一次',()=>{const s=screen(),a=new s.El('甲'),b=new s.El('乙');s.down(1,a,true);s.down(2,b,false);s.up(1,a,50);s.up(2,b,60);expect([a.clicks,b.clicks]).toEqual([1,1]);expect([s.click(a,70),s.click(b,80)]).toEqual([true,true]);});
 it('按下時是「右轉」、放開時變成「出發」，不算按了出發；正常按一次和用鍵盤按都算',()=>{
  const on:Record<string,((e:any)=>void)[]>={},{El}=screen(),right=new El('右'),next=new El('出發');sameButton({addEventListener:(t:string,f:any)=>(on[t]??=[]).push(f)} as any,'#controls');
  const down=(target:any,timeStamp:number)=>on.pointerdown.forEach(f=>f({target,timeStamp})),blocked=(target:any,timeStamp:number,detail=1)=>{let stop=false;on.click.forEach(f=>f({target,timeStamp,detail,isTrusted:true,stopImmediatePropagation(){stop=true;},preventDefault(){}}));return stop;};
  down(right,100);expect(blocked(next,300)).toBe(true);down(next,900);expect(blocked(next,950)).toBe(false);expect(blocked(right,1000,0)).toBe(false);expect(blocked(right,5000)).toBe(false);
 });
 it('滑開才放手不算點',()=>{const s=screen(),left=new s.El('左'),b=new s.El('甩尾');s.down(1,left,true);s.down(2,b,false);s.up(2,b,50,80);expect(b.clicks).toBe(0);});
});

describe('左右方向',()=>{
 it('後按的先算；放開其中一邊，還按著的那邊繼續轉',()=>{
  const w=new Steering();expect(w.value).toBe(0);w.press('p1',-1);expect(w.value).toBe(-1);w.press('p2',1);expect(w.value).toBe(1);w.release('p1');expect(w.value).toBe(1);w.release('p2');expect(w.value).toBe(0);
  w.press('a',-1);w.press('d',1);w.press('a',-1);w.release('d');expect(w.value).toBe(-1);w.clear();expect(w.value).toBe(0);
 });
});

it('拖到最後一刻才甩掉兩隻，不會又說「下次一起甩掉」',()=>{
 const c=newCampaign();begin(c);const p=c.progress;p.stops=[];p.spawn=99;p.time=77.99;p.enemies=[0,1].map(i=>({id:i+1,x:180,y:350,hp:9,state:'attack' as const,age:0,slot:i,type:'runner' as const,hit:true,attracted:false}));
 expect(drift(c)).toBe(true);tick(c,.05);expect(c.screen).toBe('report');expect(c.log.some(t=>t.includes('下次等兩隻都爬上來'))).toBe(false);
});

it.each([1,4,7])('補給用光也不會卡死在守點（第 %i 段之後）：重來時湊到三份，照著人多的那邊放就過得去',segment=>{
 const c=newCampaign();c.segment=segment;c.screen='stranded';c.supplies=0;let tries=0;
 while(c.screen!=='report'&&tries++<6){retry(c);expect(c.supplies).toBe(RETRY_BAIT);expect(c.log.at(-1)).toContain('補給湊到 3 份');c.progress.started=true;for(let i=0;i<4000&&c.screen==='play';i++){const [n,lane]=(['west','center','east'] as const).map(l=>[baitForecast(c,l).count,l] as const).sort((a,b)=>b[0]-a[0])[0];if(n>=3)layBait(c,lane);tick(c,1/30);}}
 expect(c.screen).toBe('report');
 const rich=newCampaign();rich.segment=segment;rich.screen='stranded';rich.supplies=20;retry(rich);expect(rich.supplies).toBe(18);
 const road=newCampaign();road.screen='stranded';road.supplies=1;retry(road);expect(road.supplies).toBe(0);
});

it('按搶修之前就寫清楚補給會變多少，和按下去的結果一樣',()=>{
 for(const segment of [0,1,2,3,4,7])for(const supplies of [0,1,2,3,4,5,20]){const c=newCampaign();c.segment=segment;c.screen='stranded';c.supplies=supplies;const text=retryLabel(c);retry(c);expect(text).toBe(`搶修車隊，再試一次${c.supplies===supplies?'':`・補給 ${supplies}→${c.supplies}`}`);}
});

/** 固定順序的亂數，每次跑都一樣。 */
function dice(seed:number){return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
it('一路亂按到結局，任何時刻的存檔都讀得回來',()=>{
 for(const seed of [3,11,29]){const r=dice(seed),c=newCampaign();begin(c);let steer=0,n=0;
  while(c.screen!=='ending'&&n++<90000){
   if(c.screen==='stranded'){retry(c);continue;}if(c.screen==='report'){chooseRelay(c,r()<.5?'rescue':'repair');expect(parse(JSON.stringify(c))).not.toBeNull();advance(c);continue;}
   const m=modeFor(c.segment);if(m==='train'){c.progress.started=true;finish(c);continue;}if(m==='defense'){c.progress.started=true;if(r()<.02)layBait(c,['west','center','east'][Math.floor(r()*3)]);}if(r()<.03)steer=Math.floor(r()*3)-1;if(r()<.04)drift(c);tick(c,1/30,steer);if(n%40===0)expect(parse(JSON.stringify(c)),`種子 ${seed} 第 ${c.segment+1} 段 ${c.progress.time} 秒`).not.toBeNull();
  }expect(c.screen).toBe('ending');}
});

describe('安裝包',()=>{
 it('App 的網頁不帶網站才用得到的圖示連結，也不叫離線快取',()=>{
  const html=nativeHtml(readFileSync('index.html','utf8'),'ios');expect(html).not.toMatch(/rel="(?:manifest|icon|apple-touch-icon)"/);expect(html).toContain('"platform":"ios"');
 });
 it('會打包的圖，遊戲裡都真的有用到',()=>{
  const code=readdirSync('src').filter(f=>/\.(ts|css)$/.test(f)).map(f=>readFileSync('src/'+f,'utf8')).join('\n'),list=readFileSync('scripts/precache.mjs','utf8');
  for(const gone of ['content-r14/rescue-team','content-r3/shian-portrait','content-r7/an-portrait','r5/xi-back'])expect(code.includes(gone)||list.includes(gone),gone).toBe(false);
 });
});
