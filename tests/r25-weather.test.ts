import {expect,it} from 'vitest';
import {existsSync} from 'node:fs';
import {DAY,stationView} from '../src/scene';
import {visibleLamps,type Lamp} from '../src/light';
import {AIR_ART,fronts,outside,stationWeather} from '../src/weather';
import type {Renderer} from '../src/render';

it('三個場站分別用門火與夕照、貼地飛雪、燈塔與水面反射。省電模式也有',()=>{
 expect(existsSync('public/art/'+AIR_ART)).toBe(true);
 const drawn:string[]=[],flames:number[]=[];
 const ctx={
  save(){},restore(){},translate(){},rotate(){},scale(){},
  drawImage(_im:unknown,x:number,y:number){drawn.push([x>250?'右':'左',y>250?'下':'上'].join(''));}
 };
 const renderer={ctx,lazy:()=>({width:896,height:896}),glow(){},lamp(){},smoke(){},flame(){flames.push(1);},light:{level:0,active:false}} as unknown as Renderer;
 const art=[['右下','左上','右上'],['左下','左下'],['左上','右上']];
 for(const ch of [0,1,2]){
  drawn.length=0;
  stationWeather(renderer,ch,fronts(ch,1,false),stationView(ch,390,844),.4);
  expect(drawn).toEqual(art[ch]);
 }
 expect(flames).toHaveLength(2);
});

it('陣風會變，開啟減少動態後固定。天氣不會改寫下一段的基準色',()=>{
 for(const ch of [0,1,2]){
  const base=structuredClone(DAY[ch]);
  expect(fronts(ch,1,true)).toEqual(fronts(ch,8,true));
  const a=outside(DAY[ch],ch,fronts(ch,2,false)),b=outside(DAY[ch],ch,fronts(ch,6,false));
  const key=(['ember','ash','rain'] as const)[ch];
  expect(a[key]).not.toBeCloseTo(b[key],4);
  expect(DAY[ch]).toEqual(base);
 }
});

it('燈位額滿時，誘餌與命中火光優先於岸邊的固定照明，鏡頭外的燈不佔位置',()=>{
 const lamp:Lamp={x:.5,y:.6,r:.12,color:[1,.6,.28],power:1};
 const lamps=[{...lamp,x:2},...Array.from({length:12},()=>({...lamp,background:true})),lamp];
 const ready=visibleLamps(lamps,.46);
 expect(ready).toHaveLength(10);
 expect(ready[0]).toBe(lamp);
 expect(ready).not.toContain(lamps[0]);
});
