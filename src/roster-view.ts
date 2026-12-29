/** 座位表、名冊、夜車對話與結局的畫面。只組字串和讀狀態，規則都在 roster／talks／endings。 */
import {modeFor,type Campaign,type Mode} from './campaign';
import {PEOPLE,PERSON,SEATS,SKILLS,nameOf,type SeatId} from './people';
import {COOK_COST,PLACES,TIRED,aboard,canCook,canSit,mealFor,nextMode,seatOf,seatName,strainFor,unnamed,works} from './roster';
import {currentTalk,affordable,type Talk} from './talks';
import {portraits} from './portraits';
import {isSick,condition,summary} from './expedition';
import {plain} from './backup';
import {ENDINGS,afterword,arrivedCount,fates,volunteers,type Fate} from './endings';
export const MODE_NAME:Record<Mode,string>={convoy:'日間護航',defense:'暮色守點',train:'列車守夜'};
export const face=(id:string,size=56)=>`<img class="face" src="/art/r21/face-${id}.webp" width="${size}" height="${size}" alt="${nameOf(id)}" loading="lazy">`;
const dots=(n:number)=>`<span class="strain" data-strain="${n}" aria-label="累 ${n}／3">${[1,2,3].map(i=>`<i data-on="${i<=n}"></i>`).join('')}</span>`;
/** 圖上五個位置，單位是百分比。 */
const SPOT:Record<SeatId,[number,number]>={lookout:[31,17],flank:[36,51],stove:[53,51],medic:[70,51],tail:[89,53]};

export function seatLine(c:Campaign,seat:SeatId,id:string|null,mode:Mode):string{
 if(!id)return '空著。';const p=PERSON.get(id)!,skill=SKILLS[p.skill],fits=skill.seats.includes(seat),e=c.roster[id];
 if(isSick(c,id))return `${p.name}在發燒，這一段得先休息。`;
 if(e.strain>=TIRED)return `${p.name}累壞了，專長和位置都沒作用。先讓${p.name}休息一段。`;
 return fits?`${p.name}（${skill.name}）：${skill[mode]}`:`${p.name}的專長是${skill.name}，坐這裡用不上。`;
}
/** 換人以後得到什麼、失去什麼。 */
export function swapNote(before:Record<SeatId,string|null>,c:Campaign,seat:SeatId,mode:Mode):string{
 const now=c.seats[seat],old=before[seat],gain=(id:string|null)=>id&&!isSick(c,id)&&SKILLS[PERSON.get(id)!.skill].seats.includes(seat)&&!SKILLS[PERSON.get(id)!.skill][mode].includes('用不上')?SKILLS[PERSON.get(id)!.skill].name:'';
 const parts:string[]=[];if(now&&isSick(c,now))parts.push(`${nameOf(now)}還在發燒，先留座位。這一段休息，不出力`);
 else if(now)parts.push(`${nameOf(now)}坐上${seatName(seat)}`+(gain(now)?`，得到「${gain(now)}」`:'，專長用不上'));
 if(old&&old!==now)parts.push(c.seats.lookout===old||Object.values(c.seats).includes(old)?`${nameOf(old)}換到${seatName(seatOf(c,old)!)}`:`${nameOf(old)}下來休息`+(gain(old)?`，少了「${gain(old)}」`:''));
 if(now&&!isSick(c,now)){const s=strainFor(now,seat),t=PERSON.get(now)!.tires?.[seat];parts.push(t?`${t}，這段會累 ${s} 格`:s?`這段會累 ${s} 格`:'坐這裡不會累');}
 return parts.length?parts.join('；')+'。':`${seatName(seat)}空出來了。`;
}
export function seatsView(c:Campaign,picked:SeatId,message:string):string{
 const mode=nextMode(c),info=SEATS.find(s=>s.id===picked)!,ids=aboard(c).sort((a,b)=>Number(!!seatOf(c,a))-Number(!!seatOf(c,b))||PEOPLE.findIndex(p=>p.id===a)-PEOPLE.findIndex(p=>p.id===b)),cooker=works(c,'cook');
 return `<p class="seats-next">下一段：<b>${MODE_NAME[mode]}</b><span>${mealFor(c)?`抵達後開飯 ${mealFor(c)} 補給`:'點位置，再點人。'}</span></p>
<div class="cutaway"><img src="/art/r21/truck-cutaway.webp" alt="卡車剖面，由左到右是車頭瞭望、車側守衛、靠爐、醫護位、車尾">${SEATS.map(s=>{const id=c.seats[s.id];return `<button class="seat" id="seat-${s.id}" data-seat="${s.id}" style="left:${SPOT[s.id][0]}%;top:${SPOT[s.id][1]}%" aria-pressed="${s.id===picked}" aria-label="${s.name}：${id?nameOf(id):'空著'}">${id?face(id,48):'<b>＋</b>'}</button>`;}).join('')}</div>
<div class="seat-info"><h3>${info.name}</h3><p>${seatLine(c,picked,c.seats[picked],mode)}</p><small>${info.base}</small></div>
<p id="seat-note" role="status">${message}</p>
<div class="bench" role="group" aria-label="車上的人">${ids.map(id=>{const seat=seatOf(c,id),ok=canSit(id,picked);return `<button class="rider" data-person="${id}" ${ok?'':'disabled'} data-fit="${SKILLS[PERSON.get(id)!.skill].seats.includes(picked)}" aria-label="${nameOf(id)}，${SKILLS[PERSON.get(id)!.skill].name}，累 ${c.roster[id].strain} 格${seat?'，坐在'+seatName(seat):''}">${face(id,52)}<span>${nameOf(id)}</span><small>${isSick(c,id)?'發燒休息':SKILLS[PERSON.get(id)!.skill].name}</small>${dots(c.roster[id].strain)}${seat?`<em>${seatName(seat)}</em>`:''}</button>`;}).join('')||'<p class="empty">車上還沒有別人。路邊有人在等，開近一點他們就會上來。</p>'}</div>
<div class="seat-actions"><button id="seat-auto" ${ids.length?'':'disabled'}>照專長排</button><button id="seat-clear" ${c.seats[picked]?'':'disabled'}>讓這個位置空著</button><button id="seat-cook" ${canCook(c)?'':'disabled'}>${cooker?`請${nameOf(cooker)}煮一鍋・${COOK_COST} 補給`:'煮一鍋（要會煮飯的人坐爐邊）'}</button></div>`;
}

export type RosterFilter='aboard'|'missed';
const STATUS:Record<string,string>={aboard:'在車上',missed:'沒上車',left:'下車了',parted:'走散',arrived:'抵達燈塔'};
export function rosterView(c:Campaign,filter:RosterFilter,picked:string):string{
 const all=PEOPLE.filter(p=>c.roster[p.id]),on=all.filter(p=>['aboard','arrived'].includes(c.roster[p.id].status)),off=all.filter(p=>!on.includes(p)),list=filter==='aboard'?on:off,p=PERSON.get(picked)&&list.some(x=>x.id===picked)?PERSON.get(picked)!:list[0],e=p?c.roster[p.id]:null,extra=unnamed(c),seat=p?seatOf(c,p.id):null;
 return `<div class="roster-tabs" role="group" aria-label="名冊分類"><button id="roster-aboard" aria-pressed="${filter==='aboard'}">${c.screen==='ending'?'抵達':'車上'} ${on.length} 位</button><button id="roster-missed" aria-pressed="${filter==='missed'}">沒有同行 ${off.length} 位</button></div>
<div class="roster-grid">${list.map(x=>`<button class="mug" data-mug="${x.id}" aria-pressed="${x===p}" aria-label="${x.name}，${STATUS[c.roster[x.id].status]}">${face(x.id,56)}<span>${x.name}</span></button>`).join('')||`<p class="empty">${filter==='aboard'?'名冊還是空的。':'目前沒有錯過的人。'}</p>`}</div>
${p&&e?`<article class="mug-card">${face(p.id,96)}<div><h3>${p.name}<small>${p.age} 歲・${p.job}</small></h3><p><b>${SKILLS[p.skill].name}</b>　${STATUS[e.status]}${seat?'・'+seatName(seat):''}${e.status==='aboard'?'　'+dots(e.strain):''}</p>${condition(c,p.id)?`<p class="platform-stake">${plain(condition(c,p.id))}</p>`:''}<p class="seen">${p.look}。遇到的時候，${p.spot}。</p><p class="wish">心願：${p.wish}</p>${e.log.length?`<ul>${e.log.slice(-3).map(t=>`<li>${plain(t)}</li>`).join('')}</ul>`:''}</div></article>`:''}
${filter==='aboard'&&c.screen!=='ending'?`<p class="roster-extra">連同老席、熹、安，車上一共 ${c.people} 人。${extra?`其中 ${extra} 位在名冊開始記之前就上車，沒有留下名字。`:''}</p>`:''}`;
}

export function talkView(c:Campaign,t:Talk):string{
 return `<div>${portraits(t,c.segment)}<div class="talk-lines">${t.scene(c).map(l=>`<p>${l}</p>`).join('')}</div></div>
 <div class="talk-options">${t.options.map((o,i)=>`<button data-option="${i}" ${affordable(c,o)?'':'disabled'}>${o.text}${o.cost?`<small>${affordable(c,o)?'花':'不夠，要'} ${o.cost} 補給</small>`:''}</button>`).join('')}</div>`;
}
export type Snapshot={talk:Talk|null;trust:Record<string,number>;strain:Record<string,number>};
// answer 會換到下一則，先記下這一則的當事人。
export const snapshot=(c:Campaign):Snapshot=>({talk:currentTalk(c),trust:Object.fromEntries(aboard(c).map(id=>[id,c.roster[id].trust])),strain:Object.fromEntries(aboard(c).map(id=>[id,c.roster[id].strain]))});
export function talkResult(c:Campaign,text:string,before:Snapshot):string{
 const ids=aboard(c),up=ids.filter(id=>c.roster[id].trust>(before.trust[id]??0)),down=ids.filter(id=>c.roster[id].trust<(before.trust[id]??0)),names=(list:string[])=>list.length>4?`${list.slice(0,3).map(nameOf).join('、')}等 ${list.length} 人`:list.map(nameOf).join('、');
 const tired=ids.filter(id=>c.roster[id].strain>(before.strain[id]??0)),fresh=ids.filter(id=>c.roster[id].strain<(before.strain[id]??0));
 const art=before.talk?portraits(before.talk,c.segment,c.talks[before.talk.id]):'';
 return `<div>${art}<div class="talk-lines"><p>${text}</p></div></div>
 <div><ul class="talk-change">${up.length?`<li data-up="true">更相信你了：${names(up)}</li>`:''}${down.length?`<li data-up="false">跟你有點冷：${names(down)}</li>`:''}${fresh.length?`<li data-up="true">比較不累：${names(fresh)}</li>`:''}${tired.length?`<li data-up="false">更累了：${names(tired)}</li>`:''}</ul><button id="talk-next" class="primary">${currentTalk(c)?'車廂另一頭還有人醒著':'回到車廂'}</button></div>`;
}

export const FATES_PER_PAGE=5;
const GROUP:Record<Fate['group'],string>={arrived:'抵達',left:'中途下車',parted:'走散',missed:'沒上車'};
export const finalePages=(c:Campaign)=>Math.ceil(fates(c).length/FATES_PER_PAGE)+2;
export function finaleView(c:Campaign,page:number,companion:string):string{
 const e=ENDINGS[c.ending??'harbor'],list=fates(c),pages=finalePages(c),extra=arrivedCount(c)-list.filter(f=>f.group==='arrived').length;let body='';
 if(page===0)body=`${c.ending==='relay'?'<div class="vista last-light"><img src="/art/u7/dawn.webp" alt="晨光裡的接駁列車"></div>':`<img class="finale-art" src="/art/${e.art}" alt="${e.title}">`}<h3>${e.title}</h3>${[...e.text,...afterword(c)].map(t=>`<p>${t}</p>`).join('')}<p class="finale-count">抵達 ${arrivedCount(c)} 位・沒有同行 ${list.filter(f=>f.group!=='arrived').length} 位・第 ${c.round} 次出發</p>`;
 else if(page<pages-1)body=`<h3>每個人的下落</h3><ul class="fates">${list.slice((page-1)*FATES_PER_PAGE,page*FATES_PER_PAGE).map(f=>`<li data-group="${f.group}">${face(f.id,56)}<div><b>${f.name}</b><small>${f.group==='arrived'?'抵達燈塔':`${GROUP[f.group]}・${f.where.replace(/^沒上車・/,'')}`}</small><p>${f.text}</p></div></li>`).join('')}</ul>${extra>0&&page===pages-2?`<p class="roster-extra">還有 ${extra} 位沒留下名字的人，也都一起到了。</p>`:''}`;
 else{const able=volunteers(c);body=`<h3>帶著名冊再出發</h3><p>走過 ${new Set(c.endings).size} 種結局，共 5 種。${c.endings.includes('relay')?'下趟車，試著換個人守夜，或把最後一桶油留給別人。':`這趟幫了 ${summary(c).rescues} 站。幫忙三站，再接到兩次回音，試試看能不能讓沿線的人自己接班。`}</p><p>下趟會碰到不同的人。補給和車況重新開始，名冊和設定都留著。</p><p>${able.length?'可以找一位陪你再跑一趟，不找也行。':'這次沒有人可以陪你回去。'}</p><div class="bench">${able.map(id=>`<button class="rider" data-companion="${id}" aria-pressed="${id===companion}">${face(id,52)}<span>${nameOf(id)}</span><small>${SKILLS[PERSON.get(id)!.skill].name}</small></button>`).join('')}</div><button id="again" class="primary">${companion?`和${nameOf(companion)}一起出發`:'自己出發'}</button>`;}
 return `<div class="finale-body">${body}</div><nav class="finale-nav"><button id="finale-prev" ${page?'':'disabled'}>上一頁</button><span>${page+1} / ${pages}</span><button id="finale-next" ${page<pages-1?'':'disabled'}>下一頁</button></nav>`;
}

/** 第一次用得上時跳出的一句話，配合 target 的外框一起出現。 */
export type Hint={key:string;who:string|null;text:string;target:string};
export function hintsFor(c:Campaign):Hint[]{
 if(c.screen!=='play')return [];const p=c.progress,m=modeFor(c.segment),out:Hint[]=[],add=(key:string,who:string|null,text:string,target='')=>{if(!c.hints.includes(key))out.push({key,who,text,target});};
 const s=(k:Parameters<typeof works>[1])=>works(c,k);
 if(m==='convoy'){
  if(c.segment!==0&&p.stops.some(q=>!q.done&&p.time>=q.at-1))add('first-stop',null,'靠過去，把人接上車。','stop');
  if(p.stops.filter(q=>!q.done&&p.time>=q.at-1).length>1)add('either',null,'兩邊都有人，先接哪邊？','stop');
  if(c.segment===3)add('ice',null,'冰上會打滑。看到裂紋就換一道，甩尾會把腳下的冰震裂。','ice');
  if(c.segment===6&&p.time>3)add('wave',null,'右邊會有大浪。待在右側會傷車，不過爬車的也會被沖走。','wave');
  if(s('scout'))add('scout-road',s('scout'),`${nameOf(s('scout')!)}在瞭望。上方的箭頭就是前面有人的位置。`,'sign');
  if(s('gun')&&p.enemies.length)add('gun-aim',s('gun'),`${nameOf(s('gun')!)}準備好了。想先打哪隻就點哪隻，爬在車上的也行。`,'enemy');
  if(s('mech')&&c.hull<100)add('mech-weld',s('mech'),`按「補焊」，${nameOf(s('mech')!)}會停火修車，三秒補 8％。`,'#act-weld');
  if(s('hand')&&p.cracks.some(k=>k.open))add('hand-push',s('hand'),`${nameOf(s('hand')!)}在車上，卡進冰洞會馬上推出來。`,'ice');
  if(s('rope')&&p.lastMiss)add('rope-throw',s('rope'),`剛剛錯過的人還拉得回來，五秒內按「拋繩」。`,'#act-rope');
  if(s('medic')&&p.stops.some(q=>q.hurt&&!q.done))add('medic-seat',s('medic'),`${nameOf(s('medic')!)}在醫護位，受傷的人這次接得上車。`,'stop');
 }
 if(m==='defense'&&p.started){
  if(c.segment===7)add('flood',null,'潮水會帶走月台下的補給。按「搬箱」搶救，搬的時候沒有人開火。','#act-haul');
  if(s('hand')&&c.segment===7)add('hand-haul',s('hand'),`有${nameOf(s('hand')!)}在，搬一箱只要一半時間。`,'#act-haul');
  if(s('scout')&&p.baitLeft>0&&!p.used.shift)add('scout-bait',s('scout'),`誘餌放錯邊沒關係，點另一側可以免費改放一次。`,'bait');
  if(s('gun')&&p.enemies.length)add('gun-aim',s('gun'),`${nameOf(s('gun')!)}準備好了。想先打哪隻就點哪隻。`,'enemy');
  if(s('mech')&&c.hull<100)add('mech-weld',s('mech'),`按「補焊」，${nameOf(s('mech')!)}會停火修車，三秒補 8％。`,'#act-weld');
  if(s('radio')&&p.defenseBatch<3)add('radio-hold',s('radio'),`按「喊停」，${nameOf(s('radio')!)}會把下一批引開八秒。`,'#act-hold');
 }
 if(m==='train'&&p.started){
  if(s('kid'))add('kid-ear',s('kid'),`${nameOf(s('kid')!)}耳朵很利，會先說下一波從哪邊來。`,'signal');
  if(s('radio')&&c.supplies>=3)add('radio-whistle',s('radio'),`按「鳴笛」，花 3 補給，哪一側都擋得住。`,'#act-whistle');
  if(s('gun')&&!p.used.shot)add('gun-window',s('gun'),`${nameOf(s('gun')!)}守著窗邊，第一次擋窗戶不花補給。`,'#counter-window');
  if(s('mech')&&!p.used.brace)add('mech-brace',s('mech'),`${nameOf(s('mech')!)}補強過車廂，第一次硬扛不會傷車。`,'#brace');
 }
 return out;
}
export {PLACES};
