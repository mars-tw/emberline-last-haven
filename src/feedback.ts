import {modeFor,campaignRaids,guardPower,nightPresentation,waveCount,beastWave,type Campaign} from './campaign';
import {LANE_NAMES,baitMatches,type Lane} from './journey';
import {nameOf} from './people';
import {mealText} from './roster';

export function lureState(c:Campaign,e:Campaign['progress']['enemies'][number]){
 if(e.attracted)return 'diverted';
 return e.exit||c.progress.baitLeft>0&&baitMatches(c.progress.bait,e.lane??'center')?'turning':'unaffected';
}
export function diversionProgress(c:Campaign){
 return Object.entries(c.progress.diversion).filter(([group,r])=>r.escaped>0||c.progress.enemies.some(e=>e.group===group&&(e.exit||c.progress.baitLeft>0&&baitMatches(c.progress.bait,e.lane??'center')))).map(([group,r])=>`${group.startsWith('legacy')?'前一批':`第 ${group[0]} 批`}${LANE_NAMES[group.split(':')[1] as Lane]}走掉 ${r.escaped}／${r.total} 隻${r.escaped===r.total?'，全走光了':`，還有 ${r.total-r.escaped} 隻`}`);
}
/** 畫面最上面那一行：離過關還差什麼。 */
export function countdown(c:Campaign){
 const p=c.progress,m=modeFor(c.segment);if(c.screen==='report')return `補給 +${c.reward}`;if(c.screen!=='play')return '';
 if(m==='convoy'){const need=Math.max(0,2-p.flung);return p.time<48?`${Math.ceil(48-p.time)} 秒到站`:need?`再甩掉 ${need} 隻才能進站`:'進站了';}
 if(m==='defense')return !p.started?'誘餌要放哪邊？':p.time<40?`再守 ${Math.ceil(40-p.time)} 秒`:'貨裝好了';
 const event=nightPresentation(c);if(p.dawn!==undefined)return p.dawn>0?'燈照過來了':'叫燈塔照過來';if(event)return event.wave>3?'大傢伙':`第 ${event.wave}／3 波`;return !p.started?'先聽，再猜':beastWave(c)?'大傢伙來了':`第 ${p.wave}／3 波`;
}
/** 底下一行小字：順便要做到的事。 */
export function clockNote(c:Campaign){
 const p=c.progress,m=modeFor(c.segment);if(c.screen!=='play')return '';
 if(m==='convoy')return p.time<48&&p.flung<2?`甩掉 ${p.flung}／2 隻`:p.time<48?`甩掉 ${p.flung} 隻`:`最多再 ${Math.max(0,Math.ceil(78-p.time))} 秒`;
 if(m==='defense')return p.started?`整群離站 ${Math.min(2,p.divertedGroups.length)}／2`:'';
 return p.started&&!nightPresentation(c)&&!p.dawn?`${Math.ceil(p.warning)} 秒後撞上來`:'';
}

/** 這一段接上車的人。舊存檔沒有名字時只寫人數。 */
function rescuedNames(c:Campaign){const names=Object.keys(c.roster).filter(id=>c.roster[id].status==='aboard'&&c.roster[id].at===c.segment).map(nameOf);return names.length?`接到${names.join('、')}`:c.progress.rescued?`救回 ${c.progress.rescued} 人`:'這一段沒有接到人';}
export function reportSummary(c:Campaign){
 const p=c.progress;
 return modeFor(c.segment)==='convoy'?`${rescuedNames(c)}。火力 ${guardPower(c)}，補給 +${c.reward}。${mealText(c)}`:modeFor(c.segment)==='defense'?`${p.attracted?`引走 ${p.attracted} 隻，整群離站 ${p.divertedGroups.length} 群。`:'一隻都沒引開，全靠硬守。'}${Object.entries(p.diversion).filter(([,r])=>r.escaped===r.total).map(([g])=>`第 ${g[0]} 批${LANE_NAMES[g.split(":")[1] as Lane]}全走光了。`).join("")}車體 ${Math.ceil(c.hull)}％。補給 +${c.reward}。${mealText(c)}`:`${waveCount(c)===5?'五':'三'}波擋下 ${p.countered} 波，${p.impacts?`被撞 ${p.impacts} 次`:'一次都沒被撞到'}。補給 +${c.reward}。${mealText(c)}`;
}

/** Same predicate as the simulation; the preview never spends or mutates state. */
export function baitForecast(c:Campaign,lane:Lane){
 const p=c.progress,live=p.enemies.filter(e=>!e.attracted&&e.state!=='death'&&e.state!=='flung');
 const matched=live.filter(e=>e.lane===lane&&!e.exit);
 const speed=lane==='west'?25:lane==='east'?40:30,target=lane==='west'?75:lane==='east'?285:180;const etas=matched.map(e=>Math.max(0,Math.hypot(target-e.x,285-e.y)-12)/speed+(lane==='west'?target+48:408-target)/22);
 return {etaMin:etas.length?Math.floor(Math.min(...etas)):0,etaMax:etas.length?Math.ceil(Math.max(...etas)):0,ids:matched.map(e=>e.id),count:!p.started?(campaignRaids(c)[0].lanes.find(g=>g.lane===lane)?.count??0):matched.length,unaffected:!p.started?campaignRaids(c)[0].lanes.filter(g=>g.lane!==lane).reduce((n,g)=>n+g.count,0):live.filter(e=>e.lane!==lane&&!e.exit).length,exiting:live.filter(e=>e.exit).length,cost:1,duration:12,exit:lane==='west'?'西側出口':'東側出口'};
}

/** DOM identity persists while a finger is held; only replace on control-mode changes. */
export function controlKey(c:Campaign){return `${c.screen}:${modeFor(c.segment)}:${c.progress.started}`;}
