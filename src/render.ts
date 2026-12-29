import {sameText} from './language';
/** 畫面：先把場景和人物畫成原色，火、燈、眼睛另外畫在發光層，最後交給 light.ts 合成光。
 * 地上不畫線、不畫圈、不放標籤；危險用人物的動作、光和聲音來講。 */
import {modeFor,actualThreat,nightPresentation,watchPose,guardPower,campaignRaids,canShift,watchIdentity,type Campaign} from './campaign';
import type {Lane} from './journey';
import {attackPhase,fallPhase,gunnerFrame} from './animation';
import {roofLayout} from './art-layout';
import {climberAlarm} from './atmosphere';
import {LightLayer,type Beam,type Lamp,type Mood,type RGB} from './light';
import {DAY,DUSK,NIGHT,ground,hatch,lampColor,stationView,type View} from './scene';
import {Foes,lurking,type FoeView} from './foes';
import {Carriage} from './carriage';
import {drawRig,RIGS} from './truck';
import {AIR_ART,fronts,outside,plainHeadlights,Precipitation,roadsideFire,roadWeather,stationWeather} from './weather';
import {drawRoute,routeAt,ROUTE_ART} from './roads';
import {ambushView,ambushWeight} from './ambush';
import ATLAS from './enemy-atlas.json';
import {STOP_BOTTOM,ropeTarget,stopX,stopY,upcoming} from './roster';
import {LANES,LANE_HALF,WAVE_LINE,floodLevel,onCoast,onFlood,onIce,waveIn} from './crisis';
import {nameOf} from './people';
import {ENDINGS} from './endings';
/** 全部面向左邊；只有一個方向的動作，三個方向共用。 */
type Cell=[x:number,y:number,w:number,h:number,footX:number,footY:number,lx:number,ly:number,rx:number,ry:number,face:number];
const CELLS=ATLAS.frames as unknown as Record<string,Record<string,Record<string,Cell[]>>>;
/** 圖集裡站著的人有幾個像素高。每個動作幾格不寫死，照圖集的長度播，之後補格只要換圖集。 */
const ATLAS_BODY=ATLAS.body;
/** 開場一定要有的圖。其餘走 lazy，不擋開場。 */
const paths=[ROUTE_ART[0],'u10/shards.webp','r1/trailer.png','r3/truck.png','r2/road-0.webp','r2/road-1.webp','r2/road-2.webp','r2/wreck.png','r2/sign.png','r2/luggage.png','r2/concrete.png','r5/xi-gunner.png','r19/keyart.webp','r24/runner.webp','r24/runner2.webp','r24/shambler.webp','r24/shambler2.webp','r24/climber.webp','u7/flung.webp','r24/air.webp','r24/glow.webp','r24/flame.webp','r24/smoke.webp','r24/burst.webp'];
const STATION=['r4/outpost-ready.webp','r5/outpost-wide.webp','r5/bait.png','r5/battery.png','r5/fence.png','r5/wreckage.png','r5/xi-attack.png','r24/xi-guard.webp','r3/truck.png','content-r2/coldstore.webp','content-r2/lighthouse.webp'];
const TRAIN=['r24/xi-watch.webp','r24/beast.webp','r3/an-poses.png','content-r14/an-duty.webp','content-r14/laoxi-watch.webp','content-r15/laoxi-duty.webp','content-r6/xi-brace.webp','content-r9/xi-roof.webp','content-r16/rescue-support.webp'];
/** 每張圖有幾格。 */
const COLUMNS:Record<string,number>={[RIGS]:3,'r24/xi-guard.webp':3,'r24/xi-watch.webp':4,'r5/xi-gunner.png':4,'r5/xi-attack.png':4,'r3/an-poses.png':4,'content-r14/an-duty.webp':2,'content-r15/laoxi-duty.webp':2,'content-r16/rescue-support.webp':2};
export type Actor={id:string;action:string;frame:number;visibleWidth:number;visibleHeight:number;path:string;x:number;y:number;flip?:boolean;eyes?:number;intent?:string};
type Box={w:number;h:number};
/** 裂紋六格；浪的白沫前緣在一格寬度的兩成處。 */
const CRACK_FRAMES=6,SURF_FRONT=.205;
/** 章節專屬路面。背景載入，還沒好之前沿用原本的圖。 */
const ROADS=['r2/road','r21/ice','r21/coast'];
const FIRE:RGB=[1,.50,.16],MUZZLE:RGB=[1,.80,.46];
/** 圖片「載入完成」不等於「解碼完成」。iPhone 第一次開啟時，還沒解碼就畫進畫布會得到空白。 */
const decoded=(im:HTMLImageElement,go:()=>void)=>{if(im.decode)im.decode().then(go,go);else go();};
/** 存起來重複貼的畫布要先確認真的有畫到東西，空白的不能留。縮成 8×8 看有沒有任何像素。 */
let probe:CanvasRenderingContext2D|null=null;
export function filled(cv:HTMLCanvasElement):boolean{
 probe??=Object.assign(document.createElement('canvas'),{width:8,height:8}).getContext('2d',{willReadFrequently:true});if(!probe||!cv.width||!cv.height)return false;
 probe.clearRect(0,0,8,8);probe.drawImage(cv,0,0,8,8);const d=probe.getImageData(0,0,8,8).data;for(let i=3;i<d.length;i+=4)if(d[i])return true;return false;
}
export class Renderer {
 impact=0;
 private labels:HTMLSpanElement[]=[];
 private labelCount=0;
 images=new Map<string,HTMLImageElement>();ready:Promise<void>;ctx:CanvasRenderingContext2D;light:LightLayer;
 private glowCanvas=document.createElement('canvas');private g:CanvasRenderingContext2D;
 private bounds=new Map<string,Box[]>();private pending=new Set<string>();private tide={key:'',canvas:document.createElement('canvas')};private backdrop={key:'',ready:false,canvas:document.createElement('canvas')};
 actors:Actor[]=[];foes=new Foes();carriageArt=new Carriage();cssScale=1;transform={scale:1,ox:0,oy:0,dpr:1};
 precipitation=new Precipitation();
 /** 上下被介面蓋住多少（畫面單位），場景重點不放在那裡。 */
 inset={top:0,bottom:0,right:0};
 hint='';previewLane:Lane|null=null;cast='';sceneArt='';view:View|null=null;lamps:Lamp[]=[];beams:Beam[]=[];signs:{id:string;side:'left'|'right';seconds:number}[]=[];lurkers:{lane:Lane;index:number;glow:number}[]=[];
 /** 這一格畫了哪些險況、用哪張圖、佔哪段路寬（邏輯座標），測試拿來對判定範圍。 */
 hazards:{kind:'crack'|'hole'|'wave'|'surge';art:string;lane:number;x0:number;x1:number;stage:number}[]=[];
 warnings:{text:string;x:number;y:number;color:string}[]=[];
 /** 已經塌掉的地方，換段或重來就清空。 */
 holes=new Map<string,{lane:number;at:number}>();holesOf:Campaign['progress']|null=null;surfDrift=0;private flash=0;private lastShot=0;
 constructor(public canvas:HTMLCanvasElement,lit:HTMLCanvasElement){
  this.ctx=canvas.getContext('2d',{alpha:false})!;this.g=this.glowCanvas.getContext('2d',{alpha:false})!;this.light=new LightLayer(lit,canvas,this.glowCanvas);
  this.ready=Promise.all(paths.map(path=>this.load(path))).then(()=>{this.light.useAir(this.images.get('r24/air.webp')!);for(const p of STATION)this.lazy(p);});
 }
 private load(path:string){return new Promise<void>((resolve,reject)=>{const im=new Image();im.onload=()=>decoded(im,()=>{this.images.set(path,im);resolve();});im.onerror=()=>reject(Object.assign(new Error('有圖片沒載到'),{path}));im.src='/art/'+path;});}
 /** 需要時才載入。沒載到就過幾秒再試一次。 */
 lazy(path:string){const ready=this.images.get(path);if(ready||this.pending.has(path))return ready;this.pending.add(path);const im=new Image();im.onload=()=>decoded(im,()=>this.images.set(path,im));im.onerror=()=>setTimeout(()=>this.pending.delete(path),5000);im.src='/art/'+path;return undefined;}
 /** 從背景回來時，系統可能已經收走畫布內容，存過的都重做。 */
 refresh(){this.backdrop.key='';this.tide.key='';this.carriageArt.refresh();this.precipitation.clear();}
 /** 換段時先把這一章的人和場景載進來。 */
 warm(c:Campaign){
  this.lazy(AIR_ART);this.lazy(RIGS);
  const ch=Math.floor(c.segment/3),m=modeFor(c.segment),key=`${c.round}:${c.segment}:${Object.values(c.seats).join()}`;if(key===this.cast)return;this.cast=key;this.dark.clear();
  if(m!=='convoy'||c.screen!=='play')for(const p of STATION)this.lazy(p);if(m!=='convoy')for(const p of TRAIN)this.lazy(p);
  if(ch===0){this.lazy(ROUTE_ART[1]);this.lazy(ROUTE_ART[2]);}
  if(ch>0||m==='train')this.lazy(ROUTE_ART[ch===2||ch===1&&m==='train'?4:3]);
  for(const n of [ch,ch+1])if(n>0&&n<3)for(let i=0;i<3;i++)this.lazy(`${ROADS[n]}-${i}.webp`);this.carriageArt.warm(this,ch,m!=='convoy');
  if(ch>0)this.lazy('r21/tide-water.webp');if(ch<2)for(const n of ['ice-crack-tall','ice-crack-wide','ice-hole-tall','ice-hole-wide','spray'])this.lazy(`r22/${n}.webp`);if(ch>0)for(const n of ['wave-roll','wave-hit','wave-lace','spray'])this.lazy(`r22/${n}.webp`);
  for(const id of (c.cast[ch]??[]).slice(0,4))if(id){this.lazy(`r21/road-${id}.webp`);this.lazy(`r21/face-${id}.webp`);}for(const id of Object.values(c.seats))if(id)this.lazy(`r21/face-${id}.webp`);
 }
 /** 每一格實際有畫到東西的範圍，量一次就記住。 */
 private boxes(path:string,im:HTMLImageElement):Box[]{
  let b=this.bounds.get(path);if(b)return b;const cols=COLUMNS[path]??1,k=Math.min(1,256/im.height),W=Math.round(im.width*k),H=Math.round(im.height*k),fw=W/cols,cv=Object.assign(document.createElement('canvas'),{width:W,height:H}),q=cv.getContext('2d',{willReadFrequently:true})!;q.drawImage(im,0,0,W,H);const d=q.getImageData(0,0,W,H).data;
  b=Array.from({length:cols},(_,i)=>{let l=fw,r=0,t=H,o=0;for(let y=0;y<H;y++)for(let x=0;x<fw;x++)if(d[(y*W+Math.floor(i*fw)+x)*4+3]>80){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);o=Math.max(o,y);}return r>=l?{w:(r-l+1)/fw,h:(o-t+1)/H}:{w:1,h:1};});this.bounds.set(path,b);return b;
 }
 box(path:string,frame=0):Box{const im=this.images.get(path);return im?this.boxes(path,im)[frame]??{w:1,h:1}:{w:1,h:1};}
/** calm：場地底圖壓暗、降彩度，人和敵人才跳得出來。只在存背景時做一次。 */
 cover(path:string,w:number,h:number,anchorY=.5,calm=0,squash=1,anchorX=.5){const im=this.images.get(path);if(!im)return;const s=Math.max(w/im.width,h/(im.height*squash)),sw=w/s,sh=h/s/squash,key=`${path}:${w}:${h}:${anchorY}:${calm}:${squash}:${anchorX.toFixed(3)}`,b=this.backdrop,put=(to:CanvasRenderingContext2D)=>{to.drawImage(im,(im.width-sw)*anchorX,(im.height-sh)*anchorY,sw,sh,0,0,w,h);if(calm){to.save();to.globalCompositeOperation='saturation';to.fillStyle=`rgba(128,128,128,${calm})`;to.fillRect(0,0,w,h);to.globalCompositeOperation='multiply';to.fillStyle='#a3abbd';to.fillRect(0,0,w,h);to.restore();}};
  // 背景整段不變：縮好存起來，每格只要原尺寸貼上。視窗縮放中先直接畫；存到空白就下一格再存一次。
  if(b.key!==key){b.key=key;b.ready=false;put(this.ctx);return;}
  if(!b.ready){b.canvas.width=Math.ceil(w);b.canvas.height=Math.ceil(h);put(b.canvas.getContext('2d')!);if(!filled(b.canvas)){put(this.ctx);return;}b.ready=true;}
  this.ctx.drawImage(b.canvas,0,0);}
 image(path:string,x:number,y:number,w:number,h:number){const im=this.images.get(path);if(im)this.ctx.drawImage(im,x,y,w,h);}
 sprite(path:string,x:number,y:number,w:number,h:number,frame=0,id='',action='idle',flip=false){
  const im=this.lazy(path);if(!im)return;const cols=COLUMNS[path]??1,b=this.boxes(path,im)[frame],ctx=this.ctx;
  if(flip){ctx.save();ctx.translate(x*2,0);ctx.scale(-1,1);}ctx.drawImage(im,frame*im.width/cols,0,im.width/cols,im.height,x-w/2,y-h,w,h);if(flip)ctx.restore();
  if(id)this.actors.push({id,action,frame,path,x:x*this.cssScale,y:y*this.cssScale,visibleWidth:w*b.w*this.cssScale,visibleHeight:h*b.h*this.cssScale});
 }
 /** 腳下的影子：壓扁的柔光貼圖反過來用，跟著身體寬度走。 */
 contactShadow(x:number,y:number,rx:number,ry:number,alpha=.62){
  const im=this.shadowArt();if(!im)return;const ctx=this.ctx,old=ctx.globalAlpha;ctx.globalAlpha=old*alpha;ctx.drawImage(im,x-rx*1.6,y-ry*1.6,rx*3.2,ry*3.2);ctx.globalAlpha=old;
 }
 private shadow:HTMLCanvasElement|null=null;
 private shadowArt(){if(this.shadow)return this.shadow;const im=this.images.get('r24/glow.webp');if(!im)return null;const cv=Object.assign(document.createElement('canvas'),{width:64,height:64}),q=cv.getContext('2d',{willReadFrequently:true})!;q.drawImage(im,24,0,80,128,0,0,64,64);const d=q.getImageData(0,0,64,64);for(let i=0;i<d.data.length;i+=4){const r=Math.hypot(i/4%64-31.5,Math.floor(i/256)-31.5)/32;d.data[i+3]=Math.round(255*Math.max(0,1-r)**1.3);d.data[i]=10;d.data[i+1]=9;d.data[i+2]=12;}q.putImageData(d,0,0);return this.shadow=cv;}
 /** 發光層：加上去的光。color 是 0–255。 */
 glow(x:number,y:number,size:number,color:[number,number,number],power:number,stretch=1){
  if(power<=.01)return;const im=this.tinted(color);if(!im)return;const g=this.g;g.globalAlpha=Math.min(1,power);g.drawImage(im,x-size/2,y-size*stretch/2,size,size*stretch);if(power>1){g.globalAlpha=Math.min(1,power-1);g.drawImage(im,x-size/2,y-size*stretch/2,size,size*stretch);}g.globalAlpha=1;
 }
 private tints=new Map<string,HTMLCanvasElement>();
 private tinted(c:[number,number,number]){const key=c.join(),hit=this.tints.get(key);if(hit)return hit;const im=this.images.get('r24/glow.webp');if(!im)return null;const cv=Object.assign(document.createElement('canvas'),{width:128,height:128}),q=cv.getContext('2d')!;q.drawImage(im,0,0);q.globalCompositeOperation='multiply';q.fillStyle=`rgb(${key})`;q.fillRect(0,0,128,128);if(filled(cv))this.tints.set(key,cv);return cv;}
 /** 模擬出來的火，48 格循環。 */
 flame(x:number,y:number,w:number,time:number,power=1){const im=this.images.get('r24/flame.webp');if(!im||power<=.01)return;const f=Math.floor(time*24)%48,cw=im.width/8,ch=im.height/6,h=w*1.2,g=this.g;g.globalAlpha=Math.min(1,power);g.drawImage(im,f%8*cw,Math.floor(f/8)*ch,cw,ch,x-w/2,y-h,w,h);g.globalAlpha=1;}
 /** 煙從火上面冒出來，邊升邊散。age 0–1。 */
 smoke(x:number,y:number,size:number,age:number,alpha:number){const im=this.images.get('r24/smoke.webp');if(!im||alpha<=.01||age<0||age>=1)return;const f=Math.min(38,4+Math.floor(age*34)),cw=im.width/8,ch=im.height/5,ctx=this.ctx,old=ctx.globalAlpha;ctx.globalAlpha=old*alpha;ctx.drawImage(im,f%8*cw,Math.floor(f/8)*ch,cw,ch,x-size/2,y-size/2,size,size);ctx.globalAlpha=old;}
 /** 槍口和命中的火光：同一段爆火，前八格。 */
 pop(x:number,y:number,size:number,age:number){const im=this.images.get('r24/burst.webp');if(!im||age<0||age>=1)return;const f=1+Math.floor(age*8),cw=im.width/8,ch=im.height/2,g=this.g;g.drawImage(im,f%8*cw,Math.floor(f/8)*ch,cw,ch,x-size/2,y-size/2,size,size);}
 lamp(x:number,y:number,r:number,color:RGB,power:number,background=false){const t=this.transform;this.lamps.push({x:(x*t.scale+t.ox)/this.canvas.width,y:(y*t.scale+t.oy)/this.canvas.height,r:r*t.scale/this.canvas.height,color,power,background});}
 /** 畫一個敵人；size 是站著的高度。眼睛的光畫在發光層，臉朝鏡頭才看得到。 */
 foe(look:string,clip:string,dir:number,phase:number,x:number,y:number,size:number,flip:boolean,eyes=0,color:[number,number,number]=[255,96,34],id='',alpha=1){
  const set=CELLS[look]?.[clip],row=set?.[dir]??set?.[1]??set?.[0],flung=look==='climber'&&clip==='flung',path=flung?'u7/flung.webp':`r24/${look}.webp`,im=this.images.get(path);if(!row||!im)return;const n=row.length,i=Math.max(0,Math.min(n-1,Math.floor((phase-Math.floor(phase))*n))),q=row[i],k=size/(flung?386:ATLAS_BODY),ctx=this.ctx,s=flip?-1:1;
  this.contactShadow(x,y,size*.20,size*.075,.7*alpha);const old=ctx.globalAlpha;ctx.globalAlpha=old*alpha;
  if(flip){ctx.save();ctx.translate(x,0);ctx.scale(-1,1);ctx.drawImage(im,q[0],q[1],q[2],q[3],-q[4]*k,y-q[5]*k,q[2]*k,q[3]*k);ctx.restore();}else ctx.drawImage(im,q[0],q[1],q[2],q[3],x-q[4]*k,y-q[5]*k,q[2]*k,q[3]*k);
  ctx.globalAlpha=old;if(q[10]&&eyes>.02)for(const [ex,ey] of [[q[6],q[7]],[q[8],q[9]]])this.glow(x+s*(ex-q[4])*k,y+(ey-q[5])*k,size*.26*(1+eyes*.3),color,eyes*1.35*alpha,.8);
  if(id)this.actors.push({id,action:clip,frame:i,path,x:x*this.cssScale,y:y*this.cssScale,visibleWidth:q[2]*k*this.cssScale,visibleHeight:q[3]*k*this.cssScale,flip,eyes});
 }
 /** 窗外的黑影：把敵人某一格染黑，給車廂窗戶用。眼睛位置用 0–1 表示。 */
 private dark=new Map<string,{canvas:CanvasImageSource;eyes:[number,number][]|null}>();
 silhouette(look:string,clip:string,dir:number,phase:number){
  const row=CELLS[look]?.[clip]?.[dir],im=this.images.get(`r24/${look}.webp`);if(!row||!im)return null;const i=Math.floor((phase-Math.floor(phase))*row.length),key=`${look}${clip}${dir}${i}`,hit=this.dark.get(key);if(hit)return hit;const q=row[i],S=200,cv=Object.assign(document.createElement('canvas'),{width:S,height:S}),g=cv.getContext('2d')!,k=S/ATLAS_BODY*.92,x=S/2-q[4]*k,y=S*.98-q[5]*k;
  g.drawImage(im,q[0],q[1],q[2],q[3],x,y,q[2]*k,q[3]*k);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(9,11,18,.93)';g.fillRect(0,0,S,S);const made={canvas:cv,eyes:q[10]?[[(x+q[6]*k)/S,(y+q[7]*k)/S],[(x+q[8]*k)/S,(y+q[9]*k)/S]] as [number,number][]:null};if(this.dark.size>60)this.dark.clear();this.dark.set(key,made);return made;
 }
 /** 畫面上的字只剩人名和險況，底下不墊框，靠陰影看得清楚。 */
 // 放在合光之後，姓名和白浪警語不再被車燈、火光或浪花漂白。
 words(text:string,x:number,y:number,color='#ffe7bd',size=14){
  const t=this.transform,i=this.labelCount++;
  let el=this.labels[i];
  if(!el){
   el=document.createElement('span');el.className='road-label';
   this.canvas.parentElement!.append(el);this.labels.push(el);
  }
  if(!sameText(el,text))el.textContent=text;
  el.hidden=false;
  const px=Math.max(size,Math.min(21,Math.round(size*this.cssScale)));
  const half=px*text.length/2+12;
  const left=Math.max(half,Math.min(this.canvas.width/t.dpr-half,(x*t.scale+t.ox)/t.dpr));
  el.style.cssText=`left:${left}px;top:${(y*t.scale+t.oy)/t.dpr}px;color:${color};font-size:${px}px;opacity:${this.ctx.globalAlpha}`;
 }
 endingArt(c:Campaign){const own=c.ending?ENDINGS[c.ending].art:'';return own&&this.lazy(own)?own:'r19/keyart.webp';}
 /** 路面、路邊的人、裂冰用同一個速度往後退，才像長在地上。 */
 road(w:number,h:number,time:number,chapter=0,unit=1){
  const base=chapter&&[0,1,2].every(i=>this.lazy(`${ROADS[chapter]}-${i}.webp`))?ROADS[chapter]:ROADS[0];this.sceneArt=base+'-0.webp';const tileH=Math.max(h,w),offset=(time*52*unit)%(tileH*3);
  for(let i=-3;i<4;i++){const index=((i%3)+3)%3,y=i*tileH+offset;if(y>h||y+tileH<0)continue;const im=this.images.get(`${base}-${index}.webp`);if(im)this.ctx.drawImage(im,0,y,w,tileH+1);}
 }
 /** 規則裡的路寬固定 360；橫向畫面比較寬，照比例攤開。直向不變。 */
 roadX(x:number){const t=this.transform,left=-t.ox/t.scale,right=(this.canvas.width-t.ox)/t.scale;return left+x/360*(right-left);}
 /** 點到哪一台餵食機。 */
 baitPoint(clientX:number,clientY:number):Lane|null{const v=this.view;if(!v)return null;const r=this.canvas.getBoundingClientRect(),x=clientX-r.left,y=clientY-r.top;let best:Lane|null=null,near=Math.max(48,v.body*.8);for(const id of ['west','center','east'] as const){const p=hatch(v,id),d=Math.hypot(p.x-x,p.y-v.body*.3-y);if(d<near){near=d;best=id;}}return best;}
 inspectPoint(clientX:number,clientY:number):'roof'|'window'|'passenger'|null{const r=this.canvas.getBoundingClientRect();return this.carriageArt.hit(clientX-r.left,clientY-r.top,this.actors);}
 /** 點到哪一隻敵人（神射指定目標用）。 */
 enemyPoint(clientX:number,clientY:number):number|null{const r=this.canvas.getBoundingClientRect(),t=this.transform,x=clientX-r.left-t.ox/t.dpr,y=clientY-r.top-t.oy/t.dpr;let best:number|null=null,near=34;for(const a of this.actors){if(!a.id.startsWith('enemy-')||a.action==='death')continue;const d=Math.hypot(a.x-x,a.y-a.visibleHeight/2-y);if(d<near&&d<=Math.max(28,a.visibleHeight*.6)){near=d;best=Number(a.id.slice(6));}}return best;}
 /** 逐格圖裡的一格。圖還沒載好就先不畫，警告文字照樣會出現。 */
 cell(path:string,count:number,index:number,x:number,y:number,w:number,h:number,alpha=1){
  const im=this.lazy(path);if(!im||alpha<=0)return false;const cw=im.width/count,ctx=this.ctx,old=ctx.globalAlpha;ctx.globalAlpha=old*Math.min(1,alpha);ctx.drawImage(im,index*cw,0,cw,im.height,x,y,w,h);ctx.globalAlpha=old;return true;
 }
 /** 水花：同一次濺起的四格，從小到大再散成水滴。age 到 length 秒播完。 */
 burst(x:number,y:number,size:number,age:number,length=.5,alpha=1){if(age<0||age>=length)return;this.cell('r22/spray.webp',4,Math.floor(age/length*4),x-size/2,y-size/2,size,size,alpha);}
 /** 冰面：細紋、裂開、塌成冰洞三段插畫，寬度就是會受傷的那條車道，跟著路面一起往後退。
  * 裂到底的那一刻，裂紋剛好在卡車底下。數字和判定都在 crisis.ts，這裡只負責畫。 */
 ice(c:Campaign){
  const p=c.progress,half=this.roadX(LANE_HALF)-this.roadX(0),w=half*2,kind=w>180?'wide':'tall',speed=c.reduced?28.6:52;
  if(this.holesOf!==p){this.holesOf=p;this.holes.clear();}
  for(const k of p.cracks)if(k.open)this.holes.set(`${k.lane}:${k.at}`,{lane:k.lane,at:k.at+k.warn});
  const strip=(lane:number,shift:number,grow:number,shake=0)=>{const x=this.roadX(LANES[lane])-half+shake,v=grow*CRACK_FRAMES,i=Math.min(CRACK_FRAMES-1,Math.floor(v)-1),art=`r22/ice-crack-${kind}.webp`;
   if(i>=0)this.cell(art,CRACK_FRAMES,i,x,100+shift,w,400);if(i<CRACK_FRAMES-1)this.cell(art,CRACK_FRAMES,i+1,x,100+shift,w,400,v-Math.floor(v));return art;};
  // 塌掉的地方留在路上，一直退到畫面外才消失。
  for(const [id,hole] of this.holes){
   const since=p.time-hole.at,shift=since*speed;if(since<0||100+shift>720){this.holes.delete(id);continue;}
   strip(hole.lane,shift,1);const x=this.roadX(LANES[hole.lane]),grow=c.reduced?1:Math.min(1,since/.24),k=.4+.6*(1-(1-grow)**3),hw=w*k,hh=(kind==='wide'?350:380)*k,cy=(kind==='wide'?300:310)+shift,art=`r22/ice-hole-${kind}.webp`;
   this.cell(art,1,0,x-hw/2,cy-hh/2,hw,hh,Math.min(1,grow*1.6));this.hazards.push({kind:'hole',art,lane:hole.lane,x0:x-half,x1:x+half,stage:1});
   if(!c.reduced)for(const [dx,dy,at,size] of [[0,-.38,0,1.15],[-.26,-.24,.05,.95],[.28,-.1,.09,1.05],[0,.34,.12,1]])this.burst(x+dx*w,cy+dy*hh,Math.min(w,150)*size,since-at,.5);
  }
  for(const k of p.cracks){
   if(k.open)continue;const t=p.time-k.at,grow=Math.min(1,Math.max(0,t/k.warn)),x=this.roadX(LANES[k.lane]),shake=c.reduced||grow<.75?0:Math.sin(p.time*62)*(grow-.75)*5;
   const art=strip(k.lane,(t-k.warn)*speed,grow,shake);this.hazards.push({kind:'crack',art,lane:k.lane,x0:x-half,x1:x+half,stage:grow});
   // 警示文字由主介面的 iceAdvice 統一顯示，不在每條裂紋上疊字。
  }
 }
 /** 大浪的位置：front 是白沫最前緣。長度沿著畫面高度重複貼，頭尾接得起來。 */
 surf(path:string,count:number,frame:number,front:number,at:number,alpha=1){
  const t=this.transform,top=-t.oy/t.scale,tall=this.canvas.height/t.scale,right=(this.canvas.width-t.ox)/t.scale,line=this.roadX(WAVE_LINE),deep=(right-line+(this.roadX(360)-line)*.2)/(1-SURF_FRONT),ratio=643/1024,h=Math.max(tall,deep/ratio),w=h*ratio,drift=((this.surfDrift%h)+h)%h;
  for(const y of [top+drift-h,top+drift])if(y<top+tall&&y+h>top)this.cell(path,count,frame,front-w*at,y,w,h+.6,alpha);
 }
 /** 大浪：從海那側捲過來，浪頭和白沫一路翻，推到警戒線那一刻打上來，再退回海裡，路上留一道白沫。 */
 wave(c:Campaign){
  const p=c.progress,left=waveIn(c),since=p.time-p.waveAt,line=this.roadX(WAVE_LINE),end=this.roadX(360),wide=(end-line)/(360-WAVE_LINE),step=Math.floor(p.time*(c.reduced?3:9))%6;
  this.surfDrift=p.time*(c.reduced?28.6:52);
  // 上一道浪留下的白沫線：平常淡淡的，快來的時候變清楚，浪最遠就是打到這裡。
  const calm=.34,near=left===null?0:Math.min(1,1-left/5),fresh=since>=0?Math.max(0,1-Math.max(0,since-.5)/2.2):0;
  const foam=since>=0&&since<1.3?0:1;this.surf('r22/wave-lace.webp',2,foam,line,[.32,.361][foam],Math.max(calm,near*.8,fresh));
  if(left!==null){const edge=end-(end-line)*(1-Math.min(1,left/3));if(left<3)this.surf('r22/wave-roll.webp',6,step,edge,SURF_FRONT);this.hazards.push({kind:'wave',art:'r22/wave-roll.webp',lane:-1,x0:line,x1:end,stage:1-Math.min(1,left/3)});this.warnings.push({text:'大浪來了，往左',x:line+66*wide,y:206,color:'#ffd8cf'});}
  if(since>=0&&since<1.5){
   if(since<.36)this.surf('r22/wave-hit.webp',3,Math.min(2,Math.floor(since/.12)),line-(4+since*28)*wide,SURF_FRONT);
   else{const k=(since-.36)/1.14;this.surf('r22/wave-roll.webp',6,step,line+(end-line+40)*k*k*(3-2*k),SURF_FRONT);}
   this.hazards.push({kind:'surge',art:'r22/wave-hit.webp',lane:-1,x0:line,x1:end,stage:since/1.5});
  }
 }
 /** 打上來那一下的水花，蓋在車和敵人上面。車在警戒線右邊時，整台車會被潑到。 */
 waveSpray(c:Campaign,vx:number){
  const p=c.progress,since=p.time-p.waveAt;if(since<0||since>.75||c.reduced)return;const line=this.roadX(WAVE_LINE),end=this.roadX(360),wide=(end-line)/(360-WAVE_LINE),size=Math.min(150,96*Math.sqrt(wide)),soaked=p.x>WAVE_LINE;
  if(soaked&&since<.5){const ctx=this.ctx,t=this.transform;ctx.save();ctx.beginPath();ctx.rect(line-10,-t.oy/t.scale,this.canvas.width/t.scale,this.canvas.height/t.scale);ctx.clip();this.surf('r22/wave-hit.webp',3,Math.min(2,Math.floor(since/.12)),line-(4+since*28)*wide,SURF_FRONT,.62*(1-since/.5));ctx.restore();}
  for(const [dx,y,at,k] of [[.04,70,0,1],[.12,210,.06,1.15],[.02,330,.03,.9],[.10,470,.1,1.1],[.42,140,.12,.8],[.55,400,.16,.85]])this.burst(line+dx*(end-line),y+(p.waveAt*17+dx*90)%46,size*k,since-at,.52,.95);
  if(soaked)for(const [dx,y,at,k] of [[42,250,.02,1.2],[-10,300,.07,1],[38,380,.1,1.15]])this.burst(vx+dx,y,size*k,since-at,.55);
 }
 /** 漲潮：水面從遠處往柵欄淹，邊緣用透明度收掉。水位變了才重畫，每格只貼一次。 */
 flood(c:Campaign,v:View){
  const im=this.lazy('r21/tide-water.webp'),level=floodLevel(c);if(!im||level<=0)return;const top=v.y(v.place.gate.v+.02),full=v.y(v.line)-top,step=Math.ceil(level*24)/24,W=Math.ceil(v.w/2),H=Math.ceil(full/2),key=`${W}:${H}:${step}`;
  if(this.tide.key!==key){const cv=this.tide.canvas,q=cv.getContext('2d')!;cv.width=W;cv.height=H;const sw=v.place.w*v.k/2;q.drawImage(im,(W-sw)/2,0,sw,H*1.05);q.globalCompositeOperation='destination-in';const front=.18+.78*step,m=q.createLinearGradient(0,0,0,H);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(.10,'rgba(0,0,0,.72)');m.addColorStop(Math.max(.12,front-.16),'rgba(0,0,0,.82)');m.addColorStop(Math.min(1,front),'rgba(0,0,0,0)');q.fillStyle=m;q.fillRect(0,0,W,H);q.globalCompositeOperation='source-over';if(filled(cv))this.tide.key=key;}
  this.ctx.drawImage(this.tide.canvas,0,top+Math.sin(c.progress.time*.9)*v.h*.004,v.w,full);
 }
 /** Wide stages keep the whole key-art truck: fit height, align right, fade into ash charcoal on the left. */
 keyart(w:number,h:number){const im=this.images.get('r19/keyart.webp');if(!im)return;const ctx=this.ctx,size=Math.min(w,Math.max(h,w*.6)),x=w-size,y=(h-size)*.55;ctx.fillStyle='#2d3335';ctx.fillRect(0,0,w,h);ctx.drawImage(im,x,y,size,size);const g=ctx.createLinearGradient(x,0,x+size*.35,0);g.addColorStop(0,'#2d3335');g.addColorStop(1,'#2d333500');ctx.fillStyle=g;ctx.fillRect(x-1,0,size*.35+1,h);}

 draw(c:Campaign,now:number){
  const {canvas,ctx,g}=this,rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;this.glowCanvas.width=Math.ceil(w/2);this.glowCanvas.height=Math.ceil(h/2);}
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#1c1917';ctx.fillRect(0,0,w,h);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
  this.labelCount=0;this.actors=[];this.signs=[];this.hazards=[];this.warnings=[];this.lamps=[];this.beams=[];this.lurkers=[];this.view=null;ctx.imageSmoothingEnabled=true;this.warm(c);
  const m=modeFor(c.segment),chapter=Math.floor(c.segment/3),cover=c.screen==='intro'||c.screen==='ending',t=c.reduced?0:now;let mood:Mood,alarm=0;this.flash=this.impact*.24;
  if(cover){mood=this.coverScene(c,w,h,dpr,t);}
  else if(m==='convoy'){const track=routeAt(c);
   mood=track.id==='tunnel'?{...NIGHT[0],ambient:[.63,.66,.75],fog:.23,ash:0,ember:0,rain:.07}
    :track.id==='mountain'?{...DAY[2],fog:.64,rain:.64,ambient:[.77,.84,.84]}:DAY[track.atmosphere];
   this.convoy(c,w,h,dpr,now);if(c.screen==='play'&&climberAlarm(c.progress.enemies,c.hull,true).hullAlarm)alarm=.35+(c.reduced?0:.2*Math.sin(now*5)**2);}
  else if(m==='defense'){mood=DUSK[chapter];this.station(c,rect.width,rect.height,dpr,now);}
  else{mood=NIGHT[chapter];this.space(1,0,0,dpr);this.sceneArt=this.carriageArt.draw(this,c,rect.width,rect.height,now);alarm=this.carriageArt.alarm;}
  if(!cover&&m!=='train'){
   const route=m==='convoy'?routeAt(c):null,sky=route?.atmosphere??chapter;
   const front=fronts(sky,c.progress.time,c.reduced);
   mood=outside(mood,sky,front);
   if(!this.light.active){
    plainHeadlights(this);
    if(route?.id!=='tunnel')this.precipitation.paint(this,ctx,sky,fronts(sky,now,c.reduced),w,h);
   }
  }
  if(c.screen==='stranded')mood={...mood,ambient:mood.ambient.map(v=>v*.62) as RGB,sat:.72,fog:mood.fog+.2};
  for(let i=this.labelCount;i<this.labels.length;i++)this.labels[i].hidden=true;
  ctx.setTransform(1,0,0,1,0,0);this.light.draw({mood:c.reduced?{...mood,wind:0}:mood,lamps:this.lamps,beams:this.beams,time:t,flash:[this.flash,this.flash*.8,this.flash*.5],alarm},now*1000);
 }
 /** 之後的座標都用這個比例；發光層是一半解析度。 */
 private space(scale:number,ox:number,oy:number,dpr:number){this.transform={scale:scale*dpr,ox,oy,dpr};this.cssScale=scale;this.ctx.setTransform(scale*dpr,0,0,scale*dpr,ox,oy);this.g.setTransform(scale*dpr/2,0,0,scale*dpr/2,ox/2,oy/2);}
 private coverScene(c:Campaign,w:number,h:number,dpr:number,t:number):Mood{
  this.sceneArt=c.screen==='intro'?'r19/keyart.webp':this.endingArt(c);if(this.sceneArt==='r19/keyart.webp'&&w/h>1.25)this.keyart(w,h);else this.cover(this.sceneArt,w,h);this.space(1,0,0,dpr);
  const flick=.92+.08*Math.sin(t*9)*Math.sin(t*3.7);if(this.sceneArt==='r19/keyart.webp'){const W=w/dpr,H=h/dpr,wide=W/H>1.25,s=wide?Math.min(W,Math.max(H,W*.6)):Math.max(W,H),x=wide?W-s:(W-s)/2,y=(H-s)*(wide?.55:.5);for(const [u,v,r,k] of [[.52,.555,.42,1.2],[.845,.56,.40,1.1],[.72,.73,.3,.9]])this.lamp(x+u*s,y+v*s,r*s,lampColor,k*flick);}
  return {...DUSK[0],ambient:[.80,.76,.74],fog:.30,fogTop:.2,ash:.7,ember:1,vignette:.36,relief:3};
 }
 /** 路邊等車的人：腳邊插一支信號火，遠遠就看得到光；開到接得到的位置，火會亮起來。 */
 private waiting(c:Campaign,now:number){
  const p=c.progress,ctx=this.ctx;
  for(const s of p.stops){
   if(s.done||p.time<s.at)continue;const y=stopY(s,p.time),x=this.roadX(stopX(s)),im=this.lazy(`r21/road-${s.id}.webp`),h=Math.max(92,70/this.cssScale),w=h*.55;if(y>STOP_BOTTOM+90)continue;const reach=Math.abs(stopX(s)-p.x)<=62,out=s.side==='left'?-1:1;
   this.contactShadow(x,y+2,w*.34,6);if(im)ctx.drawImage(im,(c.reduced?0:Math.floor(p.time*2.4)%2)*im.width/2,0,im.width/2,im.height,x-w/2,y-h,w,h);
   const fx=x+out*w*.5,k=reach?1.18:1;this.flame(fx,y,18*k,now+s.at,.82);this.lamp(fx,y-16,99*k,reach?[1,.72,.36]:[1,.30,.16],.95*k);this.smoke(fx+Math.sin(now*.7)*4,y-34,58,(now*.45+s.at*.3)%1,.42);this.smoke(fx+6,y-46,64,(now*.45+s.at*.3+.5)%1,.36);
   this.words(s.hurt?`${nameOf(s.id)}・受傷`:nameOf(s.id),x,y+15,s.hurt?'#ffb3a6':'#ffe7bd');
   this.actors.push({id:'stop-'+s.id,action:'wait',frame:0,path:`r21/road-${s.id}.webp`,x:x*this.cssScale,y:y*this.cssScale,visibleWidth:w*.7*this.cssScale,visibleHeight:h*.95*this.cssScale});
  }
  // 還沒到的人：那一側的路面先映出信號火的紅光。
  for(const s of upcoming(c)){const seconds=Math.ceil(s.at-p.time);this.signs.push({id:s.id,side:s.side,seconds});const x=this.roadX(stopX(s)),top=(this.inset.top-this.transform.oy/this.transform.dpr)/this.cssScale;this.lamp(x,top-10,190,[1,.32,.16],1.1+(c.reduced?0:.5*Math.sin(now*6)));this.glow(x,top+6,70,[255,90,40],.7);}
  if(p.picked&&p.time-p.picked.at<1.8){const k=(p.time-p.picked.at)/1.8;ctx.save();ctx.globalAlpha=1-k*k;this.words(`${nameOf(p.picked.id)}上車了`,this.roadX(p.x),300-k*30,'#d9f7c8',15);ctx.restore();}
  const lost=ropeTarget(c);if(lost&&p.lastMiss){const x=this.roadX(p.x<180?52:308),im=this.lazy(`r21/road-${lost}.webp`);if(im)ctx.drawImage(im,0,0,im.width/2,im.height,x-24,480-80,46,80);this.words(`${nameOf(lost)}在後面跑`,x,494);}
 }
 /** 圖集上排是石塊翻滾，下排是撞裂後的碎屑。 */
 private shard(frame:number,x:number,y:number,width:number,alpha=1){
  const im=this.images.get('u10/shards.webp');
  if(!im)return;
  const cw=im.width/4,ch=im.height/2,ctx=this.ctx;
  ctx.save();ctx.globalAlpha*=alpha;
  ctx.drawImage(im,cw*(frame%4),frame>=4?ch:0,cw,ch,x-width/2,y-width/2,width,width);
  ctx.restore();
 }
 private convoy(c:Campaign,w:number,h:number,dpr:number,now:number){
  const p=c.progress,ctx=this.ctx,scale=Math.min(w/360,h/560)/dpr,ox=(w-360*scale*dpr)/2,oy=(h-560*scale*dpr)/2,time=c.reduced?p.time*.55:p.time;ctx.setTransform(1,0,0,1,0,0);drawRoute(this,c,w,h,scale*dpr);this.space(scale,ox,oy,dpr);
  const track=routeAt(c),chapter=Math.floor(c.segment/3),front=fronts(track.atmosphere,p.time,c.reduced);
  for(const [i,prop] of ['wreck','sign','luggage','concrete'].entries()){
   if(track.id!=='city'||i===0)continue;
   const y=((time*52+i*191)%900)-170,x=this.roadX(i%2?318:37);
   this.contactShadow(x,y-4,30,9,.5);this.sprite('r2/'+prop+'.png',x,y,68,90);
  }
  if(track.id==='city'){
   for(const side of [0,1]){
    const x=this.roadX(side?337:23),y=(time*52+348+side*600)%1200-170;
    if(y<-this.transform.oy/this.transform.scale||y>(h-this.transform.oy)/this.transform.scale+220)continue;
    this.contactShadow(x,y-4,34,12,.7);this.sprite('r2/wreck.png',x,y,78,89,0,'','idle',!!side);
    // 路人與燃燒的殘骸重合時，壓低那一團火的照射範圍。
    const byRider=p.stops.some(s=>!s.done&&p.time>=s.at&&Math.abs(this.roadX(stopX(s))-x)<94&&Math.abs(stopY(s,p.time)-y)<150);
    roadsideFire(this,front,x,y-24,byRider?23:63);
   }
  }else if(track.id==='tunnel'){
   for(const side of [0,1]){
    const x=this.roadX(side?335:25),y=(time*52+side*184)%368-368;
    for(let base=y;base<820;base+=368){
     this.lamp(x,base,148,[1,.48,.14],1.2);
     this.glow(x,base,97,[255,143,54],.32);
    }
   }
  }else if(chapter>0)roadWeather(this,chapter,front);
  const f=gunnerFrame(p.shot,.6),b=this.box('r5/xi-gunner.png',f),tb=this.box('r3/truck.png'),roof=roofLayout(this.cssScale,b.w/b.h,tb.w);roof.truckWidth*=1.12;/* 平板的路比較寬，卡車跟著放大，才不會比爬車的人還小 */const small=h/dpr<420?.62:Math.max(1,Math.min(1.75,this.cssScale/1.3));for(const key of ['gunnerWidth','gunnerHeight','truckWidth','truckHeight'] as const)roof[key]*=small;
  const recoil=p.enemies.find(e=>e.state==='flung'&&e.age<.2);
  const kick=recoil?Math.sin(recoil.age*31.4)*this.impact*10*((recoil.fallSlot??0)%2?-1:1):0;
  const sway=c.reduced?0:kick+Math.sin(p.time*7.3)*.5+Math.sin(p.time*11.1)*.35,vx=Math.max(this.roadX(0)+roof.truckWidth/2+4,Math.min(this.roadX(360)-roof.truckWidth/2-4,this.roadX(p.x)))+sway,vh=roof.truckHeight*.85;
  if(onIce(c))this.ice(c);if(onCoast(c))this.wave(c);if(c.screen==='play')this.waiting(c,c.reduced?0:now);
  this.contactShadow(vx,452-vh*.42,roof.truckWidth*.58,vh*.50,.75);this.image('r1/trailer.png',vx-26,438,52,95);
  drawRig(this,c.level,vx,452,roof.truckWidth,vh,false,c.hull,c.reduced?0:now);
  for(let i=0;i<4;i++){const a=(front.t*1.1+i*.25)%1,s=i%2?1:-1;this.smoke(vx+s*roof.truckWidth*.34+(i%3-1)*5,452+a*70,34+a*56,a,.30*(1-a));}
  const gy=452-vh*.54;this.sprite('r5/xi-gunner.png',vx,gy,roof.gunnerWidth/b.w,roof.gunnerHeight/b.h,f,'xi','attack');
  const target=p.enemies.find(e=>e.slot<0&&(e.state==='walk'||e.state==='attack')&&e.y<320),shotAge=.6-p.shot;if(p.shot>0&&shotAge<.16){this.pop(vx-10,gy-34,30,shotAge/.16);this.lamp(vx-8,gy-40,130,MUZZLE,2.2*(1-shotAge/.16));if(target)this.pop(this.roadX(target.x),target.y-14,26,shotAge/.16);}
  for(const e of [...p.enemies].sort((q,z)=>q.y-z.y)){
   const look=e.type+(e.id%4>1?'2':''),size=76/Math.min(1,this.cssScale/.62),latched=e.slot>=0&&e.state==='attack',aimed=p.aim===e.id;
   const pose=ambushView(e,p);
   const mass=ambushWeight(e),tire=e.ambush==='tire',top=e.ambush==='roof';
   const sideGap=top?roof.truckWidth*.30:roof.truckWidth*.47+(tire?7:13);
   const baseY=(slot:number)=>458-(top?vh*.58:tire?vh*.10:slot<2?vh*.32:-26);
   const body=size*(tire?.78:top?.98:e.ambush==='block'?1.22:.98);
   if(latched){const s=e.slot%2?1:-1,x=vx+s*sideGap,y=baseY(e.slot)+Math.sin(p.time*9+e.id)*1.5;this.foe('climber','attack',2,attackPhase(e.age,true),x,y,body,s<0,1.25,[255,92,30],'enemy-'+e.id);this.lamp(x,y-30,70,[1,.22,.10],.9);}
   else if(e.state==='flung'||e.state==='death'&&e.fallSlot!==undefined){
    // 離車後還是剛才攀在車側的那一隻。先落地，接著才滑出畫面。
    const slot=e.fallSlot??(e.x<p.x?0:1),side=slot%2?1:-1,thrown=e.state==='flung',a=fallPhase(e.age,thrown);
    const origin=Math.max(this.roadX(0)+roof.truckWidth/2+4,Math.min(this.roadX(360)-roof.truckWidth/2-4,this.roadX(e.x-side*32)));
    const x=origin+side*(sideGap+size*(thrown?.98:.4)*(1-(1-a)**2)/Math.sqrt(mass));
    const y=baseY(slot)+size*.44*a*a+(thrown?Math.max(0,e.age-.35)*380-Math.sin(a*Math.PI)*size*.6/mass:0);
    if(thrown&&!c.reduced){
     if(e.age<.42){
      const u=e.age/.42;
      this.shard(4+Math.floor(u*4),origin+side*(sideGap+35*u),baseY(slot)-body*.33+32*u*u,body*(.6+u*.84),1-u*u);
     }
     if(a<.42){this.pop(x,y-size*.43,size*.8,a/.42);this.lamp(x,y-size*.41,105,MUZZLE,1.8*(1-a));}
     else if(e.age<.68)this.smoke(x,y-8,size*(.42+a*.45),Math.max(0,(e.age-.20)*2),.52);
    }
    this.foe('climber',e.state,0,a,x,y,body,side<0,0,[255,92,30],'enemy-'+e.id);
   }else if(pose&&e.state!=='death'){
    const x=this.roadX(e.x);
    this.foe(pose.look,pose.clip,0,pose.phase,x,e.y+14,size*pose.scale,p.x>e.x,pose.targetX===undefined?.7:1.55,[255,104,32],'enemy-'+e.id);
    if(e.ambush==='throw'&&pose.targetX!==undefined&&!pose.rock)this.shard(0,x+(e.x>180?-21:21),e.y-43,35);
   }else{
    const clip=e.state==='death'?'death':e.state==='hurt'?'hurt':e.y>300?'attack':'run';
    const phase=clip==='run'?p.time*1.7+e.id*.37:clip==='attack'?p.time*1.1+e.id*.3:clip==='death'?fallPhase(e.age):Math.min(.999,e.age/.24);
    this.foe(look,clip,0,phase,this.roadX(e.x),e.y+14,size,p.x>e.x,clip==='death'?0:1,[255,92,30],'enemy-'+e.id);
   }
   if(aimed){const a=this.actors.at(-1)!;this.lamp(a.x/this.cssScale,(a.y-a.visibleHeight*.5)/this.cssScale,70,[1,.95,.82],2.2);}
  }
  for(const e of p.enemies){
   if(e.ambush!=='throw')continue;
   const rock=ambushView(e,p)?.rock;
   if(!rock)continue;
   const x=this.roadX(rock.x),size=41+16*rock.t;
   this.contactShadow(x,rock.y+260*rock.t*(1-rock.t)+20,20,9,.6);
   this.shard(Math.floor(rock.t*8)%4,x,rock.y,size);
   this.lamp(x,rock.y,54,MUZZLE,.85);
  }
  if(onCoast(c))this.waveSpray(c,vx);for(const n of this.warnings)this.words(n.text,n.x,n.y,n.color,15);
 }
 private station(c:Campaign,w:number,h:number,dpr:number,now:number){
  const p=c.progress,ctx=this.ctx,chapter=Math.floor(c.segment/3),v=this.view=stationView(chapter,w,h,this.inset.bottom,this.inset.right),t=c.reduced?0:now,play=c.screen==='play',still=c.reduced?0:now;this.sceneArt=v.place.art;
  if(!this.lazy(v.place.art))return;ctx.setTransform(1,0,0,1,0,0);this.cover(v.place.art,w*dpr,h*dpr,v.place.anchor,.42,v.place.squash,-v.ox/Math.max(1,v.place.w*v.k-w));this.space(1,0,0,dpr);if(onFlood(c)&&p.started)this.flood(c,v);
  stationWeather(this,chapter,fronts(chapter,p.time,c.reduced),v,floodLevel(c));
  for(const [i,[u,q,r,k]] of v.place.lamps.entries())this.lamp(v.x(u),v.y(q),r*v.place.h*v.k*(v.place.squash??1),lampColor,k*(.93+.07*Math.sin(t*(7+i)+i*2)*Math.sin(t*2.3+i)),true);
  // 下一批從哪一側來：那一側門口的霧裡先亮起眼睛，幾隻就幾雙。
  if(play)for(const q of lurking(campaignRaids(c),p.defenseBatch,p.time,p.started)){const at=ground(v,{west:75,center:180,east:285}[q.lane]+q.u,30+q.v),gap=v.body*.045,blink=c.reduced?1:Math.min(1,Math.abs(Math.sin(now*.9+q.index*2.1))*6),power=q.glow*blink;this.lurkers.push(q);for(const s of [-1,1])this.glow(at.x+s*gap,at.y-v.body*.36,v.body*.13,[255,86,30],power,.8);if(q.index===0)this.lamp(at.x,at.y-8,v.body*1.7,[1,.26,.10],.75*q.glow);}
  const foes=c.screen==='report'?[]:this.foes.update(c,v,this.previewLane,p.time),items:{y:number;go:()=>void}[]=[];
  for(const id of ['west','center','east'] as const){
   const at=hatch(v,id),on=play&&p.bait===id&&p.baitLeft>0,ask=play&&this.previewLane===id&&!on,size=v.body*.86*at.scale;
   items.push({y:at.y-1,go:()=>{this.contactShadow(at.x,at.y,size*.36,size*.13);this.sprite('r5/bait.png',at.x,at.y+size*.06,size*.86,size*.86);
    const ready=play&&!on&&(p.baitCooldown<=0&&c.supplies>0||canShift(c,id)),bx=at.x-size*.135,by=at.y-size*.70;if(ready){this.glow(bx,by,size*.55,[255,176,84],.95+(c.reduced?0:.15*Math.sin(now*3)));this.lamp(bx,by,v.body*.95,lampColor,.9);}else if(!on){const old=ctx.globalAlpha;ctx.globalAlpha=.55;this.contactShadow(at.x,at.y-size*.35,size*.30,size*.40,1);ctx.globalAlpha=old;}
    if(on||ask){const k=on?Math.min(1,p.baitLeft/2)*Math.min(1,(12-p.baitLeft)*2+.25):.42,fy=at.y-size*.60;this.flame(at.x+size*.05,fy+size*.10,size*(on?.95:.42)*(.6+.4*k),still,on?.62:.7);this.lamp(at.x,at.y-size*.45,v.body*(on?2.9:1.5),FIRE,(on?1.25:.9)*k*(.9+.1*Math.sin(still*11)*Math.sin(still*4.3)));for(let i=0;i<(on?4:1);i++){const a=(still*.26+i*.25)%1;this.smoke(at.x+size*(.08+.16*Math.sin(still*.5+i*2)+a*.3),fy-a*size*1.7,size*(.7+a*1.5),a,(on?.46:.26)*k*(1-a*a));}}}});
  }
  if(c.screen==='report'||p.time>28){const l=ground(v,34,452),r=ground(v,326,448),s=v.body*.8;items.push({y:l.y,go:()=>this.sprite('r5/wreckage.png',l.x,l.y,s,s*.85)},{y:r.y,go:()=>this.sprite('r5/fence.png',r.x,r.y,s*.8,s*.82)});}
  for(const q of foes)items.push({y:q.y,go:()=>{this.foe(q.look,q.clip,q.dir,q.phase,q.x,q.y,v.body*q.scale,q.flip,q.eyes,q.intent==='charge'?[255,88,30]:[200,190,130],'enemy-'+q.id,q.alpha);this.actors.at(-1)!.intent=q.intent;if(p.aim===q.id)this.lamp(q.x,q.y-v.body*.4,v.body*.9,[1,.95,.82],2);
   if((q.clip==='hurt'||q.clip==='death')&&q.phase<.35){const y=q.y-v.body*q.scale*.5;this.pop(q.x,y,v.body*(.42+this.impact*.84),q.phase/.35);
    if(!c.reduced&&q.clip==='death')this.smoke(q.x,y,v.body*.55,q.phase/.4,.65);this.lamp(q.x,y,v.body*.8,MUZZLE,1.6*(1-q.phase/.35));}}});
  if(onFlood(c))p.crates.forEach((s,i)=>{const at=ground(v,96+i*64,s==='saved'?470:395),size=v.body*.55;if(s==='lost')return;items.push({y:at.y,go:()=>{this.contactShadow(at.x,at.y-3,size*.4,size*.13);this.sprite('r2/luggage.png',at.x,at.y,size,size*1.05);}});});
  this.truck(c,v,items,now,play);
  items.sort((a,b)=>a.y-b.y).forEach(i=>i.go());
 }
 private hull={at:100,hit:-9};
 /** 要守的卡車：停在柵欄後面，車頭朝大門。被撞會晃、冒火花；車體越低，煙越濃、車燈越暗，看圖就知道還剩多少。 */
 private truck(c:Campaign,v:View,items:{y:number;go:()=>void}[],now:number,play:boolean){
  const p=c.progress,H=this.hull;if(c.hull<H.at-.5)H.hit=now;H.at=c.hull;const since=now-H.hit,jolt=since<.5&&!c.reduced?Math.sin(since*46)*(1-since/.5):0,w=v.body*1.75,top=v.y(v.line)+v.body*(v.w>v.h?.10:.26),h=w*1.42,x=v.x(v.place.hatch.centre)+jolt*v.body*.09,y=top+h+Math.abs(jolt)*2,hurt=1-c.hull/100;
  items.push({y:v.y(v.line)+v.body*.5,go:()=>{
   this.contactShadow(x,top+h*.52,w*.50,h*.50,.85);
   drawRig(this,c.level,x,y,w,h,true,c.hull,c.reduced?0:now);
   // 損傷：八成以下開始冒煙，六成以下有火，三成半以下燒起來。
   const t=c.reduced?0:now,spots=[[-.20,.16],[.24,.34],[-.26,.62],[.10,.10]],n=c.hull<35?4:c.hull<60?3:c.hull<81?2:0;
   for(let i=0;i<n;i++){
    const sx=x+spots[i][0]*w,sy=top+spots[i][1]*h;
    for(let q=0;q<2;q++){const a=(t*.30+i*.37+q*.5)%1;this.smoke(sx+a*w*.12,sy-a*v.body*.9,v.body*(.34+a*.85),a,(.30+hurt*.45)*(1-a*a));}
    if(c.hull<60&&i<n-1){this.flame(sx,sy+v.body*.05,v.body*(.20+hurt*.22),t+i,.75);this.lamp(sx,sy,v.body*1.1,FIRE,.9*(.85+.15*Math.sin(t*12+i)));}
   }
   if(since<.45)for(const [dx,dy,at] of [[-.4,.05,0],[.38,.10,.06],[.02,-.02,.1]] as const){this.pop(x+dx*w,top+dy*h,v.body*.5,(since-at)/.35);this.lamp(x+dx*w,top,v.body*1.4,MUZZLE,Math.max(0,1.8*(1-since/.45)));}
   this.hero(c,v,x,top+h*.40,now,play);
  }});
 }
 private act={bait:'',throwAt:-9,batch:0,scareAt:-9};
 /** 熹站在車頂：平常背對鏡頭盯著大門，放餌時丟出去，新的一批進門會回頭看那一側，車被撞會縮一下。 */
 private hero(c:Campaign,v:View,x:number,y:number,now:number,play:boolean){
  const p=c.progress,A=this.act,key=p.baitLeft>0?p.bait:'';if(key&&key!==A.bait)A.throwAt=now;A.bait=key;if(p.defenseBatch!==A.batch){A.batch=p.defenseBatch;if(p.defenseBatch)A.scareAt=now;}
  const size=v.body*1.16,wait=Math.max(.12,1.2/guardPower(c)),firing=p.shot>0&&play,hurt=now-this.hull.hit<.45,thrown=now-A.throwAt,look=now-A.scareAt,lane=campaignRaids(c)[Math.max(0,p.defenseBatch-1)]?.lanes[0].lane;
  // 用原本的插畫姿勢：丟餌是舉起來那格，被撞和回頭是側身那張，朝著聲音來的那一側。
  const pose=thrown<.55?'throw':hurt?'hurt':look<.9&&!firing?'look':firing?'attack':'idle',stand=pose==='hurt'||pose==='look'||pose==='idle',path=stand?'r24/xi-guard.webp':'r5/xi-attack.png',frame=pose==='throw'?thrown<.28?1:3:pose==='attack'?gunnerFrame(p.shot,wait):pose==='idle'?0:pose==='look'&&lane!=='center'?1:2,flip=pose==='look'?lane!=='west':pose==='attack'?(this.actors.find(a=>a.id.startsWith('enemy-')&&a.action==='hurt')?.x??0)>x:pose==='throw'?p.bait==='east':false,im=this.lazy(path),bh=this.box(path,frame),hh=size/bh.h,cols=COLUMNS[path]??1,duck=hurt&&!c.reduced?Math.sin(Math.min(1,(now-this.hull.hit)/.45)*Math.PI)*size*.07:0;if(im)this.sprite(path,x,y+duck,hh*(im.width/cols)/im.height,hh,frame,'xi',pose,flip);
  if(thrown<.7&&key){const to=hatch(v,key as Lane),k=Math.min(1,thrown/.6),fx=x+(to.x-x)*k,fy=y-size*.8+(to.y-v.body*.6-y+size*.8)*k-Math.sin(k*Math.PI)*v.body*1.3;this.flame(fx,fy+v.body*.1,v.body*.3,now,1);this.lamp(fx,fy,v.body*1.2,FIRE,1.4);}
  const age=(wait-p.shot)/.1;if(firing&&age<1&&age>=0){this.pop(x-size*.18,y-size*.84,size*.34,age);this.lamp(x-size*.2,y-size*.8,v.body*1.9,MUZZLE,1.7*(1-age));}
 }
}
export {watchIdentity,watchPose,actualThreat,nightPresentation};
export type {FoeView};
