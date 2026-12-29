import {expect,it} from 'vitest';
import {existsSync} from 'node:fs';
import {currentRig,drawRig,RIGS} from '../src/truck';
import type {Renderer} from '../src/render';
import type {Beam} from '../src/light';

it('看得到原車、護桿、推鏟和白甲三種整備。護航與守點共用裝備，車體不變大',()=>{
 const truck=new Set<string>();
 for(let level=0;level<=3;level++){
  const rig=currentRig(level),beams:Beam[]=[],poses:unknown[][]=[];
  expect(existsSync('public/art/'+rig.art)).toBe(true);
  truck.add(rig.art+'#'+rig.frame);
  const r={canvas:{width:400,height:800},transform:{scale:1,ox:0,oy:0},lazy:()=>true,sprite:(...p:unknown[])=>poses.push(p),glow:()=>{},beams} as unknown as Renderer;
  for(const station of [false,true])drawRig(r,level,200,500,144,220,station,100,2);
  expect(poses[0]).toEqual([rig.art,200,500,144,220,rig.frame,'truck','level-'+level]);
  expect(poses[0]).toEqual(poses[1]);
  expect(beams).toHaveLength(4);
  expect(beams.every(b=>b.y>280/800&&b.y<500/800)).toBe(true);
  if(level===3)expect(beams[0].color[2]).toBeGreaterThan(beams[0].color[0]);
 }
 expect(truck.size).toBe(4);
 expect(currentRig(3).art).toBe(RIGS);
 expect(currentRig(2,false)).toEqual(currentRig(0));
});
