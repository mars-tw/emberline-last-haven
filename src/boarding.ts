import {advance,counterCost,modeFor,nightPresentation,note,relayPending,type Campaign} from './campaign';
import {PLACES} from './roster';
import {detourOffer} from './detours';
import {nameOf} from './people';
import {rollCall} from './passengers';

export type Route='direct'|'detour';
export type Gear='net'|'bell';
export const canBoard=(c:Campaign)=>c.screen==='report'&&modeFor(c.segment)==='defense'&&!relayPending(c);

// 等到選好車廂才一次確認繞道和登車。關閉視窗不扣補給。
export function boardTrain(c:Campaign,route:Route,gear:Gear){
 if(!canBoard(c)||!advance(c,route))return false;
 c.progress.used[gear]=1;
 note(c,gear==='bell'?'熹接通車頭的警鈴，頭一波多 5 秒準備。':'老席繫好行李車的網子，第一次擋車頂不用補給。');
 return true;
}

export function outfit(c:Campaign){
 const {net,bell}=c.progress.used;
 if(bell)return '車頭警鈴・開場多 5 秒準備';
 if(net===1)return '行李車・首次擋車頂免費';
 if(net===2)return `護網已用掉，下次要 ${counterCost(c,'roof')} 補給`;
 return '';
}

// 反制後波次已經前進，等這一下的回饋播完才收起費用提示。
export function trainGearHint(c:Campaign){
 const p=c.progress,feedback=nightPresentation(c);
 if(p.dawn!==undefined)return '';
 if(!p.started||p.used.net===1)return outfit(c);
 if(p.used.net===2&&feedback?.choice==='roof'&&feedback.cost===0)return outfit(c);
 if(p.used.bell&&p.wave===1&&!feedback)return outfit(c);
 return '';
}

export function boardingGate(c:Campaign,route:Route,commit:(fn:()=>boolean)=>void){
 if(!canBoard(c)||document.getElementById('boarding'))return false;
 const d=document.createElement('dialog');
 d.id='boarding';d.className='platform-modal';d.setAttribute('aria-labelledby','train-line');
 const destination=PLACES[c.segment+1];
 const q=route==='detour'?detourOffer(c):null;
 const load=q?`等${q.person?nameOf(q.person):'後車'}，上車扣 ${q.cost} 補給。`:'貨車綁好了。';
 d.innerHTML=`<div class="book-header"><h2 id="train-line">末班車往${destination}</h2><button id="platform-back">回月台</button></div>
 <img class="transfer" src="/art/u10/boarding.webp" alt="貨車開上平車，乘客提燈走進列車">
 <div class="platform-balance"><b>${PLACES[c.segment]}發車</b><span>今晚 ${c.people} 人搭車</span></div>
 <p class="timetable">${load}${c.segment===7?'這班直達燈塔。':'天亮再把車開下來。'}</p>
 <div class="roll-call" id="boarding-talk"></div>
 <div class="choices"><button id="board-bell">上車接警鈴<small>第一波多 5 秒</small></button>
 <button id="board-net" class="primary">上車拉護網<small>首次擋車頂免費</small></button></div>`;
 d.querySelector('#boarding-talk')!.textContent=rollCall(c);
 d.querySelector<HTMLButtonElement>('#platform-back')!.onclick=()=>d.close();
 d.onclose=()=>d.remove();
 for(const gear of ['bell','net'] as const){
  d.querySelector<HTMLButtonElement>('#board-'+gear)!.onclick=()=>{
   if(!d.open)return;
   commit(()=>{
    if(!boardTrain(c,route,gear))return false;
    d.close();return true;
   });
  };
 }
 document.body.append(d);d.showModal();return true;
}
