/** 前兩格蓄力，第三格伸手命中，餘下五格撲空、收手、重新站穩。 */
export const BITE={impact:.2,duration:.85},SWIPE={impact:.32,duration:1.2};
export function attackFrame(age:number,latched:boolean):number {
 const {impact,duration}=latched?BITE:SWIPE;
 if(age<impact)return Math.min(1,Math.floor(Math.max(0,age)/impact*2));
 if(age<impact+.06)return 2;
 return Math.min(7,3+Math.floor((age-impact-.06)*5/(duration-impact-.06)));
}

export const attackPhase=(age:number,latched:boolean)=>attackFrame(age,latched)/8;
/** 一次性的受擊、倒下、摔落播完停在最後一格。 */
export const fallPhase=(age:number,thrown=false)=>Math.min(.999,Math.max(0,age)/(thrown?.42:.62));

/** Current projectile emits at cooldown reset; prepare during the preceding tail. */
export function gunnerFrame(remaining:number,interval:number):number {
 const phase=remaining/interval;
 return phase>.85?2:phase>.6?3:phase>0&&phase<.2?1:0;
}
