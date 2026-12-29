import type {Campaign} from './campaign';
import {nameOf} from './people';
import {isAboard} from './roster';
import {isSick} from './expedition';

// 每次從名冊找人。繞道救回、拋繩、走散與離隊都能反映在下一段，沒有額外的發獎或計時器。
const replies:Record<string,readonly [string,string]>={
 mei:['小梅「餅乾怎麼都碎了？」','熹「問剛才甩尾的那位。」'],
 gang:['阿剛「誰拿膠帶黏排氣管？」','老席「黏了才開得到你那啊。」'],
 tian:['田叔「這繩結誰打的？」','熹「別拆，那是我的鞋帶。」'],
 xia:['夏婆婆「我的鍋還在嗎？」','安「在。老席拿去當安全帽了。」'],
 xiaoqing:['曉青「右邊有動靜。」','熹「那個是雨刷，卡三天了。」'],
 tubo:['阿土伯「哪箱最重？」','安「老席那箱。全是螺絲。」'],
 yijun:['宜君「先別動，讓我聽一下。」','熹「引擎也歸妳看喔？」'],
 li:['黎老師「今天教煞車距離。」','老席「老師，先抓好！」'],
 haisheng:['海生「這台能渡海嗎？」','熹「能沉。你要試嗎？」'],
 su:['蘇船長「左舷進水啦！」','老席「那扇窗要往上搖啦！」'],
 qiu:['邱醫師「誰心跳這麼快？」','安「你摸到自己的手了。」'],
 kuan:['阿寬「風大，車窗關緊。」','熹「你手上那片就是車窗。」']
};
const crew=[
 ['安「火車會等我們嗎？」','老席「會。車掌還欠我一頓飯。」'],
 ['老席「路還在嗎？」','熹「你先別開，我擦一下玻璃。」'],
 ['熹「海水又灌進來了。」','老席「好啦，省得洗車。」']
] as const;
const chapter=(c:Campaign)=>Math.floor(c.segment/3);
const available=(c:Campaign,id:string)=>isAboard(c,id)&&!isSick(c,id);
export function radioChat(c:Campaign){
 const p=c.progress,ch=chapter(c);
 if(c.screen!=='play'||c.segment%3!==0)return '';
 // 乘客說完第一句、方向提示退場後才接話。危險警告永遠優先。
 const recent=p.picked,age=recent?p.time-recent.at:Infinity;
 if(recent&&age>=2.2&&age<8.2&&available(c,recent.id)){
  const lines=replies[recent.id]??crew[ch];
  return lines[age<5.2?0:1];
 }
 if(p.time>=18&&p.time<24)return crew[ch][p.time<21?0:1];
 return '';
}
export function missedSeat(c:Campaign,ch=chapter(c)){
 const ids=c.cast[ch]?.slice(0,5)??[];
 // 前四位在路邊，第五位從電台求救。物資箱的二選一不算漏接。
 return [...ids.slice(1,3),ids[0],ids[3],ids[4]].find(id=>c.roster[id]?.status==='missed'||c.roster[id]?.status==='parted');
}
function rescuedAt(c:Campaign,id:string){
 const entry=c.roster[id];
 if(!entry||!['aboard','arrived'].includes(entry.status))return;
 const trip=c.detours?.[entry.at];
 return trip?.state==='done'&&trip.person===id?entry.at:undefined;
}
export function rollCall(c:Campaign,ch=chapter(c)){
 const ids=c.cast[ch]?.slice(0,4)??[];
 const lost=missedSeat(c,ch);
 const back=Object.keys(c.roster).find(id=>{
  const at=rescuedAt(c,id);
  return at!==undefined&&Math.floor(at/3)===ch&&isAboard(c,id);
 });
 if(back){
  const reply=lost?`熹「還有${nameOf(lost)}沒上車，幫忙留個位子。」`:'熹「這位子一路空著，就等你了。」';
  return `安「${nameOf(back)}，這邊！」\n${reply}`;
 }
 if(lost){
  const who=nameOf(lost);
  if(c.roster[lost].status==='parted')return `熹「跟${who}走散了。」\n老席「我留了路標。下站再問。」`;
  if(lost==='tian'&&available(c,'gang'))return '阿剛「這條繩子，田叔拋給我的。」\n熹「先收好。等接到他，你自己還。」';
  if(lost==='gang'&&available(c,'tian'))return '田叔「阿剛還在修那台車。」\n老席「我把扳手留在路口了。」';
  if(lost==='mei')return '安「那頂紅帽子呢？」\n熹「小梅沒上來。我請南岸的人去找了。」';
  if(lost==='xia')return '安「怎麼少了一口鍋？」\n老席「夏婆婆還在那頭。留個位子給她。」';
  return [`安「${who}沒上車。」\n老席「我跟後車說了，過彎慢一點。」`,
   `熹「${who}還在冰河那頭。」\n老席「我去敲電台，叫人往上游找。」`,
   `老席「點名沒聽到${who}。」\n安「我把名字寫給守燈的人了。」`][ch];
 }
 if(ids.includes('tian')&&available(c,'tian')&&available(c,'gang'))return '田叔「繩結我綁，螺絲你鎖。」\n阿剛「終於有人知道膠帶不能修車了。」';
 return ['熹「貨車上火車，誰還有話說？」\n安「貨車也要買票嗎？」','安「窗戶怎麼都是白的？」\n老席「別舔，會黏住。」','老席「燈塔在左邊，記得看。」\n安「好。這次換我叫你起床。」'][ch];
}
export function seatHistory(c:Campaign){
 return c.cast.slice(0,chapter(c)+1).map(ids=>{
  const seats=ids.slice(0,5);
  const away=seats.filter(id=>['parted','missed'].includes(c.roster[id]?.status)).map(nameOf);
  const back=seats.filter(id=>rescuedAt(c,id)!==undefined).map(nameOf);
  return [away.length?'還沒接到'+away.join('、'):'',back.length?'繞道接回'+back.join('、'):''].filter(Boolean).join('。');
 }).filter(Boolean).join('。');
}
