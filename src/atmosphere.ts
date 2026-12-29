/** 爬在車上的東西什麼時候算危急。規則不在這裡，畫面和聲音共用同一個判斷。 */
export type ClimberAlarm={latched:number;urgent:boolean;hullAlarm:boolean};

/** Urgent when two or more climbers bite at once and the drift is ready; hull alarm at 35% or below. */
export function climberAlarm(enemies:{slot:number;state:string}[],hull:number,driftReady:boolean):ClimberAlarm{
 const latched=enemies.filter(e=>e.slot>=0&&e.state==='attack').length;
 return {latched,urgent:driftReady&&latched>=2,hullAlarm:hull<=35};
}
