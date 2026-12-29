/** 公路和據點用同一陣風。雪片的位移是風速的積分，陣風轉強時畫面才不會跳。 */
import type {Mood, RGB} from './light';
import type {Renderer} from './render';
import type {View} from './scene';

export const AIR_ART='r25/scene/weather.webp';
type Layer='beam'|'water'|'drift'|'sparks';
const TILE:Record<Layer,[number,number]>={beam:[0,0],water:[1,0],drift:[0,1],sparks:[1,1]};
const ICE:RGB=[.26,.72,1], BEACON:RGB=[1,.76,.39], BLAZE:RGB=[1,.31,.065];
export function fronts(ch:number,time:number,reduced:boolean){
 const t=reduced?0:time;
 const gust=reduced?.5:(.5+.5*Math.sin(t*.79+ch))*(.78+.22*Math.sin(t*1.53+.7));
 const angle=reduced?0:Math.sin(t*.71)*.84;
 return {t,gust,angle,gleam:1-.9*Math.abs(angle),drift:t*.1-.055*Math.cos(t*.79+ch)};
}
type Front=ReturnType<typeof fronts>;
export function outside(m:Mood,ch:number,f:Front):Mood{
 const {gust,gleam}=f;
 if(ch===0)return {...m,ember:m.ember*(1.3+gust),fog:m.fog*(.9+.32*gust)};
 if(ch===1)return {...m,ash:m.ash*(1+gust*.7),fog:m.fog*(.76+.50*gust),sat:m.sat+.06*gust};
 return {...m,rain:m.rain*(.85+.75*gust),fog:m.fog*(.8+.40*gust),lift:[m.lift[0]+.018*gleam,m.lift[1]+.012*gleam,m.lift[2]]};
}

/** 彩色疊光只用貼圖。先畫在地面，敵人、乘客、裂冰和文字最後才進場。 */
function lightArt(r:Renderer,layer:Layer,x:number,y:number,w:number,h:number,opacity:number,angle=0,flip=false){
 const im=r.lazy(AIR_ART);
 if(!im||opacity<=.01)return;
 const [u,v]=TILE[layer],cw=im.width*.5,ch=im.height*.5,ctx=r.ctx;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,opacity);
 ctx.translate(x,y);if(angle)ctx.rotate(angle);if(flip)ctx.scale(-1,1);
 ctx.drawImage(im,u*cw+1,v*ch+1,cw-2,ch-2,layer==='beam'?0:-w/2,-h/2,w,h);
 ctx.restore();
}

/** 燒起來的翻車與門邊的火堆，風把熱煙往畫面右側帶。 */
export function roadsideFire(r:Renderer,f:Front,x:number,y:number,size:number){
 const {t,gust}=f, flicker=.89+.11*Math.sin(t*8)*Math.cos(t*3);
 r.lamp(x,y-size*.2,size*2.4,BLAZE,1.75*flicker);
 r.glow(x,y-size*.23,size*1.8,[255,92,22],.66*flicker);
 const count=r.light.level===2&&r.light.active?5:3;
 for(let i=0;i<count;i++){
  const a=(t*.31+i/count)%1;
  r.smoke(x+size*(a*a*(.5+gust)-.15),y-size*(.35+a*2.35),size*(.55+1.5*a),a,.54*(1-a*a));
 }
 r.flame(x-size*.13,y,size*.96,t,.88);
 r.flame(x+size*.18,y+size*.13,size*.72,t+.7,.85);
 lightArt(r,'sparks',x+size*.16,y-size*.89,size*1.7,size*2.4,.76*flicker);
}

/** 冰霧會從兩側吹進車道。風大時近地飛雪會把地面冷光打散。 */
function snowBank(r:Renderer,f:Front,x:number,y:number,w:number,flip=false){
 const {gust,t}=f;
 r.lamp(x,y,w*.58,ICE,.68+gust*.65);
 lightArt(r,'drift',x,y,w,w*.48,.36+gust*.37,0,flip);
 for(let i=0;i<3;i++){
  const a=(t*.26+i/3)%1;
  r.smoke(x+w*(.43-a*.83),y-w*a*.11,w*(.28+.3*a),a,.35*Math.sin(a*Math.PI)*(.5+gust));
 }
}

function beacon(r:Renderer,f:Front,x:number,y:number,length:number,tide:number){
 const {angle,gleam,t}=f, turn=Math.PI/2+angle;
 const dx=-Math.sin(angle),dy=Math.cos(angle),reach=length*.54;
 lightArt(r,'beam',x,y,length,length*.63,.30+.22*gleam,turn);
 const rx=x+reach*dx,ry=y+reach*dy;
 lightArt(r,'water',rx,ry,length*.3,length*(.32+.19*tide),(.2+.36*gleam)*(.9+.1*Math.cos(7*t)));
 r.glow(x,y,length*.14,[255,203,126],1.35);
 r.lamp(rx,ry,length*.32,BEACON,.46+.6*gleam);
}

export function roadWeather(r:Renderer,ch:number,f:Front){
 const left=r.roadX(0),width=r.roadX(360)-left,s=Math.min(width,560);
 if(ch===1){
  snowBank(r,f,left+width*.86,66,s*.92,true);
  snowBank(r,f,left+width*.13,434,s*.69);
 }else if(ch===2){
  // 光源在畫面右上方外海。不同長寬比都從畫面外打進來。
  const {scale,oy}=r.transform,angle=.55+f.angle*.48;
  beacon(r,{...f,angle},left+width*1.02,-oy/scale-18,r.canvas.height/scale*1.12,.84);
 }
}

export function stationWeather(r:Renderer,ch:number,f:Front,v:View,tide:number){
 const {x,y,body,w,h}=v;
 if(ch===0){
  const wide=w/h>1.25;
  roadsideFire(r,f,Math.max(x(wide?.122:.07),body*.12),y(wide?.67:.56),body*.74);
  // 日落的光從門縫灑下，倒映在濕地上。
  const cx=x(wide?.482:.505),gate=y(v.place.gate.v);
  lightArt(r,'beam',cx,gate,body*3.8,body*1.8,.38,Math.PI/2);
  lightArt(r,'water',cx,gate+body*.8,body*.98,body*1.7,.65);
 }else if(ch===1){
  snowBank(r,f,w-body*1.4,y(v.place.gate.v),body*3.1,true);
  snowBank(r,f,body*.94,y(v.line),body*2.2);
 }else{
  beacon(r,f,x(.565),y(.03),y(v.line+.13)-y(.03),tide);
 }
}

/** 最省模式仍有車燈照在路上。使用燈塔同一張散射光束，亮度低於主光。 */
export function plainHeadlights(r:Renderer){
 const {ox,oy,scale}=r.transform,{width,height}=r.canvas;
 for(const b of r.beams){
  const reach=height*b.length/scale;
  lightArt(r,'beam',(b.x*width-ox)/scale,(b.y*height-oy)/scale,reach,reach*.48,b.power*.14,b.angle);
 }
}

/** 低耗電畫面沒有著色器。從同一張天氣圖解出雨絲與雪片，夜車只疊在窗外。 */
export class Precipitation {
 private masks=new Map<number,HTMLCanvasElement>();
 private mask(air:HTMLImageElement,ch:number){
  const hit=this.masks.get(ch);if(hit)return hit;
  const cv=document.createElement('canvas');cv.width=air.naturalWidth;cv.height=air.naturalHeight;
  const q=cv.getContext('2d',{willReadFrequently:true})!;q.drawImage(air,0,0);
  const rgba=q.getImageData(0,0,cv.width,cv.height),d=rgba.data;
  const color=[[255,151,54],[211,235,255],[159,194,225]][ch],channel=ch===2?1:2;
  for(let i=0;i<d.length;i+=4){
   d[i+3]=Math.min(255,d[i+channel]*(ch===2?.83:2.4));
   d[i]=color[0];d[i+1]=color[1];d[i+2]=color[2];
  }
  q.putImageData(rgba,0,0);this.masks.set(ch,cv);return cv;
 }
 clear(){this.masks.clear();}
 paint(r:Renderer,ctx:CanvasRenderingContext2D,ch:number,f:Front,w:number,h:number,window=false){
  const air=r.images.get('r24/air.webp');if(!air)return;
  const im=this.mask(air,ch),{t,drift,gust}=f,unit=Math.max(h,w*.58),rain=ch===2;
  const tile=(s:number,dx:number,dy:number,opacity:number)=>{
   const size=Math.ceil(unit*s);
   const x0=Math.floor((dx-Math.floor(dx)-1)*size),y0=Math.floor((dy-Math.floor(dy)-1)*size);
   ctx.globalAlpha=opacity;
   for(let y=y0;y<h;y+=size)for(let x=x0;x<w;x+=size)ctx.drawImage(im,x,y,size,size);
  };
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';
  if(rain)tile(1.02,t*.21,t*1.41,.29+gust*.20);
  else if(ch===1)tile(.87,-drift,t*.096,.62+.28*gust);
  else tile(1.12,drift*.58,-t*.12,.74);
  if(!window&&ch===1&&r.light.level!==0)tile(.57,-drift*.81+.5,t*.13,.5);
  ctx.restore();
 }
}
