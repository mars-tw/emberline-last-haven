/** 名冊規則：誰在車上、坐哪裡、累不累、信不信任你。沒有亂數，存檔重開結果相同。 */
import {FIRST_CAST,PEOPLE,PERSON,SEATS,SEAT_IDS,SKILLS,nameOf,shout,type SeatId,type SkillId} from './people';
import {modeFor,note,type Campaign,type Mode} from './campaign';
export type Status='aboard'|'missed'|'left'|'parted'|'arrived';
/** strain：疲累 0–3，到 3 專長失效。trust：-3–3。at：發生在第幾段。 */
export type Entry={status:Status;at:number;strain:number;trust:number;helped:boolean;log:string[]};
export type Stop={id:string;at:number;side:'left'|'right';hurt:boolean;done:boolean};
import {isSick} from './expedition';
export const TIRED=3,CREW=3;
export const PLACES=['南岸公路','雪線中繼站','灰霧鐵道','斷橋冰河','斷橋冷庫','白霜支線','海岸公路','最後補給站','燈塔終站'];
const chapterOf=(c:Campaign)=>Math.floor(c.segment/3);
export const aboard=(c:Campaign)=>Object.keys(c.roster).filter(id=>c.roster[id].status==='aboard');
export const isAboard=(c:Campaign,id:string)=>c.roster[id]?.status==='aboard';
/** 舊存檔裡沒留下名字的人。總人數永遠以 people 為準。 */
export const unnamed=(c:Campaign)=>Math.max(0,c.people-CREW-aboard(c).length);
export const seatOf=(c:Campaign,id:string)=>SEAT_IDS.find(s=>c.seats[s]===id)??null;
export const seatName=(seat:SeatId)=>SEATS.find(s=>s.id===seat)!.name;
export const emptySeats=():Record<SeatId,string|null>=>({lookout:null,flank:null,tail:null,stove:null,medic:null});
/** 位置上有人，而且還撐得住。 */
export const seatWorks=(c:Campaign,seat:SeatId)=>{const id=c.seats[seat];return !!id&&isAboard(c,id)&&!isSick(c,id)&&c.roster[id].strain<TIRED;};
/** 專長生效時回傳是誰，否則 null。 */
export function works(c:Campaign,skill:SkillId):string|null{
 for(const seat of SKILLS[skill].seats){const id=c.seats[seat];if(id&&PERSON.get(id)?.skill===skill&&seatWorks(c,seat))return id;}return null;
}
export function remember(c:Campaign,id:string,text:string){const e=c.roster[id];if(e){e.log.push(text);e.log=e.log.slice(-8);}}
export const freshEntry=(status:Status,at:number):Entry=>({status,at,strain:0,trust:0,helped:false,log:[]});

export function board(c:Campaign,id:string,text:string){
 if(!PERSON.has(id)||isAboard(c,id)||c.roster[id]?.status==='arrived')return false;
 c.roster[id]={...freshEntry('aboard',c.segment),log:c.roster[id]?.log??[]};c.people++;remember(c,id,text);return true;
}
/** 上車時說的話。到過燈塔的人是專程出來接應的。 */
export const sayOf=(c:Campaign,id:string)=>c.book[id]?PERSON.get(id)!.again:PERSON.get(id)!.say;
export function miss(c:Campaign,id:string,text?:string){if(!PERSON.has(id)||c.roster[id])return false;c.roster[id]=freshEntry('missed',c.segment);remember(c,id,text??`在${PLACES[c.segment]}沒接到。`);return true;}
/** 下車或走散：讓出座位，同行人數減一。 */
export function drop(c:Campaign,id:string,status:'left'|'parted',text:string){
 if(!isAboard(c,id))return false;const seat=seatOf(c,id);if(seat)c.seats[seat]=null;
 c.roster[id].status=status;c.roster[id].at=c.segment;c.people=Math.max(CREW,c.people-1);remember(c,id,text);return true;
}

/** 選角：首輪固定；再出發時，到過燈塔的人不再站在路邊，優先換上沒見過的人。 */
export function castFor(round:number,book:Record<string,number>,companion=''):string[][]{
 if(round<=1)return FIRST_CAST.map(ch=>[...ch]);
 const free=(id:string)=>!book[id]&&id!==companion;
 const pool=[...PEOPLE.filter(p=>p.later&&free(p.id)),...PEOPLE.filter(p=>!p.later&&free(p.id))].map(p=>p.id);
 // 還不夠時，到過燈塔的人輪流出來接應，次數少的先輪。名單由前往後排，所以他們多半在電台和中繼站，不在路邊。
 const n=PEOPLE.length,turn=(id:string)=>(PEOPLE.findIndex(p=>p.id===id)+round*7)%n;
 const rest=PEOPLE.map(p=>p.id).filter(id=>id!==companion&&!pool.includes(id)).sort((a,b)=>(book[a]??0)-(book[b]??0)||turn(a)-turn(b));
 const line=[...pool,...rest].slice(0,21),cast:string[][]=[[],[],[]];
 line.forEach((id,i)=>cast[i%3].push(id));return cast;
}
/** 路邊的人：單獨一位、左右二選一、最後一位。第二、三章的最後一位受了傷。 */
export function stopsFor(c:Campaign):Stop[]{
 if(modeFor(c.segment)!=='convoy')return [];const ch=chapterOf(c),cast=c.cast[ch]??[],flip=ch===1;
 // 首趟先學接人，再遇到左右二選一。下一趟會車時機跟著路段改變。
 const shift=c.round===1?0:[-2,3,1,-1][(c.round+ch)%4];
 const plan=[{slot:0,at:c.round===1&&ch===0?3:7+shift,right:true},
  {slot:1,at:19+shift,right:false},{slot:2,at:19+shift,right:true},{slot:3,at:33-shift,right:false}];
 return plan.filter(s=>cast[s.slot]&&!c.roster[cast[s.slot]]).map(s=>({id:cast[s.slot],at:s.at,side:s.right!==flip?'right' as const:'left' as const,hurt:s.slot===3&&ch>0,done:false}));
}
export const STOP_SPEED=52,STOP_TOP=330,STOP_BOTTOM=440,STOP_REACH=62,ROPE_SECONDS=5;
export const stopX=(s:Stop)=>s.side==='left'?52:308;
export const stopY=(s:Stop,time:number)=>-30+(time-s.at)*STOP_SPEED;
/** 多早標出路邊的人：看路最早，有人瞭望次之，沒有人就等看到才知道。 */
export const signLead=(c:Campaign)=>works(c,'scout')?6:seatWorks(c,'lookout')?2:0;
export const upcoming=(c:Campaign)=>(c.progress.stops??[]).filter(s=>!s.done&&c.progress.time<s.at&&s.at-c.progress.time<=signLead(c));
export function tickStops(c:Campaign){
 const p=c.progress;for(const s of p.stops){
  if(s.done||p.time<s.at)continue;const y=stopY(s,p.time),near=Math.abs(stopX(s)-p.x)<=STOP_REACH&&y>=STOP_TOP&&y<=STOP_BOTTOM;
  if(near){
   s.done=true;
   if(s.hurt&&!works(c,'medic')){miss(c,s.id,'受傷了，可是醫護位沒有會醫護的人，沒上成車。');note(c,`${nameOf(s.id)}受傷了，醫護位沒有人會處理，只能先開走。`);continue;}
   board(c,s.id,`在${PLACES[c.segment]}上車。`);p.rescued++;p.picked={id:s.id,at:p.time};note(c,`${nameOf(s.id)}上車：「${sayOf(c,s.id)}」`);
   // 左右同時有人時，停一邊就來不及停另一邊；會繩索的人還有機會拉回來。
   for(const t of p.stops)if(!t.done&&t.at===s.at){t.done=true;miss(c,t.id,`在${PLACES[c.segment]}，車停在另一邊，沒接到。`);p.lastMiss={id:t.id,at:p.time};note(c,`接${nameOf(s.id)}的時候，另一邊的${nameOf(t.id)}來不及接。${PERSON.get(t.id)!.miss}`);}
  }else if(y>STOP_BOTTOM){s.done=true;miss(c,s.id);p.lastMiss={id:s.id,at:p.time};note(c,`沒接到${nameOf(s.id)}。${PERSON.get(s.id)!.miss}`);}
 }
}
/** 段落結束時還沒經過的人，一律算沒接到。 */
export function closeStops(c:Campaign){for(const s of c.progress.stops)if(!s.done){s.done=true;miss(c,s.id);}}
export const ropeTarget=(c:Campaign)=>{const m=c.progress.lastMiss;return modeFor(c.segment)==='convoy'&&c.screen==='play'&&m&&!c.progress.used.rope&&c.progress.time-m.at<=ROPE_SECONDS&&works(c,'rope')&&c.roster[m.id]?.status==='missed'?m.id:null;};
export function throwRope(c:Campaign){
 const id=ropeTarget(c),by=works(c,'rope');if(!id||!by)return false;c.progress.used.rope=1;c.progress.lastMiss=undefined;
 delete c.roster[id];board(c,id,`差點沒上車，${nameOf(by)}拋繩把人拉上來。`);c.progress.rescued++;c.progress.picked={id,at:c.progress.time};remember(c,by,`拋繩拉回${nameOf(id)}。`);note(c,`${shout(by)}繩子甩出去，${nameOf(id)}抓住了。`);return true;
}

/** 座位只能在出發前調。孩子只能坐靠爐。 */
export const seatingOpen=(c:Campaign)=>c.screen==='intro'||c.screen==='report'&&c.segment<8;
export const canSit=(id:string,seat:SeatId)=>PERSON.get(id)?.skill!=='kid'||seat==='stove';
export function setSeat(c:Campaign,seat:SeatId,id:string|null){
 if(!seatingOpen(c)||id&&(!isAboard(c,id)||!canSit(id,seat)))return false;
 const from=id?seatOf(c,id):null,old=c.seats[seat];if(from===seat)return false;
 c.seats[seat]=id;if(from)c.seats[from]=old&&canSit(old,from)?old:null;return true;
}
export const nextMode=(c:Campaign):Mode=>modeFor(c.screen==='intro'||c.segment===8?c.segment:c.segment+1);
/** 照專長排：每個位置挑專長對得上、最不累的人；沒有就挑最不累的大人。 */
export function autoSeat(c:Campaign){
 if(!seatingOpen(c))return false;c.seats=emptySeats();const mode=nextMode(c),idle=(text:string)=>text.includes('用不上')?1:0;
 const free=()=>aboard(c).filter(id=>!seatOf(c,id)&&!isSick(c,id)).sort((a,b)=>c.roster[a].strain-c.roster[b].strain);
 for(const pass of [0,1])for(const seat of ['medic','tail','flank','lookout','stove'] as SeatId[]){
  // 沒有對應專長時，只補這一段真的有作用的位置，其他人留著休息。
  if(c.seats[seat]||pass&&!(seat==='stove'||seat==='flank'&&mode!=='train'||mode==='convoy'&&seat!=='medic'))continue;
  const pick=free().filter(id=>canSit(id,seat)&&c.roster[id].strain<TIRED).filter(id=>pass?!PERSON.get(id)!.tires?.[seat]:SKILLS[PERSON.get(id)!.skill].seats.includes(seat)&&!idle(SKILLS[PERSON.get(id)!.skill][mode]))[0];
  if(pick)c.seats[seat]=pick;
 }return true;
}
/** 坐一段會累多少。靠爐不累，不合適的位置累兩格。 */
export const strainFor=(id:string,seat:SeatId|null)=>seat===null?-1:PERSON.get(id)?.tires?.[seat]?2:seat==='stove'?0:1;
export function settleRoster(c:Campaign){
 const medic=works(c,'medic');
 for(const id of aboard(c)){const seat=isSick(c,id)?null:seatOf(c,id),e=c.roster[id];e.strain=Math.max(0,Math.min(TIRED,e.strain+strainFor(id,seat)-(seat===null&&medic?1:0)));}
 if(medic){const worst=[...c.crew.fatigue.keys()].sort((a,b)=>c.crew.fatigue[b]-c.crew.fatigue[a])[0];if(c.crew.fatigue[worst]>0)c.crew.fatigue[worst]--;}
}
/** 每段抵達後開飯：每三位乘客吃 1 份，和每三人多 1 點火力對等。補給不夠時有多少吃多少，乘客多累 1 格。 */
export const MEAL_PER=3;
export const mealFor=(c:Campaign)=>Math.floor(aboard(c).length/MEAL_PER);
export function eat(c:Campaign){
 const need=mealFor(c),eaten=Math.min(c.supplies,need),short=eaten<need;c.supplies-=eaten;c.meal={eaten,short};
 if(short)for(const id of aboard(c))c.roster[id].strain=Math.min(TIRED,c.roster[id].strain+1);
}
export const mealText=(c:Campaign)=>!c.meal?'':c.meal.short?`補給不夠全車吃，只吃了 ${c.meal.eaten}，乘客多累 1 格。`:c.meal.eaten?`開飯 -${c.meal.eaten}。`:'';
/** 煮一鍋：每段出發前一次，花 2 補給。 */
export const COOK_COST=2;
export const canCook=(c:Campaign)=>seatingOpen(c)&&!!works(c,'cook')&&c.supplies>=COOK_COST&&c.cooked!==c.segment+(c.screen==='report'?1:0);
export function cook(c:Campaign){
 const by=works(c,'cook');if(!by||!canCook(c))return false;c.supplies-=COOK_COST;c.cooked=c.segment+(c.screen==='report'?1:0);
 for(const id of aboard(c))c.roster[id].strain=Math.max(0,c.roster[id].strain-1);c.crew.fatigue=c.crew.fatigue.map(f=>Math.max(0,f-1));
 remember(c,by,'煮了一鍋，全車都有吃到。');note(c,`${shout(by)}煮了一鍋，補給 -${COOK_COST}，全車少累 1 格。`);return true;
}

export const TRUST_LEAVE=-2,TRUST_HELP=2,HELP_HULL=12,HELP_AT=25;
export function trust(c:Campaign,id:string,by:number){const e=c.roster[id];if(e&&e.status==='aboard')e.trust=Math.max(-3,Math.min(3,e.trust+by));}
/** 車體危急時，信任你的人會站出來一次。 */
export function help(c:Campaign){
 if(c.hull>HELP_AT||c.hull<=0)return false;const id=aboard(c).find(id=>c.roster[id].trust>=TRUST_HELP&&!c.roster[id].helped);if(!id)return false;
 c.roster[id].helped=true;c.hull=Math.min(100,c.hull+HELP_HULL);remember(c,id,'車快撐不住的時候，跳出來頂著。');note(c,`${nameOf(id)}衝過來，用身體頂住破洞：「快修啦！」車體 +${HELP_HULL}％。`);return true;
}
/** 中繼站：信任太低的人在這裡下車。孩子不會自己離開。 */
export function partings(c:Campaign){
 const gone=aboard(c).filter(id=>c.roster[id].trust<=TRUST_LEAVE&&PERSON.get(id)!.skill!=='kid');
 for(const id of gone)drop(c,id,'left',`在${PLACES[c.segment]}下車，後來沒有再跟上來。`);
 if(gone.length)note(c,`${gone.map(nameOf).join('、')}把東西收一收，在${PLACES[c.segment]}下車了。沒有吵架，就是走了。`);return gone;
}

/** 舊存檔只有人數。依走過的段落、救援包與電台紀錄補上名字，總人數不變。 */
export function rosterFromCount(c:Campaign){
 const ch=chapterOf(c),passed=(segment:number)=>c.segment>segment||c.segment===segment&&['report','ending'].includes(c.screen);
 let left=Math.max(0,c.people-CREW);const add=(id:string,at:number,text:string)=>{if(left<=0||c.roster[id])return;c.roster[id]={...freshEntry('aboard',at),log:[text]};left--;};
 const gone=(id:string,at:number)=>{c.roster[id]??={...freshEntry('missed',at),log:[`在${PLACES[at]}沒接到。`]};};
 for(let i=0;i<=ch;i++){if(c.relay[String(i)]==='rescue')for(const id of c.cast[i].slice(5,7))add(id,i*3+1,`在${PLACES[i*3+1]}上車。`);if(c.radio[String(i)]?.done)add(c.cast[i][4],i*3+1,`在${PLACES[i*3+1]}被接上車。`);}
 for(let i=0;i<=ch;i++)if(passed(i*3))for(const slot of [0,1,3,2])add(c.cast[i][slot],i*3,`在${PLACES[i*3]}上車。`);
 for(let i=0;i<=ch;i++){if(passed(i*3))for(const slot of [0,1,2,3])gone(c.cast[i][slot],i*3);if(passed(i*3+1)&&c.relay[String(i)]){gone(c.cast[i][4],i*3+1);for(const slot of [5,6])gone(c.cast[i][slot],i*3+1);}}
 if(c.screen==='ending')for(const id of aboard(c))c.roster[id].status='arrived';
}
const whole=(v:unknown,min:number,max:number)=>Number.isInteger(v)&&(v as number)>=min&&(v as number)<=max;
const record=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function validRoster(c:any):boolean{
 if(!record(c.roster)||Object.entries(c.roster).some(([id,e]:[string,any])=>!PERSON.has(id)||!record(e)||!['aboard','missed','left','parted','arrived'].includes(e.status)||!whole(e.at,0,8)||!whole(e.strain,0,3)||!whole(e.trust,-3,3)||typeof e.helped!=='boolean'||!Array.isArray(e.log)||e.log.length>8||e.log.some((t:unknown)=>typeof t!=='string'||t.length>120)))return false;
 if(!record(c.seats)||Object.keys(c.seats).length!==5||SEAT_IDS.some(s=>c.seats[s]===undefined||c.seats[s]!==null&&(!isAboard(c,c.seats[s])||!canSit(c.seats[s],s))))return false;
 const seated=SEAT_IDS.map(s=>c.seats[s]).filter(Boolean);if(new Set(seated).size!==seated.length)return false;
 if(!Array.isArray(c.cast)||c.cast.length!==3||c.cast.some((ch:any)=>!Array.isArray(ch)||ch.length!==7||ch.some((id:unknown)=>typeof id!=='string'||id!==''&&!PERSON.has(id))))return false;
 const all=c.cast.flat().filter(Boolean);if(new Set(all).size!==all.length)return false;
 if(!whole(c.round,1,999)||!record(c.book)||Object.entries(c.book).some(([id,n])=>!PERSON.has(id)||!whole(n,1,999))||!whole(c.cooked,-1,9))return false;
 return Array.isArray(c.hints)&&c.hints.length<=60&&c.hints.every((h:unknown)=>typeof h==='string'&&/^[a-z-]{2,24}$/.test(h))&&aboard(c).length+CREW<=c.people;
}
export function validStops(stops:any):boolean{return Array.isArray(stops)&&stops.length<=4&&stops.every((s:any)=>record(s)&&PERSON.has(s.id)&&typeof s.at==='number'&&s.at>=0&&s.at<=60&&['left','right'].includes(s.side)&&typeof s.hurt==='boolean'&&typeof s.done==='boolean');}
