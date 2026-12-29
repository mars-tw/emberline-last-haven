/** Display geometry only: combat entities and impact timing are never mutated. */
export function roofLayout(cssScale:number,aspect=1,truckOccupancy=1){
 const gunnerWidth=40*Math.max(1,aspect),gunnerHeight=40*Math.max(1,1/aspect);
 const truckWidth=(Math.max(gunnerWidth,gunnerHeight)*3+8)/truckOccupancy/cssScale;
 return {gunnerWidth:gunnerWidth/cssScale,gunnerHeight:gunnerHeight/cssScale,truckWidth,truckHeight:truckWidth*1.70};
}
