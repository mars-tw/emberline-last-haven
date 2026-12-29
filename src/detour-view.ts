import type {Campaign} from './campaign';
import {detourOffer,detourResult} from './detours';
import {nameOf} from './people';
import {mealFor} from './roster';

export function detourLabel(c:Campaign){
 const q=detourOffer(c);
 return q?.person?`繞道接${nameOf(q.person)}`:'等等後車';
}

export function detourView(c:Campaign){
 const q=detourOffer(c);
 if(!q)return '';
 const who=q.person?nameOf(q.person):'後車';
 const art=q.person?`/art/r21/face-${q.person}.webp`:'/art/r5/supply.png';
 const canPay=c.supplies>=q.cost+q.reserve;
 const budget=q.reserve?`還得留 ${q.reserve} 份${q.unit==='群'?'放餌':'守夜'}。`:'';
 const cost=canPay?`補給 ${c.supplies} → ${c.supplies-q.cost}`:`只有 ${c.supplies} 補給，還差 ${q.cost+q.reserve-c.supplies} 份`;
 const meal=q.segment===8?'':`到站開飯目前要 ${mealFor(c)} 份，乘客每滿 3 人吃 1 份。`;
 return `<div class="book-header"><h2 id="detour-title">${q.title}</h2><button id="detour-back">回去整備</button></div>
  <div class="detour-call"><img src="${art}" alt=""><div><b>${who}在等我們</b><p>${q.line}</p></div></div>
  <h3>${q.goal}，${q.gain}</h3>
  <p>${q.pressure}要是沒趕上，補給也拿不回來。</p>
  <p class="detour-cost">${cost}。${budget}${meal}</p>
  <div class="detour-actions"><button id="detour-direct">照原路走<small>不等人，保留補給</small></button>
   <button id="detour-accept" class="primary" ${canPay?'':'disabled'}>${canPay?`等${who}，出發`:'補給不夠'}<small>花 ${q.cost} 補給</small></button></div>`;
}

export function detourHistory(c:Campaign){
 const results=Object.keys(c.detours??{}).map(Number).filter(i=>c.detours![i].state!=='active');
 return results.length?`<details class="detour-history"><summary>一路上等過的人</summary>${results.map(i=>`<p>第 ${i+1} 段・${detourResult(c,i)}</p>`).join('')}</details>`:'';
}
