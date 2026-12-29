/** 輪班表和中繼站的畫面文字。數字都從規則函式拿，這裡只負責講成人話，不攤公式。 */
import {PERSON,SKILLS,dutyOf,nameOf} from './people';
import {sayOf} from './roster';
import {armorDamage,beastWave,BEAST_EXTRA,braceFree,counterCost,defenseReward,guardPower,relayPending,relayNames,nightPresentation,actualThreat,type Campaign} from './campaign';
import {CREW_NAMES,CREW_TRAITS,TRAIT_ROLES,ROLES,crewPreview,crewEffects,driftSeconds,driverNumbers,watchNumbers,fatigueNumbers,assign,fatigueAfter,repairAmounts,type Crew,type Role} from './journey';
export const ROLE_NAMES={driver:'開車',watch:'守夜',rest:'休息'};
export const ZONE_NAMES={window:'窗戶',roof:'車頂'};
export const NIGHT_ACTIONS={window:'擋窗戶',roof:'擋車頂',brace:'硬扛',whistle:'鳴笛'};
const CASES={rescue:'救援包',repair:'工具箱'};
/** 夜裡三顆按鈕：做什麼、花多少、會怎樣。花費和結果跟規則用同一組函式。 */
export function nightControlText(c:Campaign,choice:'window'|'roof'|'brace'){
 const e=nightPresentation(c),extra=(e?e.wave>3:beastWave(c))?BEAST_EXTRA:0,shield=e?.beforeShield??c.crew.shield,action=NIGHT_ACTIONS[choice],picked=e?.choice===choice?'・選了這個':'';
 if(choice==='brace'){
  if(e&&e.phase!=='selected'&&e.outcome==='blocked'&&e.beforeShield===1)return `${action}／這一下擋住了，護板用掉了`;
  const spent=!shield&&watchNumbers(c.crew,c.level).shield===1;
  return `${action}・免費，${(!e&&braceFree(c)||e?.choice==='brace'&&e.outcome==='countered')?'車廂補強過，車沒事':shield?'用掉護板，車沒事':`${spent?'護板用過了':'沒有護板'}，車體 -${armorDamage(c,Math.max(3,7-c.level)+extra,e?.beforePadding).damage}％`}${picked}`;
 }
 const cost=e?.choice===choice?e.cost??2:counterCost(c,choice),matches=(e?.threat??actualThreat(c))===choice;
 const usedNet=choice==='roof'&&e?.choice==='roof'&&cost===0&&c.progress.used.net===2;
 const price=usedNet?'已用護網':cost?`${cost} 補給`:'這次免費';
 return `${action}・${price}，${e?matches?'車沒事':shield?'擋錯邊，護板扛下來':`擋錯邊，車體 -${armorDamage(c,12+extra,e?.beforePadding).damage}％`:'擋對邊車就沒事'}${picked}`;
}
export function nightControlParts(c:Campaign,choice:'window'|'roof'|'brace'){
 const full=nightControlText(c,choice),dot=full.indexOf('・'),comma=full.indexOf('，',dot+1),slash=full.indexOf('／');
 if(slash>=0)return {full,action:full.slice(0,slash),cost:'',outcome:full.slice(slash)};
 if(dot>=0&&comma>dot)return {full,action:full.slice(0,dot),cost:full.slice(dot,comma),outcome:full.slice(comma)};
 return {full,action:full,cost:'',outcome:''};
}
const table=(c:Campaign,selected:'rescue'|'repair'|null='rescue')=>`<img class="table-art chapter-${Math.floor(c.segment/3)}" src="/art/content-r5/${selected??'rescue'}.webp" alt="桌上的${selected==='repair'?'工具箱':'救援包'}">`;
export const caseIcon=(id:string)=>`<img class="case-icon" src="/art/content-r5/${id}.webp" alt="${id==='rescue'?'救援包，裡面是繃帶和藥':'工具箱，裡面是扳手和零件'}">`;
/** 工具箱總共修 18％：先補車，補不完的零件留著。 */
export function repairAccount(before:number){const a=repairAmounts(before);return !a.repaired?`車好好的，${a.stored}％ 零件全部留著，下次被撞會自動拿來補。`:`車體 ${before}→${before+a.repaired}％${a.stored?`，剩 ${a.stored}％ 零件先留著，下次被撞會自動拿來補。`:'，零件剛好用完。'}`;}
/** 為什麼變快、變慢：只講這個人現在的狀況，數字和規則一致。 */
export function crewReason(crew:Crew,level:number,person:number,role:Role){
 const name=CREW_NAMES[person],why:string[]=[];
 if(role==='driver'){const n=driverNumbers(crew,person);if(n.trait)why.push(`${name}熟車，少等 ${n.trait} 秒`);if(n.fatigue)why.push(`累了手慢，多等 ${n.fatigue*n.rate} 秒`);if(!why.length)why.push('精神還好，動作正常');}
 if(role==='watch'){const n=watchNumbers(crew,level,person);if(n.trait)why.push(`${name}是夜巡老手，多 ${n.trait} 秒`);if(n.level)why.push(`整備 ${n.level} 級，多 ${n.level*n.levelRate} 秒`);if(n.fatigue)why.push(`累了會恍神，少 ${n.fatigue*n.rate} 秒`);if(!why.length)why.push('精神還好，耳朵正常');why.push(n.shield?'上一段有休息，扛得動護板':'上一段沒休息，扛不動護板');}
 if(role==='rest'){const n=fatigueNumbers(crew,person);why.push(n.before?`${name}${person===2?'很會睡，一次能消':'睡一覺能消'} ${n.recovery} 格`:'可以換更累的人來睡');}
 return `<span class="crew-why" data-why="${role}">${why.join('；')}。</span>`;
}
export function relayValues(c:Campaign,choice:'rescue'|'repair'){return `帶走以後：同行 ${c.people+(choice==='rescue'?2:0)} 人、補給 ${c.supplies+(choice==='rescue'?4:0)}、火力 ${guardPower({...c,people:c.people+(choice==='rescue'?2:0),relay:choice==='rescue'?{...c.relay,[Math.floor(c.segment/3)]:'rescue'}:c.relay})}、車體 ${choice==='repair'?c.hull+repairAmounts(c.hull).repaired:c.hull}％、備用零件 ${c.repairCredit+(choice==='repair'?repairAmounts(c.hull).stored:0)}％。`;}
export function rescuePower(c:Campaign){const before=guardPower(c),after=guardPower({...c,people:c.people+2,relay:{...c.relay,[Math.floor(c.segment/3)]:'rescue'}});return before===after?`守衛火力還是 ${after}`:`守衛火力 ${before}→${after}`;}
export function relayLoss(c:Campaign,choice:'rescue'|'repair'){
 if(choice==='rescue')return `${relayNames(c).join('、')}留在站裡，少 4 補給，夜裡也少人幫忙修車。`;
 const {repaired,stored}=repairAmounts(c.hull);return [repaired?`車體少修 ${repaired}％`:'',stored?`少 ${stored}％ 備用零件`:''].filter(Boolean).join('，')+'。';
}
export function plannedCrew(c:Campaign,change?:{person:number;role:Role}){const next=structuredClone(c.crew);if(change)assign(next,change.role,change.person);return next;}
export function crewRiskView(c:Campaign,i:number,change?:{person:number;role:Role}){
 const next=plannedCrew(c,change),role=ROLES.find(r=>next.plan[r]===i)!;
 if(next.fatigue[i]!==3||role==='rest')return '';
 const d=driverNumbers(next,i),w=watchNumbers(next,c.level,i),base=w.base+w.level*w.levelRate+w.trait;
 return `<span class="crew-risk">${role==='driver'?`累到底了，甩完要等 ${d.seconds} 秒才能再甩，比平常慢 ${d.fatigue*d.rate} 秒。`:`累到底了，只能提早 ${w.seconds} 秒發現，平常有 ${base} 秒。${w.shield?'還扛得動護板，能擋一次撞擊。':'也扛不動護板，撞過來車會受傷。'}`}</span>`;
}
export function crewCardView(c:Campaign,i:number,change?:{person:number;role:Role}){
 const next=plannedCrew(c,change),role=ROLES.find(r=>next.plan[r]===i)!,after=fatigueAfter(next)[i],n=watchNumbers(next,c.level,i);
 const effect=role==='driver'?`甩完等 ${driftSeconds(next)} 秒能再甩${next.fatigue[i]===3?'（累到手慢）':''}`:role==='watch'?`提早 ${n.seconds} 秒發現・${n.shield?'能擋 1 次撞擊':'擋不了撞擊'}`:next.fatigue[i]===after?'本來就不累，躺著也好':`睡一覺，疲勞少 ${next.fatigue[i]-after} 格`;
 const bar=(value:number,kind:string)=>`<span class="fatigue-bar" data-time="${kind}" aria-label="${kind==='current'?'現在':'這段走完'}疲勞 ${value}／3">${[1,2,3].map(n=>`<i data-filled="${n<=value}" data-change="${kind==='forecast'&&n<=Math.max(after,next.fatigue[i])&&n>Math.min(after,next.fatigue[i])}" data-direction="${after>next.fatigue[i]?'increase':'decrease'}"></i>`).join('')}</span>`;
 return `<span class="card-role">${CREW_NAMES[i]}・${change&&c.crew.plan[role]!==i?ROLE_NAMES[ROLES.find(r=>c.crew.plan[r]===i)!]+'改成':''}${ROLE_NAMES[role]}</span><span data-fatigue-person="${i}" class="card-fatigue" aria-label="疲勞現在 ${next.fatigue[i]} 格，這段走完 ${after} 格">疲勞 ${next.fatigue[i]}→${after} 格 ${bar(next.fatigue[i],'current')}<span class="fatigue-arrow">到</span>${bar(after,'forecast')}</span><span class="card-effect ${role==='watch'?'watch-source':next.fatigue[i]===3&&role!=='rest'?'crew-risk':''}">${effect}</span>`;
}
export function crewEffectView(c:Campaign,change?:{person:number;role:Role}){
 const next=plannedCrew(c,change);
 const metrics=(crew:Campaign['crew'])=>[driftSeconds(crew),watchNumbers(crew,c.level).seconds,crew.fatigue[crew.plan.rest]-fatigueNumbers(crew,crew.plan.rest).after];
 const old=metrics(c.crew),values=metrics(next),shield=[crewEffects(c.crew).shield,crewEffects(next).shield];
 const say=[(n:number)=>`甩完等 ${n} 秒`,(n:number)=>`提早 ${n} 秒發現`,(n:number)=>`疲勞少 ${n} 格`],extra=shield[1]>shield[0]?'，還多擋一次撞擊':shield[1]<shield[0]?'，但擋不了撞擊了':'';
 return crewPreview(next,c.level).map((t,i)=>{const role=ROLES[i],from=CREW_NAMES[c.crew.plan[role]],to=CREW_NAMES[next.plan[role]];return `<p data-effect="${role}">${t}${change&&(values[i]!==old[i]||i===1&&extra)?`<strong class="effect-delta">原本${from}${ROLE_NAMES[role]}${say[i](old[i])}，換${to}${say[i](values[i])}${i===1?extra:''}</strong>`:''}<span class="effect-cause">${crewReason(next,c.level,next.plan[role],role)}</span></p>`;}).join('')+`<div class="fatigue-forecast"><b>這段走完的疲勞</b>${CREW_NAMES.map((name,i)=>`<span>${name} ${next.fatigue[i]}→${fatigueAfter(next)[i]} 格${fatigueAfter(next)[i]===3?'（累到底，該睡了）':''}</span>`).join('')}</div>`;
}
/** 夜裡多修的 2％，修到滿為止。 */
const NIGHT_HELP='夜車開完，他們會再多修 2％（滿了就不用）';
export function relaySummary(c:Campaign){const ch=Math.floor(c.segment/3),key=String(ch),r=c.relayResults[key];return c.relay[key]==='rescue'?`帶走了救援包，${relayNames(c,ch).join('、')}上車。工具箱留在站裡。`:c.relay[key]==='repair'?`帶走了工具箱，${r?.repaired?`車修了 ${r.repaired}％`:'車不用修'}，備用零件 ${c.repairCredit}％。救援包留在站裡。`:'';}
export function rescueTeamView(c:Campaign){const ch=Math.floor(c.segment/3);return `<div class="rescue-people">${c.cast[ch]?.[5]==='lin'&&c.cast[ch]?.[6]==='he'?'<img src="/art/content-r16/rescue-portraits.webp" alt="左：林叔，拿著扳手；右：阿禾，提著一盞燈">':(c.cast[ch]??[]).slice(5,7).filter(id=>PERSON.has(id)).map(id=>`<img class="face mate" src="/art/r21/face-${id}.webp" alt="${PERSON.get(id)!.name}">`).join('')}<div>${(c.cast[ch]??[]).slice(5,7).filter(id=>PERSON.has(id)&&relayNames(c,ch).includes(nameOf(id))).map((id,i)=>`<span><b>${nameOf(id)}</b>：「${dutyOf(id,i===1)}」${i?'幫忙看外面':'幫忙修車'}</span>`).join('')}</div></div>`;}
export function relayReceipt(c:Campaign){
 const ch=Math.floor(c.segment/3),key=String(ch),choice=c.relay[key],r=c.relayResults[key],left=choice==='rescue'?'repair':'rescue',base=defenseReward(c),crates=Math.max(0,c.reward-base.total);
 return `<section class="relay-receipt"><p class="eyebrow">車體 ${c.hull}％・備用零件 ${c.repairCredit}％</p>${choice==='rescue'||choice==='repair'?`<div class="selected-case-art sealed-case">${caseIcon(left)}<span>留在站裡：${CASES[left]}</span></div>`:table(c)}${choice==='rescue'?rescueTeamView(c):''}<h3>${choice==='rescue'||choice==='repair'?caseIcon(choice)+`帶走了${CASES[choice]}`:'這一站已經過了'}</h3><p>${choice==='rescue'?`${(c.cast[ch]??[]).slice(5,7).filter(id=>PERSON.has(id)).map(id=>`${nameOf(id)}：「${sayOf(c,id)}」`).join('')}同行 +2、補給 +4，守衛火力 ${guardPower(c)}。`:choice==='repair'&&r?repairAccount(r.before):'那時候選了什麼，沒有記下來。'}</p><p class="sealed-values">現在同行 ${c.people} 人、補給 ${c.supplies}、守衛火力 ${guardPower(c)}。剛才守住這一站，拿到 ${c.reward} 補給${base.bonus||crates?`（撐完給 ${base.base}${base.bonus?`、引開敵人多 ${base.bonus}`:''}${crates?`、搬回來的箱子多 ${crates}`:''}）`:''}。</p><p>${CASES[left]}就留給後面的人用。</p><div class="pending-repairs"><b>接下來</b><p>${choice==='repair'?c.repairCredit?`車再被撞，又沒人擋得住的時候，會自動拿備用零件來補，總共能補 ${c.repairCredit}％。`:'零件都用在車上了。路上小心，別再撞壞。':`${NIGHT_HELP}。`}</p></div><button id="relay-roster" class="primary">安排下一段誰做什麼</button></section>`;
}
export function swapPreview(c:Campaign,person:number,role:Role){const other=c.crew.plan[role],old=ROLES.find(r=>c.crew.plan[r]===person)!;return `${CREW_NAMES[person]}和${CREW_NAMES[other]}對調：${CREW_NAMES[person]} ${ROLE_NAMES[old]} → ${ROLE_NAMES[role]}；${CREW_NAMES[other]} ${ROLE_NAMES[role]} → ${ROLE_NAMES[old]}。換班不會變得比較不累喔。`;}
export function dispatchView(c:Campaign,selected:'rescue'|'repair'|null=null,applied=false){
 const ch=Math.floor(c.segment/3);
 if(relayPending(c)){
  const a=repairAmounts(c.hull),power=guardPower({...c,people:c.people+2,relay:{...c.relay,[ch]:'rescue'}});
  return `<section class="relay-choice" data-chapter="${ch}"><p class="relay-intro">車上只塞得下一箱，另一箱留給後面的人。</p><p class="relay-current">現在車體 ${c.hull}％・備用零件 ${c.repairCredit}％</p>${table(c,selected)}<div class="case-grid"><article data-selected="${selected==='rescue'}"><h3>${caseIcon('rescue')}救援包</h3><p class="case-summary">+4 補給、+2 人、<span class="keep-word">火力 ${power}</span></p><div class="case-people">${(c.cast[ch]??[]).slice(5,7).filter(id=>PERSON.has(id)&&!c.roster[id]).map(id=>{const p=PERSON.get(id)!;return `<span><img class="face" src="/art/r21/face-${id}.webp" width="40" height="40" alt="">${p.name}<small>${SKILLS[p.skill].name}</small></span>`;}).join('')}</div><dl><dt>帶了會怎樣</dt><dd>${relayNames(c,ch).join('、')}跟著上車，${rescuePower(c)}。${NIGHT_HELP}。</dd><dt>什麼時候選</dt><dd>補給快見底，或想多載兩個人。</dd><dt>不帶的話</dt><dd>${relayLoss(c,'rescue')}</dd></dl><button id="relay-rescue" aria-pressed="${selected==='rescue'}" ${selected==='rescue'?'disabled':''}>${selected==='rescue'?'選好了：救援包':'選救援包・補給 +4'}</button></article><article data-selected="${selected==='repair'}"><h3>${caseIcon('repair')}工具箱</h3><p class="case-summary">${a.repaired?`車體修到 ${c.hull+a.repaired}％`:'車不用修'}${a.stored?`、零件留 ${a.stored}％`:''}</p><dl><dt>帶了會怎樣</dt><dd>${repairAccount(c.hull)}</dd><dt>什麼時候選</dt><dd>${c.hull<82?'車傷得重，先把車顧好。':c.hull<100?'車有點傷，補滿還有剩。':'車好好的，想多留一份保險。'}</dd><dt>不帶的話</dt><dd>${relayLoss(c,'repair')}</dd></dl><button id="relay-repair" aria-pressed="${selected==='repair'}" ${selected==='repair'?'disabled':''}>${selected==='repair'?'選好了：工具箱':`選工具箱・${a.repaired?`修車 +${a.repaired}％`:`零件 +${a.stored}％`}`}</button></article></div><p class="relay-forecast">${selected?relayValues(c,selected):'點一箱，先看帶走以後會怎樣。'}</p><p class="relay-lock">${selected?'現在還能換，出發就定了。':'先選一箱。'}</p><button id="relay-depart" ${selected?'class="primary"':'disabled'}>${selected?`帶${CASES[selected]}出發`:'先選一箱，才能出發'}</button></section>`;
 }
 return `<p class="roster-intro">${applied?'換好了。想再調整，直接點別的職務。':'開車、守夜、休息各一個人，出發前都能換。'}</p><p class="fatigue-caption">左邊是現在，右邊是這段走完。</p><div class="crew-list">${CREW_NAMES.map((name,i)=>`<article class="crew-row" data-person="${i}"><div class="crew-identity"><div class="crew-portrait portrait-${i}" role="img" aria-label="${name}頭像"></div><div><b>${name}</b><span class="current-role">${ROLE_NAMES[ROLES.find(r=>c.crew.plan[r]===i)!]}</span><span class="fatigue-number">疲勞 ${c.crew.fatigue[i]}／3${c.crew.rested===i?'・剛睡飽':''}</span></div></div><p class="crew-trait" data-active="${c.crew.plan[TRAIT_ROLES[i]]===i}"><b>最適合${ROLE_NAMES[TRAIT_ROLES[i]]}</b><span>${CREW_TRAITS[i]}</span></p><div class="crew-card-plan">${crewCardView(c,i)}</div><div class="role-switch" role="group" aria-label="${name}職務">${ROLES.map(role=>`<button id="crew-${role}-${i}" data-person="${i}" data-role="${role}" aria-pressed="${c.crew.plan[role]===i}">${ROLE_NAMES[role]}</button>`).join('')}</div></article>`).join('')}</div><div class="swap-panel" data-state="${applied?'applied':'idle'}"><p id="swap-preview" role="status">${applied?'換好了。累的人還是一樣累。':'點一個職務，就跟原本那個人對調。'}</p><div id="crew-comparison" hidden></div><button id="crew-apply" disabled>${applied?'換好了':'確定對調'}</button></div><details class="crew-effect"><summary>為什麼有快有慢？</summary>${crewEffectView(c)}</details><p class="crew-history">現在的疲勞：${CREW_NAMES.map((name,i)=>`${name} ${c.crew.fatigue[i]}`).join('・')}</p>`;
}

export function crewComparison(c:Campaign,person:number,role:Role){const next=plannedCrew(c,{person,role});const changed=ROLES.filter(r=>c.crew.plan[r]!==next.plan[r]);return `<div class="swap-delta">${changed.map(r=>{const before=crewPreview(c.crew,c.level)[ROLES.indexOf(r)],after=crewPreview(next,c.level)[ROLES.indexOf(r)];return `<p>${before} → ${after}</p>`;}).join('')}</div><details class="comparison-details"><summary>換班前後比一比</summary><div class="swap-columns">${[c.crew,next].map((crew,n)=>`<section><b>${n?'換班後':'換班前'}</b>${CREW_NAMES.map((name,i)=>{const r=ROLES.find(r=>crew.plan[r]===i)!,after=fatigueAfter(crew)[i];return `<p>${name}・${ROLE_NAMES[r]}<br>疲勞 ${crew.fatigue[i]}→${after} 格<small>${r==='driver'?`甩完等 ${driftSeconds(crew)} 秒`:r==='rest'?crew.fatigue[i]===after?'本來就不累':`疲勞少 ${crew.fatigue[i]-after} 格`:`提早 ${watchNumbers(crew,c.level,i).seconds} 秒發現，${watchNumbers(crew,c.level,i).shield?'能擋 1 次':'擋不了撞擊'}`}<br>${crewReason(crew,c.level,i,r)}</small></p>`;}).join('')}</section>`).join('')}</div></details>`;}
