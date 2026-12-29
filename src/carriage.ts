/** 夜車車廂：插圖拆成好幾層在動。窗外的景一直往後流，吊燈跟著車晃，影子跟著燈走，人會呼吸。
 * 東西在窗邊時，玻璃外看得到黑影和眼睛，玻璃會裂；在車頂時，吊燈猛晃、鐵皮掉灰。沒開聲音也看得出是哪一邊。 */
import {actualThreat,beastWave,nightPresentation,watchIdentity,watchPose,LIGHT_SECONDS,type Campaign} from './campaign';
import type {Actor,Renderer} from './render';
import type {RGB} from './light';
import MAP from './carriage-map.json';
import {fronts} from './weather';
type Layout={size:number[];glass:number[];lamps:number[][];hooks:number[][]};
const NAMES=['train','train-frost','train-sea'],LAMP:RGB=[1,.60,.26],STOVE:RGB=[1,.38,.12];
/** 三章月光從窗外進來的顏色。 */
const MOON:RGB[]=[[.34,.46,.72],[.42,.62,.98],[.80,.34,.42]];
/** 車輪壓過接縫：每 1.36 秒兩下。聲音和畫面用同一個拍子。 */
export const JOINT_SECONDS=1.36;
export const joint=(time:number)=>{const a=time%JOINT_SECONDS;return Math.max(0,1-a/.12)+Math.max(0,1-Math.abs(a-.22)/.12)*.7;};
const BEAST_EYE=[[.29,.57],[.39,.36],[.42,.31],[.47,.31],[.44,.33],[.45,.56],[.41,.61],[.22,.57]];
export class Carriage{
 alarm=0;state={window:0,roof:0,threat:'',swing:0,scroll:0,cracks:0,flash:0};
 private eyes:number[][]=[];private box={x:0,y:0,k:1,w:1,h:1};private map:Layout=MAP.tall as Layout;private pane=document.createElement('canvas');private shades=new Map<string,HTMLCanvasElement>();
 private swing=0;private speed=0;private last=0;private near={window:0,roof:0};private pose={path:'',frame:0,from:'',fromFrame:0,at:0};
 refresh(){this.shades.clear();}
 warm(r:Renderer,ch:number,soon:boolean){if(soon)for(const t of ['','-wide'])for(const n of [NAMES[ch],'glass',`lamp-${ch}`,`frost-${ch}`])r.lazy(`r24/${n}${t}.webp`);if(soon)for(const n of ['u7/rack.webp','r24/beast.webp',`r24/view-${ch}.webp`,'r24/view-near.webp','r22/ice-crack-wide.webp'])r.lazy(n);}
 hit(x:number,y:number,actors:Actor[]):'roof'|'window'|'passenger'|null{
  const an=actors.find(a=>a.id==='an'||a.id==='watch-2');if(an&&Math.abs(x-an.x)<Math.max(26,an.visibleWidth/2)&&y<an.y&&y>an.y-Math.max(48,an.visibleHeight))return 'passenger';
  const g=this.map.glass,b=this.box,u=(x-b.x)/b.k,v=(y-b.y)/b.k;return u<g[2]+20&&v>g[1]-10&&v<g[3]+20?'window':v<this.map.size[1]*.28?'roof':null;
 }
 private shade(r:Renderer,path:string):HTMLCanvasElement|null{const hit=this.shades.get(path);if(hit)return hit;const im=r.images.get(path);if(!im)return null;const k=Math.min(1,150/im.height),cv=Object.assign(document.createElement('canvas'),{width:Math.max(1,Math.round(im.width*k)),height:Math.round(im.height*k)}),q=cv.getContext('2d')!;q.drawImage(im,0,0,cv.width,cv.height);q.globalCompositeOperation='source-in';q.fillStyle='#07070b';q.fillRect(0,0,cv.width,cv.height);this.shades.set(path,cv);return cv;}
 /** 呼吸：腰以下不動，胸口到頭跟著吸氣抬起來。一條一條畫，邊界連續，看不出接縫。 */
 private breathe(r:Renderer,path:string,cols:number,frame:number,x:number,y:number,w:number,h:number,time:number,rate:number,depth:number,alpha=1){
  const im=r.images.get(path);if(!im||alpha<=.01)return;const ctx=r.ctx,fw=im.width/cols,inhale=(Math.sin(time*rate)+.22*Math.sin(time*rate*2))*depth*h,rows=30,old=ctx.globalAlpha;ctx.globalAlpha=old*alpha;
  const lift=(t:number)=>{const q=Math.max(0,Math.min(1,(.66-t)/.34));return inhale*q*q*(3-2*q);};
  for(let i=0;i<rows;i++){const t0=i/rows,t1=(i+1)/rows,y0=y-h+t0*h-lift(t0),y1=y-h+t1*h-lift(t1),chest=1+Math.max(0,inhale)/h*.55*Math.exp(-(((t0-.42)/.13)**2));ctx.drawImage(im,frame*fw,t0*im.height,fw,im.height/rows,x-w*chest/2,y0,w*chest,y1-y0+.6);}
  ctx.globalAlpha=old;
 }
 /** 巨獸的後兩排是起身、舉爪、拍落和收勢。對著同一隻眼睛對位，玻璃後仍看得到爪子換邊。 */
 private giant(r:Renderer,q:CanvasRenderingContext2D,W:number,H:number,w:number,t:number){
  const body=r.images.get('r24/beast.webp'),gl=r.images.get('r24/glow.webp'),fog=r.images.get('r24/smoke.webp');
  if(!body)return;
  const f=this.state.flash,i=Math.floor(t*7)%8,u=body.width/4;
  const [ex,ey]=BEAST_EYE[i],s=Math.min(H*1.75,Math.max(W*1.42,H*1.23));
  const x=W*(.42+(ex-.4)*.35)-s*ex,y=H*(.40+(1-w)*.86+(ey-.48)*.48)-s*ey;
  const paint=()=>q.drawImage(body,i%4*u,(2+(i>>2))*u,u,u,x,y,s,s);
  if(f>.02&&gl){q.save();q.globalCompositeOperation='lighter';q.globalAlpha=f*.85;q.drawImage(gl,-W*.9,-H*.9,W*2.8,H*2.6);q.restore();}
  paint();
  if(f>.02){q.save();q.globalCompositeOperation='lighter';q.globalAlpha=f*.75;paint();q.restore();}
  const px=x+s*ex,py=y+s*ey;
  this.eyes=[[px/W,py/H,.12]];
  if(fog)for(const o of [0,.5]){
   const a=(t*.42+o)%1,j=6+Math.floor(a*22),z=H*(.14+a*.38);
   q.globalAlpha=.62*Math.sin(Math.min(1,a*1.6)*Math.PI*.62)*(1-a*a);
   q.drawImage(fog,j%8*fog.width/8,Math.floor(j/8)*fog.height/5,fog.width/8,fog.height/5,px-z*.48,py+s*.065-z*.4,z,z);
  }
  q.globalAlpha=1;
 }
 private window(r:Renderer,c:Campaign,ch:number,tag:string,now:number,dpr:number,still:boolean){
  const g=this.map.glass,b=this.box,gw=g[2]-g[0],gh=g[3]-g[1],W=Math.max(1,Math.round(gw*b.k*dpr)),H=Math.max(1,Math.round(gh*b.k*dpr)),mask=r.images.get(`r24/glass${tag}.webp`),view=r.images.get(`r24/view-${ch}.webp`);if(!mask||!view)return;this.eyes=[];const cv=this.pane;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  const q=cv.getContext('2d')!,t=still?0:now,p=c.progress;q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,W,H);
  const strip=(im:HTMLImageElement,h:number,y:number,speed:number)=>{const w=im.width*h/im.height,off=(t*speed*W)%w;for(let x=-off;x<W;x+=w)q.drawImage(im,x,y,w+1,h);};this.state.scroll=t*.9*W;
  if(ch<2)strip(view,H*1.12,-H*.06+joint(t)*H*.006,.055);else{/* 最後一段看得到燈塔，一波比一波近 */const near=p.started?Math.min(1,(p.wave-1+Math.min(1,p.time/40))/3):0,h=H*(1.04+near*.55),w=view.width*h/view.height,x=W*.60-w*.56+Math.sin(t*.11)*W*.03,y=-H*.02-near*H*.05+Math.sin(t*.8)*H*.006,glow=r.images.get('r24/glow.webp');q.drawImage(view,x,y,w,h);if(glow){const bx=x+w*.56,by=y+h*.16,beam=.12+.7*Math.max(0,Math.sin(t*.75))**6;q.save();q.globalCompositeOperation='lighter';q.globalAlpha=beam;q.drawImage(glow,bx-W*1.6,by-H*.3,W*3.2,H*.6);q.restore();}}
  // 遠遠跟著列車跑的那隻大的，三章都在，越後面越近。牠貼上來以後，遠處就沒有牠了。
  const far=!beastWave(c)&&p.dawn===undefined?r.images.get('r24/beast.webp'):null;
  if(far){
   const s=H*[.62,.81,1.04][ch],i=Math.floor(t*10)%8,u=far.width/4;
   q.globalAlpha=[.46,.58,.74][ch];
   q.drawImage(far,i%4*u,(i>>2)*u,u,u,W*(.44+.13*Math.sin(t*.23))-s/2,H*[.78,.82,.90][ch]-s*.91,s,s);
   q.globalAlpha=1;
  }
  const near=r.images.get('r24/view-near.webp');if(near)strip(near,H*.62,H*.42,1.9);
  // 風雪留在窗外，不能蓋到車內人物或是貼窗的敵人。
  r.precipitation.paint(r,q,ch,fronts(ch,t,still),W,H,true);
  // 貼在玻璃上的東西：從底下爬上來，手一下一下拍。
  const w=this.near.window;if(w>.02&&beastWave(c))this.giant(r,q,W,H,w,t);else if(w>.02){const cell=r.silhouette('shambler','attack',0,still?.4:t*.85);if(cell){const s=H*1.18,x=W*.52+Math.sin(t*1.3)*W*.05,y=H*(1.62-.62*w);q.globalAlpha=.96;q.drawImage(cell.canvas,x-s*.5,y-s,s,s);q.globalAlpha=1;const e=cell.eyes;if(e){const gl=r.images.get('r24/glow.webp');if(gl){q.save();q.globalCompositeOperation='lighter';for(const [ex,ey] of e){const e=s*.14;q.drawImage(gl,x+(ex-.5)*s-e/2,y+(ey-1)*s-e*.4,e,e*.8);}q.restore();}}}}
  const snow=r.images.get('r24/frost-'+ch+tag+'.webp');if(snow){q.globalAlpha=.88;q.drawImage(snow,0,0,W,H);q.globalAlpha=1;}
  // 撞過幾次，玻璃就裂幾層。
  const hits=this.state.cracks,crack=r.images.get('r22/ice-crack-wide.webp');if(hits&&crack){const n=Math.min(5,1+hits);q.globalAlpha=.85;q.drawImage(crack,n*crack.width/6,crack.height*.18,crack.width/6,crack.height*.55,W*.08,H*.04,W*.98,H*.94);q.globalAlpha=1;}
  q.globalCompositeOperation='destination-in';q.drawImage(mask,0,0,W,H);q.globalCompositeOperation='source-over';
  r.ctx.drawImage(cv,b.x+g[0]*b.k,b.y+g[1]*b.k,gw*b.k,gh*b.k);for(const [ex,ey,z] of this.eyes)if(ex>.02&&ex<.98&&ey>.02&&ey<.98)r.glow(b.x+(g[0]+ex*gw)*b.k,b.y+(g[1]+ey*gh)*b.k,z*gh*b.k,[255,74,30],1.15*(1-this.state.flash*.6),.7);
 }
 draw(r:Renderer,c:Campaign,w:number,h:number,now:number):string{
  const ch=Math.floor(c.segment/3),wide=w/h>=1.25,tag=wide?'-wide':'',art=`r24/${NAMES[ch]}${tag}.webp`,im=r.lazy(art);this.map=(wide?MAP['-wide']:MAP.tall) as Layout;this.warm(r,ch,true);const p=c.progress,ctx=r.ctx,dpr=r.transform.dpr,still=c.reduced,t=still?0:now;this.alarm=0;if(!im)return art;
  const event=nightPresentation(c),huge=beastWave(c)||p.dawn!==undefined,lit=p.dawn?Math.min(1,p.dawn/LIGHT_SECONDS):0,zone=p.dawn!==undefined?'roof':event?.threat??actualThreat(c),live=p.started&&c.screen==='play',hot=event?.phase==='impact',safe=!!event&&(event.outcome==='countered'||event.outcome==='blocked')&&!hot&&event.phase!=='selected',dt=Math.max(0,Math.min(.1,now-this.last));this.last=now;
  // 越接近撞上來，東西越靠近。
  const close=live?(event?safe?0:1:huge?Math.max(0,1-lit*1.9):Math.max(.25,Math.min(1,1.15-p.warning/14))):0,ease=(v:number,to:number)=>v+(to-v)*Math.min(1,dt*2.6);this.near.window=ease(this.near.window,zone==='window'?close:0);this.near.roof=ease(this.near.roof,zone==='roof'?close:0);
  const seen=p.night?.voyage?.inspectedIds??[];if(!p.started&&c.screen==='play'&&seen.some(id=>id.endsWith('window-silhouette'))){if(zone==='window')this.near.window=Math.max(this.near.window,.34);else this.near.roof=Math.max(this.near.roof,.30);}
  this.state={...this.state,window:this.near.window,roof:this.near.roof,threat:live?zone:'',cracks:zone==='window'||p.impacts?Math.min(4,p.impacts):0};
  // 最後一夜：海上的閃電，兩下一組。玻璃外那隻東西只有這時候看得到臉。
  const beat=now%3.4;this.state.flash=huge&&!lit?still?.5:Math.max(beat<.09?1:Math.exp(-(beat-.09)*16),beat>.22?Math.exp(-(beat-.22)*3.4)*.95:0):0;
  // 吊燈是真的擺：車晃、車頂被踩、被撞，都會推它一下。
  const push=joint(t)*.35+this.near.roof*(Math.sin(t*7.7)+Math.sin(t*12.3))*2.2+(hot?Math.sin(now*31)*9:0);this.speed+=(-26*this.swing-1.5*this.speed+push+Math.sin(t*.9)*.35)*dt;this.swing=still?0:Math.max(-.30,Math.min(.30,this.swing+this.speed*dt));this.state.swing=this.swing;
  const k=Math.max(w/im.width,h/im.height),jolt=hot&&!still?Math.sin(now*52)*h*.008:0,sway=still?0:Math.sin(t*1.1)*w*.0022+joint(t)*h*.0012,b=this.box={x:(w-im.width*k)*(wide?.5:.04)+sway*1.4,y:(h-im.height*k)*(wide?.18:.5)+jolt+joint(t)*h*.0016,k,w:im.width*k,h:im.height*k};
  const grow=1.012;ctx.save();ctx.translate(w/2,h/2);ctx.scale(grow,grow);ctx.translate(-w/2,-h/2);ctx.drawImage(im,b.x,b.y,b.w,b.h);this.window(r,c,ch,tag,now,dpr,still);
  // 新車裝在臥鋪上方的設備。後牆、窗、吊燈和乘客各自保留原來的景深。
  const rack=c.level?r.lazy('u7/rack.webp'):null;
  if(rack){
   const [start,end]=[[50,448],[453,845],[850,1226]][c.level-1];
   const rx=b.x+(wide?485:252)*k,ry=b.y+(wide?199:355)*k,rw=(wide?410:395)*k,rh=(wide?114:145)*k;
   ctx.drawImage(rack,0,start,rack.width,end-start,rx,ry,rw,rh);
   const cold=c.level===3;
   const indicator:RGB=cold?[.25,.68,1]:[1,.49,.15];
   const pulse=hot?.9:live&&p.warning<3&&!still?.34*Math.sin(t*13):0;
   for(const u of cold?[.13,.87]:[.5])r.lamp(rx+rw*u,ry+rh*.49,rw*.31,indicator,.7+pulse);
  }
  const hook=this.map.hooks[ch],lb=this.map.lamps[ch],lamp=r.images.get(`r24/lamp-${ch}${tag}.webp`),hx=b.x+hook[0]*k,hy=b.y+hook[1]*k;if(lamp){ctx.save();ctx.translate(hx,hy);ctx.rotate(this.swing);ctx.drawImage(lamp,(lb[0]-hook[0])*k,(lb[1]-hook[1])*k,(lb[2]-lb[0])*k,(lb[3]-lb[1])*k);ctx.restore();}
  const len=((lb[1]+lb[3])/2-hook[1]+8)*k,ang=Math.atan2(((lb[0]+lb[2])/2-hook[0])*k,len)-this.swing,fx=hx+Math.sin(ang)*len,fy=hy+Math.cos(ang)*len;
  // 快撞上來、被撞的時候，燈會一明一滅。
  const wobble=still?1:.90+.06*Math.sin(t*9.1)+.05*Math.sin(t*23.7)*Math.sin(t*3.1),fail=!still&&live&&(hot||close>.8)?(Math.sin(now*37)*Math.sin(now*11.3)>.35?.30:1):1,power=wobble*fail,unit=Math.min(b.h,h*1.2);
  r.lamp(fx,fy,unit*.78,LAMP,2.05*power);r.glow(fx,fy,unit*.16,[255,170,84],.75*power);
  const stove=wide?[.934,.75]:[.972,.835],sx=b.x+stove[0]*b.w,sy=b.y+stove[1]*b.h,burn=still?1:.86+.14*Math.sin(t*6.7)*Math.sin(t*2.9);r.lamp(Math.min(sx,w+10),sy,unit*.46,STOVE,1.5*burn);
  const g=this.map.glass,gx=b.x+(g[0]+(g[2]-g[0])*.62)*k,gy=b.y+(g[1]+g[3])/2*k,pass=still?1:.82+.18*Math.sin(t*1.7)*Math.sin(t*.63);r.lamp(gx+w*.03,gy,unit*.58,MOON[ch],1.05*pass*(1-.45*this.near.window));
  if(this.state.flash>.02)r.lamp(gx,gy,unit*1.15,[.74,.86,1],3.4*this.state.flash);
  this.people(r,c,ch,w,h,now,wide,{x:fx,y:fy},power,zone,live,!!hot);
  // 車頂：一步一步踩過去，灰從爪痕掉下來。
  const top=b.y+(wide?.10:.085)*b.h,cx=b.x+(wide?.49:.56)*b.w;if(this.near.roof>.05)for(let i=0;i<4;i++){const a=((t*.55)+i*.25)%1,dx=((i*.37+Math.floor(t*.55+i*.25)*.31)%1-.5)*b.w*.42;r.smoke(cx+dx,top+a*b.h*.22,unit*(.06+a*.13),.25+a*.6,this.near.roof*.72*(1-a));if(!still&&this.near.roof>.3)r.pop(cx+dx,top,unit*.05,a*3);}
  if(event&&event.phase!=='selected'){const age=event.age-(event.choice?.45:0),x=zone==='window'?gx:cx,y=zone==='window'?gy:top;r.pop(x,y,unit*.42,age/.32);for(let i=0;i<5;i++)r.smoke(x+(i-2)*unit*.07,y+unit*.04*(i%2),unit*(.16+Math.max(0,age)*.22),Math.min(.99,.2+Math.max(0,age)*.6),.65*Math.max(0,1-age/1));r.lamp(x,y,unit*.7,event.outcome==='damaged'?[1,.44,.18]:[.72,.92,1],2.6*Math.max(0,1-age/.4));if(hot&&event.outcome==='damaged')this.alarm=.5;}
  // 燈塔照過來：一道白光從窗戶掃進整節車廂，再慢慢退成清晨的顏色。
  if(lit>0){const sweep=Math.sin(Math.min(1,lit*1.25)*Math.PI),dawnlight=Math.max(0,lit-.45);r.lamp(gx+(cx-gx)*Math.min(1,lit*1.6),gy,unit*1.5,[1,.97,.86],5.2*sweep);r.lamp(gx,gy,unit*1.3,[1,.86,.64],1.9*dawnlight);r.glow(gx,gy,unit*1.2,[255,246,214],.9*sweep);if(!still&&lit<.5)for(let i=0;i<5;i++)r.smoke(cx+(i-2)*unit*.10+Math.sin(i*5)*unit*.03,top+unit*(.03+.03*(i%3))*(1+lit*4),unit*(.11+.05*(i%2)+lit*.3),Math.min(.95,.12+i*.09+lit),.42*(1-lit*1.9));}
  ctx.restore();return art;
 }
 private people(r:Renderer,c:Campaign,ch:number,w:number,h:number,now:number,wide:boolean,lamp:{x:number;y:number},power:number,zone:string,live:boolean,hot:boolean){
  const p=c.progress,ctx=r.ctx,t=c.reduced?0:now,duty=watchIdentity(c),pose=watchPose(c),floor=h-r.inset.bottom-(wide?-h*.05:h*.012),tall=Math.min(wide?h*.72:h*.37,w*(wide?.30:.62)),x0=w*(wide?.60:.655),event=nightPresentation(c),roof=zone==='roof',seen=(p.night?.voyage?.inspectedIds??[]) as string[];
  const shadow=(path:string,cols:number,frame:number,x:number,y:number,sw:number,sh:number)=>{const im=this.shade(r,path);if(!im)return;const dx=x-lamp.x,far=1.16,ox=dx*.16,old=ctx.globalAlpha;ctx.globalAlpha=old*.42*power;ctx.drawImage(im,frame*im.width/cols,0,im.width/cols,im.height,x-sw*far/2+ox,y-sh*far-(y-sh-lamp.y)*.03,sw*far,sh*far);ctx.globalAlpha=old;};
  const put=(id:string,action:string,path:string,cols:number,frame:number,x:number,y:number,visible:number,rate:number,depth:number)=>{
   const im=r.lazy(path);if(!im)return;const box=r.box(path,frame),dh=visible/box.h,dw=dh*(im.width/cols)/im.height;r.contactShadow(x,y-2,dw*.42,dw*.12,.8);shadow(path,cols,frame,x,y,dw,dh);
   // 換姿勢用 0.18 秒疊化，不會跳。
   if(id!=='an'){const q=this.pose;if(q.path!==path||q.frame!==frame){q.from=q.path;q.fromFrame=q.frame;q.path=path;q.frame=frame;q.at=now;}const k=Math.min(1,(now-q.at)/.18);if(k<1&&q.from){const fi=r.images.get(q.from),fc=COLS[q.from]??1;if(fi){const fb=r.box(q.from,q.fromFrame),fh=visible/fb.h;this.breathe(r,q.from,fc,q.fromFrame,x,y,fh*(fi.width/fc)/fi.height,fh,t,rate,depth,1-k*k);}}this.breathe(r,path,cols,frame,x,y,dw,dh,t,rate,depth,Math.max(.35,k));}
   else this.breathe(r,path,cols,frame,x,y,dw,dh,t,rate,depth);
   r.actors.push({id,action,frame,path,x,y,visibleWidth:dw*box.w,visibleHeight:visible});
   if(ch===1&&!c.reduced){const a=(t*rate/6.283)%1;if(a<.6)r.smoke(x-dw*.10-a*visible*.10,y-visible*.80-a*visible*.10,visible*(.07+a*.18),.3+a*.5,.26*(1-a/.6));}
  };
  if(c.relay[String(ch)]==='rescue'&&ch===1){const here=(id:string)=>!!c.cast[1]?.includes(id)&&!['left','parted','missed'].includes(c.roster[id]?.status??'aboard'),sy=floor-tall*.52,s=tall*.52;if(here('lin'))put2(this,r,'support-lin',0,w*(wide?.44:.42),sy,s);if(here('he'))put2(this,r,'support-he',1,w*(wide?.78:.86),sy,s);}
  function put2(self:Carriage,q:Renderer,id:string,frame:number,x:number,y:number,s:number){const path='content-r16/rescue-support.webp',im=q.lazy(path);if(!im)return;const dh=s/q.box(path,frame).h,dw=dh*(im.width/2)/im.height;q.contactShadow(x,y,dw*.3,dw*.09,.7);self.breathe(q,path,2,frame,x,y,dw,dh,t+frame*1.7,1.5,.010);q.actors.push({id,action:'help',frame,path,x,y,visibleWidth:dw,visibleHeight:s});}
  r.lamp(x0-tall*.25,floor-tall*.72,tall*1.05,LAMP,.62*power);r.lamp(w*(wide?.40:.21),floor-tall*.4,tall*.7,LAMP,.34*power);
  const look=live?(roof?2:1):seen.some(q=>q.endsWith('window-silhouette'))?(roof?2:1):Math.floor(t/7)%2;
  if(duty.person===1){const block=pose==='block',path=block?(roof?'content-r9/xi-roof.webp':'content-r6/xi-brace.webp'):'r24/xi-watch.webp';put('xi',block?'block':hot?'react-'+zone:'listen',path,block?1:4,block?0:pose==='hurt'?3:look,x0,floor,tall,live?2.1:1.35,.012);}
  else if(duty.person===0){const block=pose==='block',path=block?'content-r14/laoxi-watch.webp':'content-r15/laoxi-duty.webp';put('watch-0',pose,path,block?1:2,block?0:pose==='hurt'?1:0,x0,floor,tall,live?1.9:1.2,.012);}
  else if(event?.phase==='blocked'&&roof)put('watch-2','block','content-r14/an-duty.webp',2,1,x0,floor,tall,1.8,.012);
  else put('watch-2',pose==='block'?'block':'listen','r3/an-poses.png',4,pose==='block'?3:look?2:0,x0,floor,tall,live?1.9:1.3,.012);
  if(duty.person!==2)put('an','rest','content-r14/an-duty.webp',2,0,w*(wide?.40:.21),floor-(wide?tall*.02:tall*.05),tall*.66,.95,.017);
 }
}
const COLS:Record<string,number>={'r24/xi-watch.webp':4,'r3/an-poses.png':4,'content-r14/an-duty.webp':2,'content-r15/laoxi-duty.webp':2};
