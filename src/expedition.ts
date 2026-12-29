/** 每次停靠只抽一次。旅客的意見、接濟誰，以及後一站收到了什麼，都可從這條紀錄讀回。 */
import {note,relayPending,type Campaign} from './campaign';
import {PERSON,nameOf} from './people';
import {aboard,drop,isAboard,remember,trust,TRUST_LEAVE} from './roster';
import {encounterById,stories,type Aim,type Echo,type Offer} from './expedition-stories';

type Pick = 0|1;
type Visit = {
 at:number; id:string; who:string|null; other:string|null;
 pick?:Pick; out?:'back'|'clear'|'hit'; hullChange?:number; care?:'paid'|'friend';
};
export type Expedition = {seed:number; visits:Visit[]};
type Action = {id:string;label:string;hint:string;disabled:boolean};
export type ExpeditionView = {
 title:string;body:string;detail:string;person:string|null;
 phase:'choice'|'deep'|'done';actions:Action[];
};

type Trait = [values:string,voice:string];
// a 接濟、m 修車、r 休息、h 囤貨、s 探路。就算專長相同，也未必願意做一樣的事。
const traits:Record<string,Trait>={
 mei:['arhsm','我有留一半喔。'], gang:['mhsar','我把手洗乾淨再上車。'],
 tian:['asrmh','互相啦，下次換我拉你。'], xia:['rahms','等一下盛飯，碗先拿來。'],
 qing:['sahmr','收到收到，這段我沒錄音喔。'], cen:['arshm','行，先坐下讓我看看。'],
 lu:['sahrm','好，這件算我簽收。'], xiaoqing:['srmah','我巡完這圈就來。'],
 tubo:['hamrs','有夠重，還好你有來。'], yijun:['arhms','你也要洗手喔，狗狗洗過了。'],
 li:['asrhm','我把你們兩個排同一組喔。'], yong:['asmhr','先數人，再數東西。'],
 lin:['mshar','嗯，手路有進步。'], he:['rsamh','我幫你留了燈。'],
 haisheng:['harsm','我兩手都空著，拿來。'], su:['samhr','風向變了，等一下跟緊一點。'],
 qiu:['ramsh','這次聽你的。'], kuan:['sramh','我顧另一邊。'],
 meiling:['hrasm','有要加辣的手舉一下。'], cheng:['msrha','嗯。搭把手。'],
 yining:['sarhm','收工啦，換我聽你們說。'], mo:['mrsha','剛剛好，差不到一分鐘。'],
 jia:['srahm','機長同意，今天大家都坐窗邊。'], bao:['hmasr','這趟很可以，痠得很值得。'],
 jing:['armhs','手借我扶一下。對，慢慢來。'], di:['rahsm','我有空，你慢慢講。'],
 shen:['smarh','來，裡面還有位子。'], ya:['shamr','拉穩了，這頭交給我。'],
 chun:['rhams','欸，留一碗給我喔。'], xuan:['shmar','這段訊號超清楚的！']
};
const mark:Record<Aim,string>={aid:'a',mend:'m',rest:'r',haul:'h',scout:'s'};
const mates=[['gang','lin'],['tian','su'],['qing','yining'],['cen','lu'],['qiu','cen'],['mei','yijun']];
const story=(s:Visit)=>encounterById.get(s.id)!;
const selected=(s:Visit)=>s.pick===undefined?undefined:story(s).offers[s.pick];

function wants(s:Visit):Pick{
 const rank=traits[s.who!][0], [a,b]=story(s).offers;
 return rank.indexOf(mark[a[1]])<rank.indexOf(mark[b[1]])?0:1;
}
const visits=(c:Campaign)=>c.expedition?.visits??[];
const latest=(c:Campaign)=>visits(c).at(-1);
const available=(c:Campaign)=>c.screen==='report'&&c.segment<8&&!relayPending(c);
function current(c:Campaign){
 const s=latest(c);
 return s&&available(c)&&s.at===c.segment?s:null;
}
function bonds(c:Campaign){
 const pairs=new Map<string,[string,string]>();
 for(const s of visits(c)){
  if(!s.who||!s.other||s.pick===undefined)continue;
  const key=[s.who,s.other].sort().join(':');
  if(s.pick===wants(s))pairs.set(key,[s.who,s.other]);
  else pairs.delete(key);
 }
 return [...pairs.values()];
}
function companions(c:Campaign,id:string){
 return bonds(c).filter(pair=>pair.includes(id)).map(pair=>pair[0]===id?pair[1]:pair[0]);
}
const present=(c:Campaign,id:string)=>['aboard','arrived'].includes(c.roster[id]?.status);
export function isSick(c:Campaign,id:string){
 const s=latest(c);
 return !!s&&s.out==='hit'&&!s.care&&s.who===id&&isAboard(c,id)&&
  (s.at===c.segment||s.at+1===c.segment&&(c.screen==='play'||c.screen==='stranded'));
}
export function condition(c:Campaign,id:string){
 if(!present(c,id))return '';
 const friends=companions(c,id).filter(f=>present(c,f));
 return [isSick(c,id)?'發燒，這班得休息':'',friends.length?'和'+friends.map(nameOf).join('、')+'有默契':''].filter(Boolean).join('。');
}
export function summary(c:Campaign){
 const done=visits(c).filter(s=>s.pick!==undefined);
 return {
  resolved:done.length,
  chains:done.slice(0,-1).filter(s=>selected(s)?.[5]).length,
  rescues:done.filter(s=>selected(s)?.[1]==='aid').length,
  bonds:bonds(c).filter(pair=>pair.every(id=>present(c,id))).length,
  sick:aboard(c).filter(id=>isSick(c,id)).length,
  departed:done.filter(s=>s.who&&c.roster[s.who]?.status==='left'&&c.roster[s.who].at===s.at).length,
  explored:done.filter(s=>s.out==='clear').length
 };
}

// 每次旅途只抽一個亂數。抽到的事件和深入的結果分開算，讀檔、重開視窗都不改變結果。
function roll(seed:number,at:number,slot:number,limit:number){
 let n=seed;
 for(let i=0;i<=at*4+slot;i++)n=(Math.imul(n,1664525)+1013904223)>>>0;
 return Math.floor(n*limit/0x100000000);
}
export function atStation(c:Campaign){
 if(!available(c)||current(c))return false;
 const e=c.expedition??={seed:Math.floor(Math.random()*0x100000000),visits:[]};
 const pool=stories.filter(card=>!e.visits.some(s=>s.id===card.id));
 const draw=<T>(list:T[],slot:number)=>list[roll(e.seed,c.segment,slot,list.length)]??null;
 const id=draw(pool,0)!.id,all=aboard(c),adults=all.filter(p=>PERSON.get(p)!.age>=18);
 const who=draw(adults.length?adults:all,1);
 const crew=all.filter(p=>p!==who),familiar=crew.filter(p=>who&&mates.some(m=>m.includes(who)&&m.includes(p)));
 const partners=who?companions(c,who).filter(p=>isAboard(c,p)):[];
 const other=draw(partners.length?partners:familiar.length?familiar:crew,2);
 e.visits.push({at:c.segment,id,who,other});
 return true;
}

const echoes:Record<Echo,string>={path:'遇險少 20 個百分點',food:'補給 +2',parts:'車體 +8％',heat:'全車少累 1 格',noise:'遇險多 15 個百分點'};
const previous=(c:Campaign)=>{const last=visits(c).at(-2);return last&&selected(last);};
const signed=(n:number)=>(n>0?'+':'')+n;
const changes=(food:number,hull:number)=>[food?'補給 '+signed(food):'',hull?'車體 '+signed(hull)+'％':''].filter(Boolean).join('、');
const reserve=(at:number)=>[1,2,0][at%3];
const changeHull=(c:Campaign,n:number)=>Math.min(100,Math.max(1,c.hull+n))-c.hull;
const canLeave=(c:Campaign,id:string)=>PERSON.get(id)!.age>=18&&c.roster[id].trust-1<=TRUST_LEAVE;
const drawAction=(s:Visit,verb:string,label:string,hint:string,disabled=false):Action=>({id:s.at+'-'+s.id+'-'+verb,label,hint,disabled});

function choice(c:Campaign,s:Visit,pick:Pick){
 const [label,aim,food,hull,,next]=story(s).offers[pick];
 // 優先留餌或第一波要用的補給，車體也不能因站內選擇而歸零。
 const keep=reserve(c.segment);
 const short=food<0&&c.supplies+food<keep;
 const fragile=hull<0&&c.hull+hull<1;
 const hints=[changes(food,hull>0?changeHull(c,hull):hull),aim==='rest'?'全車少累 1 格':aim==='scout'?'深入較安全':''];
 if(next&&s.at<7)hints.push(next==='noise'?'下次更險':'下次有人接應');
 if(s.who&&pick!==wants(s))hints.push(canLeave(c,s.who)?nameOf(s.who)+'會下車':'信任 -1');
 if(short)hints.push(keep?'要留 '+keep+' 份':'補給不夠');
 if(fragile)hints.push('車撐不住');
 return drawAction(s,String(pick),label,hints.filter(Boolean).join('，')||'不用補給',short||fragile);
}

const depths=[
 {place:'工具間',tell:'裡面的抽屜自己滑開了。',danger:30,food:2,hull:3,loss:6},
 {place:'行李房',tell:'櫃子排成兩列。右邊那排有人在抓門。',danger:40,food:3,hull:0,loss:7},
 {place:'保線棚',tell:'鐵鎚聲停了。棚底的工作燈還亮著。',danger:35,food:1,hull:10,loss:8},
 {place:'橋墩下',tell:'冰層裂了一道，繩上還吊著救援袋。',danger:45,food:4,hull:0,loss:9},
 {place:'冷凍間',tell:'門只開得了半扇。裡面有一條往回拖的血痕。',danger:50,food:4,hull:4,loss:10},
 {place:'舊機房',tell:'備用電源快沒了，還夠開一次門。',danger:40,food:2,hull:12,loss:10},
 {place:'浮碼頭',tell:'水已經漫過腳踝，遠處又來一排白浪。',danger:50,food:5,hull:0,loss:12},
 {place:'地下倉庫',tell:'浪一拍，整道樓梯都在晃。',danger:55,food:4,hull:12,loss:14}
];
function risk(c:Campaign,s:Visit){
 const tide=previous(c)?.[5],look=selected(s)?.[1]==='scout';
 return Math.max(5,depths[s.at].danger+(tide==='noise'?15:tide==='path'?-20:0)-(look?10:0));
}
function outcome(c:Campaign,s:Visit){
 return roll(c.expedition!.seed,s.at,3,100)<risk(c,s)?'hit':'clear';
}
function exploration(c:Campaign,s:Visit){
 const d=depths[s.at],bet=risk(c,s),who=s.who&&isAboard(c,s.who)?s.who:null;
 return [
  drawAction(s,'back','現在撤回','已拿到的都帶走'),
  drawAction(s,'push','深入'+d.place,changes(d.food,changeHull(c,d.hull))+'。'+bet+'％ 遇險，車體 '+signed(changeHull(c,-d.loss))+'％'+(who?'、'+nameOf(who)+'會發燒':''))
 ];
}
function care(c:Campaign,s:Visit){
 if(!s.who||!isSick(c,s.who))return [];
 const keep=reserve(s.at);
 const list=[drawAction(s,'paid','替'+nameOf(s.who)+'留熱食','補給 -1，休息後能值班'+(c.supplies<=keep?'，餘糧不夠':''),c.supplies<=keep)];
 if(s.other&&isAboard(c,s.other)&&PERSON.get(s.other)!.age>=18&&companions(c,s.who).includes(s.other)){
  list.push(drawAction(s,'friend','請'+nameOf(s.other)+'來照顧','不花補給，'+nameOf(s.other)+'多累 1 格',c.roster[s.other].strain>=3));
 }
 return list;
}


/** 只顯示策劃文字與人名，讀檔不接受自訂標題、按鈕或提示。 */
export function view(c:Campaign):ExpeditionView|null{
 const s=current(c);if(!s)return null;
 const {title,line}=story(s),person=s.who,d=depths[s.at],before=previous(c),offer=selected(s);
 if(!offer){
  const wish=person?nameOf(person)+'想「'+story(s).offers[wants(s)][0]+'」。':'';
  const link=before?.[5]?before[6]+'這次'+echoes[before[5]]+'。':'';
  const actions=[choice(c,s,0),choice(c,s,1)];
  const route=actions.every(a=>a.disabled)?'先按「回車上」，直接出發也行。':'';
  return {title,body:line,detail:route+wish+link,person,phase:'choice',actions};
 }
 const reaction=person&&!isAboard(c,person)?nameOf(person)+'留在這站了。':
  person&&wants(s)===s.pick?nameOf(person)+'「'+traits[person][1]+'」':'';
 if(!s.out)return {
  title:d.place,body:offer[4]+reaction,detail:d.tell,person,phase:'deep',actions:exploration(c,s)
 };
 const ill=person&&isSick(c,person);
 const report=s.out==='back'?'趁路還通，大家都回車上了。':s.out==='clear'?
  '從'+d.place+'趕回來了。'+changes(d.food,s.hullChange!)+'。':
  '什麼都沒拿到。撤回來的時候，車體 '+signed(s.hullChange!)+'％。';
 const recovery=ill?nameOf(person!)+'發燒了。沒人照顧就得休息一段。':
  s.care?(s.care==='friend'?nameOf(s.other!)+'守在旁邊。':'')+nameOf(person!)+'退燒了。':'';
 return {title:s.out==='hit'?'差點回不來':s.out==='clear'?'趕上了':'平安回車上',body:report+recovery,
  detail:person?condition(c,person):'',person,phase:'done',actions:care(c,s)};
}

// 標記只對應這次旅途的當站與當前步驟，不把任務文案或待扣補給寫進續玩資料。
export function stationBookmark(c:Campaign){
 const event=current(c);
 if(!event||!c.expedition)return '';
 return JSON.stringify([c.expedition.seed,event.at,event.id,event.pick??null,event.out??null,event.care??null]);
}

/** 僅從原本的停站紀錄組出回程狀態，不重抽事件，也不重算領取數量。 */
export function stationReceipt(c:Campaign){
 const s=current(c);
 if(!s||s.pick===undefined)return null;
 const offer=selected(s);
 if(!offer)return null;
 const card=view(c);
 if(!card)return null;
 const back=card.actions.find(a=>a.id.endsWith('-back')&&!a.disabled);
 const line=back?'已選「'+offer[0]+'」':s.out==='back'?'已回車上，收穫都帶回來了。':card.body;
 return {line,title:card.title,returnId:back?.id,care:card.phase==='done'&&card.actions.length>0};
}

function rest(c:Campaign){
 for(const id of aboard(c))c.roster[id].strain=Math.max(0,c.roster[id].strain-1);
 c.crew.fatigue=c.crew.fatigue.map(n=>Math.max(0,n-1));
}
function receive(c:Campaign,offer?:Offer){
 const echo=offer?.[5];if(!echo)return;
 if(echo==='food')c.supplies+=2;
 if(echo==='parts')c.hull+=changeHull(c,8);
 if(echo==='heat')rest(c);
 note(c,offer![6]+echoes[echo]+'。');
}
function decide(c:Campaign,s:Visit,i:Pick){
 const [label,aim,food,hull,after]=story(s).offers[i];
 s.pick=i;
 c.supplies+=food;c.hull+=changeHull(c,hull);
 if(aim==='rest')rest(c);
 receive(c,previous(c));
 note(c,'「'+story(s).title+'」'+label+'。'+after);
 const {who,other}=s;
 if(!who)return;
 const agreed=wants(s)===i;
 trust(c,who,agreed?1:-1);
 remember(c,who,'「'+story(s).title+'」'+(agreed?'你聽進去了。':'我想選另一邊。')+(other&&agreed?'跟'+nameOf(other)+'一起辦到了。':''));
 if(other&&agreed)remember(c,other,'在「'+story(s).title+'」幫了'+nameOf(who)+'一把。');
 if(!agreed&&c.roster[who].trust<=TRUST_LEAVE&&PERSON.get(who)!.age>=18){
  drop(c,who,'left','說了幾次都沒人聽。我留下來顧這站。');
  note(c,nameOf(who)+'提著行李下車了。「下一班經過，記得跟我打招呼。」');
 }
}
function push(c:Campaign,s:Visit){
 const d=depths[s.at];s.out=outcome(c,s);
 if(s.out==='clear'){
  const gain=s.hullChange=changeHull(c,d.hull);
  c.supplies+=d.food;c.hull+=gain;
  note(c,d.place+'趕在關門前拿到了。'+changes(d.food,gain)+'。');
 }else{
  const hurt=s.hullChange=changeHull(c,-d.loss);
  c.hull+=hurt;
  const who=s.who&&isAboard(c,s.who)?s.who:null;
  if(who)remember(c,who,'在'+d.place+'淋了雨，回車上就發燒了。');
  note(c,d.place+'白跑一趟，車體 '+signed(hurt)+'％。'+(who?nameOf(who)+'發燒了。':''));
 }
}
function tend(c:Campaign,s:Visit,how:'paid'|'friend'){
 s.care=how;
 const who=s.who!;
 if(how==='paid')c.supplies--;
 else { c.roster[s.other!].strain++;trust(c,s.other!,1);remember(c,s.other!,'陪'+nameOf(who)+'守到退燒。'); }
 c.roster[who].strain=Math.min(c.roster[who].strain,2);
 trust(c,who,1);
 const msg=how==='paid'?'留了熱食，補給 -1。':nameOf(s.other!)+'陪著，累了 1 格。';
 remember(c,who,msg+'燒退了。');note(c,msg+nameOf(who)+'退燒了。');
}
/** 看得到且可用的這一顆才受理。上一站、上一頁、連點的舊指令全部失效。 */
export function act(c:Campaign,id:string){
 const s=current(c),page=view(c);
 if(!s||!page||!page.actions.some(a=>a.id===id&&!a.disabled))return false;
 const verb=id.split('-').at(-1);
 if(verb==='0'||verb==='1')decide(c,s,verb==='0'?0:1);
 else if(verb==='push')push(c,s);
 else if(verb==='back')s.out='back';
 else if(verb==='paid'||verb==='friend')tend(c,s,verb);
 else return false;
 return true;
}
export function leaveStation(c:Campaign){
 const s=current(c);if(!s)return;
 if(s.pick===undefined)c.expedition!.visits.pop();
 else if(!s.out)s.out='back';
}

export function validExpedition(c:Campaign){
 const e=c.expedition;if(e===undefined)return true;
 if(!e||typeof e!=='object'||Array.isArray(e)||!Number.isInteger(e.seed)||e.seed<0||e.seed>=0x100000000||
   !Array.isArray(e.visits)||e.visits.length>8)return false;
 const seen=new Set<string>();
 const known=(id:string|null)=>id===null||PERSON.has(id)&&!!c.roster[id];
 let last=-1;
 for(const s of e.visits){
  if(!s||typeof s!=='object'||Array.isArray(s)||!Number.isInteger(s.at)||s.at<=last||s.at>7||s.at>c.segment||
    !encounterById.has(s.id)||seen.has(s.id)||!known(s.who)||!known(s.other)||s.other&&(!s.who||s.other===s.who))return false;
  if(s.at===c.segment&&!available(c)||s.at<c.segment&&!s.out)return false;
  if(s.pick!==undefined&&s.pick!==0&&s.pick!==1)return false;
  if(s.out!==undefined&&(s.pick===undefined||!['back','hit','clear'].includes(s.out)))return false;
  if(s.out==='clear'||s.out==='hit'){
   const n=s.hullChange,d=depths[s.at];
   if(typeof n!=='number'||!Number.isFinite(n)||n<(s.out==='hit'?-d.loss:0)||n>(s.out==='clear'?d.hull:0))return false;
  }else if(s.hullChange!==undefined)return false;
  if(s.care!==undefined&&(s.out!=='hit'||!s.who||!['friend','paid'].includes(s.care)||
     s.care==='friend'&&(!s.other||PERSON.get(s.other)!.age<18||s.pick!==wants(s))))return false;
  if(s.at===c.segment&&s.pick===undefined&&s.who&&!isAboard(c,s.who))return false;
  seen.add(s.id);last=s.at;
 }
 return true;
}
