import {type Campaign,relayPending} from './campaign';
import {atStation,view,stationReceipt,act as choose,condition,summary,isSick} from './expedition';
import {aboard,autoSeat,seatOf,seatName} from './roster';
import {nameOf} from './people';
import {face} from './roster-view';
import {plain} from './backup';
import './platform.css';

export const rigs=['南岸號','破雪鏟','鋼甲護窗','白鋼探照燈'];
const compartments=['醫護車','餐車','駕駛室'];
const stationNames=['南岸月台','雪線中繼站','灰霧鐵道','斷橋避難所','冷庫','白霜支線','海堤','最後補給站','燈塔終站'];
export const stationName=(c:Campaign)=>stationNames[c.segment];

// 圖集每節是同高的橫幅。用自然寬高保留整張構圖，邊緣只裁掉接縫。
export function vista(sheet:'cars'|'fleet'|'sites',row:number,description:string){
 if(sheet==='fleet')return `<div class="vista fleet" role="img" aria-label="${description}" style="background-position:50% ${row*100/3}%"></div>`;
 const n=3;
 return `<div class="vista ${sheet}" style="--row:${row};--rows:${n}"><img src="/art/u7/${sheet}.webp" alt="${description}"></div>`;
}
export function stationView(c:Campaign){
 const waiting=relayPending(c),active=c.segment<8&&!waiting;
 const choice=active?view(c):null;
 const progress=active?stationReceipt(c):null;
 const recap=progress?'<div class="station-recap" aria-live="polite">'+plain(progress.line)+'</div>':'';
 const retreat=progress?.returnId?'<button id="station-retreat">帶大家回車上<small>保留收穫</small></button>':'';
 const lead=progress?.care?'照顧乘客':choice?.phase==='done'?'查看結果':choice?.phase==='deep'?'繼續探索':'探索月台';
 return `${vista('fleet',c.level,rigs[c.level])}${recap}<div class="station-strip">
 <button id="departments">${rigs[c.level]}<small>巡車廂</small></button>
 ${active?`<button id="explore">${lead}<small>${plain(choice?.title??'下車看看')}</small></button>`:''}
 ${retreat}
 </div>`;
}

export function bindStationReturn(c:Campaign,commit:Action,host:HTMLElement){
 const button=host.querySelector<HTMLButtonElement>('#station-retreat');
 const id=stationReceipt(c)?.returnId;
 if(!button||!id)return;
 button.onclick=()=>{
  // 進入下一站或已經決定深入時，舊按鈕不能改變新一站。
  if(!button.isConnected||button.disabled||stationReceipt(c)?.returnId!==id)return;
  button.disabled=true;
  commit(()=>choose(c,id));
 };
}
function modal(id:string,title:string){
 const dialog=document.createElement('dialog');
 dialog.id=id;dialog.className='platform-modal';dialog.setAttribute('aria-label',title);
 dialog.innerHTML=`<div class="book-header"><h2>${title}</h2><button id="${id==='cars'?'cars':'explore'}-close">回車上</button></div><section></section>`;
 dialog.querySelector('button')!.onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);
 return dialog;
}
type Action=(fn:()=>boolean)=>void;
export function explore(c:Campaign,commit:Action,remember?:()=>void){
 if(c.screen!=='report'||c.segment>=8||relayPending(c))return;
 if(atStation(c))commit(()=>true);
 const dialog=modal('expedition',stationName(c));
 const content=dialog.querySelector('section')!;
 function paint(){
  const card=view(c);
  if(!card){dialog.close();return;}
  const {title,body,detail,person,phase,actions}=card;
  const chapter=Math.floor(c.segment/3);
  content.innerHTML=`${vista('sites',chapter,stationName(c))}
    <div class="platform-balance"><b>補給 ${c.supplies}</b><span>車體 ${Math.ceil(c.hull)}％</span><span>同行 ${c.people} 人</span></div>
    <div class="platform-event">${person?face(person,58):''}<div><h3>${plain(title)}</h3><p>${plain(body)}</p></div></div>
    ${detail?`<p class="platform-stake">${plain(detail)}</p>`:''}
    <div class="choices">${actions.map((a,i)=>`<button data-choice="${i}" ${a.disabled?'disabled':''}>${plain(a.label)}<small>${plain(a.hint)}</small></button>`).join('')}</div>
    ${phase==='done'&&!actions.length?'<button id="back-to-train" class="primary">回去整備</button>':''}`;
  for(const b of content.querySelectorAll<HTMLButtonElement>('[data-choice]')){
   const action=actions[Number(b.dataset.choice)];
   b.onclick=()=>{
    if(!dialog.open||!b.isConnected||b.disabled)return;
    commit(()=>choose(c,action.id));paint();
   };
  }
  const back=content.querySelector<HTMLButtonElement>('#back-to-train');
  if(back)back.onclick=()=>dialog.close();
  dialog.scrollTop=0;
 }
 if(remember)dialog.addEventListener('close',remember,{once:true});
 paint();dialog.showModal();
 remember?.();
}
export function walkTrain(c:Campaign,commit:Action,seats:()=>void,dispatch:()=>void){
 if(c.screen!=='report')return;
 const dialog=modal('cars','巡車廂'),content=dialog.querySelector('section')!;
 function show(index:number){
  const list=aboard(c),s=summary(c);
  const everyone=list.map(id=>({id,detail:condition(c,id),seat:seatOf(c,id)}));
  const infirmary=everyone.filter(p=>isSick(c,p.id)||c.roster[p.id].strain>=3);
  const here=index===0?infirmary:everyone.filter(p=>!infirmary.includes(p)).filter(p=>index===1?p.seat==='stove'||!p.seat:p.seat&&p.seat!=='stove');
  const subtitle=[
   s.sick?`有 ${s.sick} 人發燒，得歇一歇。`:infirmary.length?'累壞的先在這裡歇一晚。':'沒人發燒。熹把藥箱收回床底下。',
   s.bonds?`有 ${s.bonds} 對旅伴會互相照應。`:'爐子還熱著。沒輪到值班的，都來這裡歇腳。',
   `整備 ${c.level} 級・${rigs[c.level]}。${c.level?`守夜時提早 ${c.level*2} 秒聽見動靜。`:'探照燈還沒裝，值夜班要多留神。'}`
  ][index];
  content.innerHTML=`<nav>${compartments.map((name,i)=>`<button data-car="${i}" aria-pressed="${i===index}">${name}</button>`).join('')}</nav>
   ${vista('cars',index,compartments[index])}<p>${subtitle}</p>
   <div class="choices">${c.segment<8&&list.length?`<button data-seat>安排座位</button><button data-auto>照專長排座</button>`:''}
   ${index===2&&c.segment<8?'<button data-duty>安排輪班</button>':''}</div>
   <p class="seat-note" role="status"></p>
   ${here.map(({id,detail,seat})=>`<div class="platform-event">${face(id,48)}<div><b>${nameOf(id)}・${seat?seatName(seat):'休息中'}</b><small>${plain(detail||c.roster[id].log.at(-1)||'跟車隊一起走。')}</small></div></div>`).join('')}`;
  for(const b of content.querySelectorAll<HTMLButtonElement>('[data-car]'))b.onclick=()=>show(Number(b.dataset.car));
  const bind=(k:string,f:()=>void)=>{const b=content.querySelector<HTMLButtonElement>(k);if(b)b.onclick=f;};
  bind('[data-seat]',()=>{dialog.close();seats();});
  bind('[data-duty]',()=>{dialog.close();dispatch();});
  bind('[data-auto]',()=>{commit(()=>{autoSeat(c);return true;});show(index);content.querySelector('.seat-note')!.textContent='座位排好了，累的人先休息。';});
  dialog.scrollTop=0;
 }
 show(0);dialog.showModal();
}
