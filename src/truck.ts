import type {RGB} from './light';
import type {Renderer} from './render';

export const RIGS='r25/scene/trucks.webp';
type Rig={art:string;frame:number;x:number;y:number;glow:RGB;beam:RGB};
/** 燈的位置依車身圖量。改裝後的燈裝在護桿或駕駛艙上方，避免把光打在推鏟上。 */
const rigs:Rig[]=[
 {art:'r3/truck.png',frame:0,x:.084,y:.063,glow:[255,188,95],beam:[1,.78,.50]},
 {art:RIGS,frame:0,x:.096,y:.074,glow:[255,203,96],beam:[1,.79,.43]},
 {art:RIGS,frame:1,x:.126,y:.218,glow:[255,167,52],beam:[1,.68,.28]},
 {art:RIGS,frame:2,x:.132,y:.208,glow:[143,218,255],beam:[.56,.88,1]},
];
export function currentRig(level:number,loaded=true){return loaded&&rigs[level]?rigs[level]:rigs[0];}

/** 護航和守點共用同一套車。尺寸、碰撞和射擊判定都沿用原本的車體。 */
export function drawRig(r:Renderer,level:number,x:number,bottom:number,w:number,h:number,station:boolean,hull:number,t:number){
 const rig=currentRig(level,!!r.lazy(RIGS)),T=r.transform;
 r.sprite(rig.art,x,bottom,w,h,rig.frame,'truck','level-'+(rig===rigs[0]?0:level));
 const weak=station&&hull<35?.45+.55*Math.abs(Math.sin(t*9)*Math.sin(t*3.1)):1;
 const strength=station?weak:.95+.05*Math.sin(t*13),ly=bottom-h+rig.y*h;
 for(const side of [-1,1]){
  if(station&&side>0&&hull<60)continue;
  const lx=x+side*w*rig.x;
  r.glow(lx,ly,w*.2,rig.glow,strength);
  r.beams.push({x:(lx*T.scale+T.ox)/r.canvas.width,y:(ly*T.scale+T.oy)/r.canvas.height,
   angle:-Math.PI/2+side*(station?.17:.11),half:.25,
   length:station?w*1.83*T.scale/r.canvas.height:Math.min(.62,360*T.scale/r.canvas.height),
   color:rig.beam,power:(station?.62:1.5)*strength});
 }
}
