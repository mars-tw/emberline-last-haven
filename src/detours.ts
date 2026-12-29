/** 站間的岔路。只記答應了誰、後來有沒有接到。費用、時序和目標由下一段決定。 */
import type {Campaign} from './campaign';
import {PERSON,nameOf} from './people';
import {aboard,board,remember,trust,works} from './roster';

export type Detour={person:string|null;state:'active'|'done'|'lost'};
type Plan={
 title:string;line:string;cost:number;goal:string;need:number;
 count:(c:Campaign)=>number;unit:string;limit?:boolean;
};
const groups=(c:Campaign)=>c.progress.divertedGroups.length;
const waves=(c:Campaign)=>c.progress.countered;
const plans:Record<number,Plan>={
 1:{title:'留盞燈',line:'安指著月台。「燈開著，後面的人才看得到路。可是牠們也看得到。」',
  cost:1,goal:'用誘餌把 1 群全引出站',need:1,count:groups,unit:'群'},
 2:{title:'最後一節車廂',line:'老席握著煞車。「我可以開慢一點。門交給你，別讓牠們擠進來。」',
  cost:1,goal:'守夜擋下 2 波',need:2,count:waves,unit:'波'},
 3:{title:'冰上的車痕',line:'熹在冰上踩了兩下。「我們繞到下游接人。你先把岸邊那幾個拉上來。」',
  cost:2,goal:'先接到冰河路邊的 2 人',need:2,count:c=>aboard(c).filter(id=>c.roster[id].at===3).length,unit:'人'},
 4:{title:'冷庫後門',line:'安把耳朵貼上鐵門。「外面有人在敲。等門口空了，我來開。」',
  cost:2,goal:'用誘餌把 2 群全引出冷庫',need:2,count:groups,unit:'群'},
 5:{title:'窗上的手印',line:'熹擦掉一塊霜。「這邊能開窗。先擋住外面那幾隻，我再把繩子放下去。」',
  cost:1,goal:'守夜 3 波都擋住',need:3,count:waves,unit:'波'},
 6:{title:'靠海那條便道',line:'老席看了眼後照鏡。「繩梯綁好了。浪再打兩次，這條繩子就會斷。」',
  cost:2,goal:'整段最多挨 1 次浪',need:1,count:c=>c.progress.used.soaked??0,unit:'次',limit:true},
 7:{title:'浮起來的棧板',line:'熹把外套脫了。「箱子搬上來，空出來的棧板可以鋪一條路。」',
  cost:2,goal:'從水裡搶回 2 箱補給',need:2,count:c=>c.progress.crates.filter(k=>k==='saved').length,unit:'箱'},
 8:{title:'再等一班',line:'安把手伸到窗外，手電筒閃了三下。「有人回我。等一下，好不好？」',
  cost:2,goal:'最後一夜擋下 4 波',need:4,count:waves,unit:'波'}
};
const pressure=[
 '繩梯拖在車後，甩尾多等 1 秒。',
 '站燈會引來屍群，第二批早 2 秒到。',
 '列車得減速，每波少 3 秒反應，至少留 6 秒。'
];
export function activeDetour(c:Campaign){return c.detours?.[c.segment]?.state==='active';}
export const warningTime=(c:Campaign,seconds:number)=>activeDetour(c)?Math.max(6,seconds-3):seconds;
export const driftDelay=(c:Campaign)=>activeDetour(c)?1:0;
export const raidLead=(c:Campaign,index:number)=>index===1&&activeDetour(c)?2:0;

/** 只找路邊、電台漏接或途中走散的人。中繼站留下的那箱不能再拿，自己下車的也不追回。 */
export function detourOffer(c:Campaign){
 const segment=c.segment+1;
 if(c.screen!=='report'||segment>8||c.detours?.[segment])return null;
 if(c.segment%3===1&&!c.relay[Math.floor(c.segment/3)])return null;
 const asked=Object.values(c.detours??{}).map(q=>q.person);
 const person=c.cast.flatMap(ch=>ch.slice(0,5)).filter(id=>!asked.includes(id)&&
  (c.roster[id]?.status==='missed'||c.roster[id]?.status==='parted'))
  .sort((a,b)=>c.roster[b].at-c.roster[a].at)[0]??null;
 const plan=plans[segment],gain=person?`接回${nameOf(person)}，同行多 1 人`:segment===8?'車上每個人對你的信任多 1 格':`後車送來 ${plan.cost+2} 補給`;
 // 別讓玩家把最後一份補給花在根本放不起的餌上。神射可免費擋一次窗戶。
 const reserve=plan.unit==='群'?plan.need:plan.unit==='波'?2*(plan.need-(works(c,'gun')?1:0)):0;
 return {...plan,person,segment,gain,reserve,pressure:pressure[segment%3]};
}

/** 和出發在同一個動作內結帳。重試只重置場上目標，不重簽也不再付一次。 */
export function signDetour(c:Campaign){
 const q=detourOffer(c);
 if(!q||c.supplies<q.cost+q.reserve)return false;
 c.supplies-=q.cost;
 (c.detours??={})[q.segment]={person:q.person,state:'active'};
 return true;
}

export function detourMeter(c:Campaign){
 if(c.screen!=='play'||!activeDetour(c))return '';
 const q=c.detours![c.segment],plan=plans[c.segment],count=plan.count(c);
 const action=plan.limit?'挨浪':plan.unit==='群'?'整群離站':plan.unit==='波'?'擋下':plan.unit==='人'?'接到':'搬回';
 const progress=plan.limit&&count>plan.need?'繩子斷了':`${action} ${Math.min(count,plan.need)}／${plan.need} ${plan.unit}`;
 return `${q.person?nameOf(q.person):'後車'}・${progress}`;
}

/** 完成時額外補給併入原本的一筆結算，免得開飯或重開時數字對不上。 */
export function settleDetour(c:Campaign){
 if(!activeDetour(c))return 0;
 const q=c.detours![c.segment],plan=plans[c.segment];
 const met=plan.limit?plan.count(c)<=plan.need:plan.count(c)>=plan.need;
 q.state=met?'done':'lost';
 if(q.person){
  if(met)board(c,q.person,`「${plan.title}」趕上了車。有人為我多等了一站。`);
  else remember(c,q.person,`「${plan.title}」這次沒等到車。`);
 }else if(met){
  if(c.segment!==8)return plan.cost+2;
  for(const id of aboard(c))trust(c,id,1);
 }
 return 0;
}

export function detourResult(c:Campaign,segment=c.segment){
 const q=c.detours?.[segment];
 if(!q||q.state==='active')return '';
 const plan=plans[segment],who=q.person?nameOf(q.person):'後車';
 const outcome=q.state==='lost'?`沒等到${who}，${plan.cost} 補給也用掉了。`
  :q.person?`${who}趕上了！同行多 1 人。`
  :segment===8?'後車也到了，乘客信任多 1 格。':`後車送來 ${plan.cost+2} 補給，已算進這段。`;
 const missed=segment===c.segment&&plan.unit==='群'&&q.state==='lost'?`還差 ${Math.max(0,plan.need-groups(c))} 整群。`:'';
 return `${plan.title}・${missed}${outcome}`;
}

export function validDetours(c:Campaign){
 if(c.detours===undefined)return true;
 if(!c.detours||typeof c.detours!=='object'||Array.isArray(c.detours))return false;
 const people=new Set<string>();
 for(const [key,q] of Object.entries(c.detours)){
  if(!/^[1-8]$/.test(key)||Number(key)>c.segment||!q||!['active','done','lost'].includes(q.state))return false;
  if((q.state==='active')!==(Number(key)===c.segment&&['play','stranded'].includes(c.screen)))return false;
  if(q.person===null)continue;
  if(!PERSON.has(q.person)||!c.cast.some(ch=>ch.slice(0,5).includes(q.person!))||people.has(q.person)||!c.roster[q.person])return false;
  if(q.state==='active'&&!['missed','parted'].includes(c.roster[q.person].status))return false;
  people.add(q.person);
 }
 return true;
}
