/** 守點和夜車的場景資料：畫好的燈在哪、地上哪裡是大門、餵食機、柵欄。數字都是背景圖上的比例，從原圖量的。 */
import type {RGB,Mood} from './light';
import type {Lane} from './journey';
export type Place={art:string;w:number;h:number;/** 橫放時露出圖的哪一段，0 上 1 下。 */anchor:number;/** 橫放時縱向壓到幾成，大門到柵欄才裝得下。 */squash?:number;gate:{v:number;half:number};hatch:{v:number;half:number;centre:number};line:number;lamps:[number,number,number,number][]};
const WARM:RGB=[1,.56,.22];
export const STATIONS:{tall:Place;wide:Place}[]=[
 {tall:{art:'r4/outpost-ready.webp',w:768,h:1152,anchor:.5,gate:{v:.225,half:.17},hatch:{v:.468,half:.29,centre:.505},line:.66,lamps:[[.26,.045,.30,1.1],[.75,.045,.30,1.1],[.06,.30,.17,.9],[.24,.205,.16,.8],[.08,.567,.20,1],[.12,.80,.20,1],[.19,.86,.15,.8]]},
  wide:{art:'r5/outpost-wide.webp',w:1280,h:488,anchor:.5,gate:{v:.31,half:.10},hatch:{v:.655,half:.225,centre:.49},line:.725,lamps:[[.365,.09,.42,1],[.60,.09,.42,1],[.115,.60,.34,.9],[.19,.27,.3,.8],[.66,.27,.3,.8],[.935,.60,.34,.9]]}},
 {tall:{art:'content-r2/coldstore.webp',w:1024,h:1536,anchor:.36,gate:{v:.275,half:.13},hatch:{v:.477,half:.197,centre:.507},line:.655,lamps:[[.205,.33,.18,1.1],[.30,.305,.16,1],[.10,.29,.15,.8],[.045,.385,.16,.9],[.26,.74,.17,1.1],[.74,.75,.17,1.1],[.94,.165,.15,.7]]},wide:null!},
 {tall:{art:'content-r2/lighthouse.webp',w:1024,h:1536,anchor:.40,gate:{v:.25,half:.15},hatch:{v:.457,half:.213,centre:.50},line:.67,lamps:[[.19,.23,.18,1],[.835,.225,.18,1],[.265,.80,.17,1.1],[.745,.80,.17,1.1],[.565,.03,.24,1.2]]},wide:null!}
];
STATIONS[1].wide={...STATIONS[1].tall,squash:.72,anchor:.46,line:.625};STATIONS[2].wide={...STATIONS[2].tall,squash:.72,anchor:.44,line:.62};
export const lampColor=WARM;
/** 一章一種傍晚：第一章橘色夕陽、第二章雪地藍灰、第三章血紅海邊。 */
export const DUSK:Mood[]=[
 {ambient:[.44,.42,.46],lift:[.012,.010,.028],gain:[1.16,1.06,.98],sat:1.10,vignette:.42,fog:.42,fogColor:[.17,.10,.07],fogTop:1,rain:0,ash:.55,ember:.55,relief:5,wind:1},
 {ambient:[.36,.46,.60],lift:[.004,.012,.034],gain:[1.06,1.10,1.16],sat:.94,vignette:.40,fog:.40,fogColor:[.15,.20,.26],fogTop:.8,rain:0,ash:1.25,ember:0,relief:5,wind:2.4},
 {ambient:[.46,.36,.40],lift:[.024,.004,.018],gain:[1.16,1.02,1.0],sat:1.10,vignette:.44,fog:.46,fogColor:[.17,.07,.07],fogTop:1,rain:.5,ash:.15,ember:.3,relief:6,wind:1.7}
];
/** 白天的公路：雪地最亮，海邊下雨。 */
export const DAY:Mood[]=[
 {ambient:[.86,.80,.74],lift:[.010,.012,.020],gain:[1.10,1.05,.98],sat:1.05,vignette:.34,fog:.34,fogColor:[.34,.29,.24],fogTop:1,rain:0,ash:.8,ember:.7,relief:4,wind:1.4},
 {ambient:[.72,.84,1.0],lift:[.004,.012,.026],gain:[1.04,1.08,1.14],sat:.92,vignette:.32,fog:.62,fogColor:[.42,.50,.58],fogTop:.9,rain:0,ash:1.5,ember:0,relief:4,wind:3},
 {ambient:[.62,.68,.76],lift:[.006,.012,.026],gain:[1.06,1.06,1.10],sat:.98,vignette:.40,fog:.48,fogColor:[.22,.26,.30],fogTop:.9,rain:1,ash:0,ember:0,relief:5,wind:2.4}
];
export const NIGHT:Mood[]=[
 {ambient:[.21,.21,.28],lift:[.004,.006,.022],gain:[1.12,1.04,.98],sat:1.04,vignette:.52,fog:.10,fogColor:[.07,.05,.05],fogTop:0,rain:0,ash:0,ember:.05,relief:6,wind:.4},
 {ambient:[.17,.23,.36],lift:[.002,.008,.032],gain:[1.04,1.08,1.16],sat:.98,vignette:.54,fog:.16,fogColor:[.05,.07,.11],fogTop:0,rain:0,ash:0,ember:0,relief:6,wind:.4},
 {ambient:[.24,.17,.24],lift:[.012,.002,.020],gain:[1.12,1.02,1.02],sat:1.04,vignette:.54,fog:.10,fogColor:[.08,.04,.05],fogTop:0,rain:0,ash:0,ember:.05,relief:6,wind:.4}
];
export type View={place:Place;w:number;h:number;k:number;ox:number;oy:number;line:number;/** 站在柵欄前的人有幾個畫面單位高。 */body:number;x:(u:number)=>number;y:(v:number)=>number};
/** 圖填滿整個畫面。橫放時露出大門到柵欄那一段，柵欄看不到就把衝線往上收，敵人才不會跑到畫面外。 */
export function stationView(chapter:number,w:number,h:number,bottom=0,right=0):View{
 const wide=w/h>1.25,place=STATIONS[chapter][wide?'wide':'tall'],q=place.squash??1,k=Math.max(w/place.w,h/(place.h*q)),body=Math.max(62,Math.min(w*.29,h*(wide?.27:.155))),spare=(place.w*k-w)/2,east=place.hatch.centre+place.hatch.half,/* 橫放右邊有一排按鈕：整張圖往左讓，東側的餵食機才點得到 */push=right?Math.max(0,Math.min(spare,(east*place.w*k-spare+body*.18)-(w-right))):0,ox=(w-place.w*k)/2-push,ph=place.h*k*q,oy=(h-ph)*place.anchor,x=(u:number)=>ox+u*place.w*k,y=(v:number)=>oy+v*ph,low=(h-bottom-oy)/ph;
 return {place,w,h,k,ox,oy,line:Math.max(place.hatch.v+.06,Math.min(place.line,low)),body,x,y};
}
/** 規則裡的位置（x 橫向、y 由遠到近）換成畫面上的地面位置和大小。遠的小、近的大，路面往大門收窄。 */
export function ground(v:View,x:number,y:number){
 const p=v.place,d=(y-30)/425,t=d/.6,side=(x-180)/105,near=Math.max(0,(d-.6)/.4),vv=d<=.6?p.gate.v+(p.hatch.v-p.gate.v)*Math.sign(t)*Math.abs(t)**1.18:p.hatch.v+(v.line-p.hatch.v)*near;
 const half=d<=.6?p.gate.half+(p.hatch.half-p.gate.half)*Math.max(0,t):p.hatch.half*(1+near*.12),u=p.hatch.centre+side*half;
 return {x:v.x(u),y:v.y(vv),scale:Math.max(.5,Math.min(1,.62+.23*Math.max(0,t)+(d>.6?.16*near:0)))};
}
export const LANE_X:Record<Lane,number>={west:75,center:180,east:285};
export const hatch=(v:View,lane:Lane)=>ground(v,LANE_X[lane],285);
