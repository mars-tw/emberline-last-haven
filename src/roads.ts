import type {Campaign} from './campaign';
import type {Renderer} from './render';

// 三趟接駁。舊進度已有段落和行車秒數，換裝置或讀檔也會走到同一處。
const roads = [
  {id:'city',     name:'南岸舊城', time:'清晨', weather:'飛灰', atmosphere:0, overlap:106},
  {id:'mountain', name:'杉嶺山路', time:'上午', weather:'山雨', atmosphere:2, overlap:128},
  {id:'tunnel',   name:'引水隧道', time:'午後', weather:'滴水', atmosphere:0, overlap: 82},
  {id:'snow',     name:'白霜冰湖', time:'清晨', weather:'飛雪', atmosphere:1, overlap:120},
  {id:'coast',    name:'潮汐棧橋', time:'拂曉', weather:'風雨', atmosphere:2, overlap: 78},
] as const;

export const ROUTE_ART = roads.map(road => 'u10/roads/'+road.id+'.webp');
function routeIndex(c:Campaign) {
  if (c.segment>=6) return 4;
  if (c.segment>=3) return 3;
  return c.progress.time<16 ? 0 : c.progress.time<32 ? 1 : 2;
}
export function routeAt(c:Campaign) { return roads[routeIndex(c)]; }

// 只存上下銜接的窄條。原圖照常畫在下面，即使系統回收畫布，也不會露出黑線。
const joins = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
function join(image:HTMLImageElement, height:number) {
  const old=joins.get(image);
  if (old) return old;
  const strip=document.createElement('canvas');
  strip.width=image.width;
  strip.height=height;
  const paint=strip.getContext('2d');
  if (!paint) return;
  paint.drawImage(image,0,height-image.height);
  for (let y=0; y<height; y++) {
    const t=y/(height-1);
    paint.globalAlpha=t*t*(3-2*t);
    paint.drawImage(image,0,y,image.width,1,0,y,image.width,1);
  }
  strip.addEventListener('contextrestored',()=>joins.delete(image));
  joins.set(image,strip);
  return strip;
}

/** 和舊路面一樣用畫布實際像素，路肩、接人、裂冰和浪線沿用原來的座標。 */
export function drawRoute(r:Renderer,c:Campaign,w:number,h:number,unit:number) {
  const i=routeIndex(c), path=ROUTE_ART[i], art=r.lazy(path);
  const time=c.progress.time, scroll=time*(c.reduced ? .55 : 1);
  if (!art) {
    r.road(w,h,scroll,Math.floor(c.segment/3),unit);
    return;
  }
  r.sceneArt=path;
  const ctx=r.ctx, period=Math.ceil(Math.max(h,1.45*w));
  const offset=Math.round(scroll*52*unit)%period;
  function draw(image:HTMLImageElement,index:number) {
    const overlap=roads[index].overlap;
    const body=image.height-overlap;
    const strip=join(image,overlap), sh=Math.round(period*overlap/body);
    // 相鄰的兩片共用整數座標，避免捲動時露出半透明的接縫。
    for(let y=offset-period; y<h; y+=period) {
      // 疊印時不重畫銜接區，避免同一個位置套用兩次透明度。
      if (strip && ctx.globalAlpha<1) {
        ctx.drawImage(image,0,overlap,image.width,body-overlap,0,y+sh,w,period-sh);
      } else {
        ctx.drawImage(image,0,0,image.width,body,0,y,w,period);
      }
      if (strip && y+sh>0) ctx.drawImage(strip,0,y,w,sh);
    }
  }
  // 換景只在兩段交界短暫疊印，人物和所有操作一直都在前景。
  const boundary=time<24?16:32;
  const mix=(time-boundary+.4)/.8;
  if (c.segment===0 && !c.reduced && mix>0 && mix<1) {
    const from=boundary===16?0:1;
    const before=r.lazy(ROUTE_ART[from]), after=r.lazy(ROUTE_ART[from+1]);
    if (before && after) {
      draw(before,from);
      ctx.save();
      ctx.globalAlpha=mix*mix*(3-2*mix);
      draw(after,from+1);
      ctx.restore();
      return;
    }
  }
  draw(art,i);
}
