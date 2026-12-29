import {describe,it,expect} from 'vitest';
import {roofLayout} from '../src/art-layout';

describe('mobile art proportions and crowd readability',()=>{
 it('fits 40px gunners inside one third of visible vehicle width across aspect ratios',()=>{
  for(const scale of [.35,.6,1,1.8])for(const aspect of [.65,1,1.45]){
   const r=roofLayout(scale,aspect,.88);
   expect(Math.min(r.gunnerWidth,r.gunnerHeight)*scale).toBeGreaterThanOrEqual(40);
   expect(Math.max(r.gunnerWidth,r.gunnerHeight)/(r.truckWidth*.88)).toBeLessThanOrEqual(1/3);
  }
 });
});
