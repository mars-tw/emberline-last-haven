/** 結局由抵達人數和最後一桶油決定；每個人都有下落。 */
import {newCampaign,type Campaign} from './campaign';
import {board,castFor,partings,unnamed,aboard,PLACES,TRUST_LEAVE} from './roster';
import {PEOPLE,PERSON,nameOf} from './people';
import {summary} from './expedition';
export type EndingKind='relay'|'relight'|'harbor'|'keepers'|'headlamps';
export const LIGHT_CREW=12,HARBOR_CREW=9;
export const ENDINGS:Record<EndingKind,{title:string;art:string;text:string[]}>={
 relay:{title:'每一站都有人接',art:'u7/dawn.webp',text:['天還沒亮，老席正要倒車，電台忽然響了。「不用回來啦，這邊我們接。」','下一站也有人回話。熹把那張皺巴巴的班表攤開，第一次，從南岸到海邊都有人簽名。']},
 relight:{title:'燈又亮了',art:'r21/end-relight.webp',text:['油一路燒到天亮。海上有三艘船閃燈回我們。','早上牆上貼了一張班表：誰守燈、誰煮飯、誰開下一班車。每一格都有名字，已經有人在喬換班了。']},
 harbor:{title:'燈沒亮，人都在',art:'r21/end-harbor.webp',text:['第一個冬天，燈塔都是暗的。','不過港邊那爐火沒有熄過。遠遠看過來，比燈還亮，而且有湯可以喝。']},
 keepers:{title:'幾個人守一盞燈',art:'r21/end-keepers.webp',text:['人不多，班表空一大半，有人一天排兩班。燈還是每晚準時亮。','第十一天，海的另一頭有人閃了一下。就一下，可是大家都有看到。']},
 headlamps:{title:'只剩車燈',art:'r21/end-headlamps.webp',text:['燈塔沒亮，屋子也太空了。老席坐了一下，又把鑰匙插回去。','「路上還有人啦。」他說。車燈照著來的那條路，往南開。']}
};
export const endingKind=(light:boolean,arrived:number):EndingKind=>light?arrived>=LIGHT_CREW?'relight':'keepers':arrived>=HARBOR_CREW?'harbor':'headlamps';
/** 抵達人數含舊存檔沒留下名字的人。 */
export const arrivedCount=(c:Campaign)=>Object.values(c.roster).filter(e=>e.status==='arrived').length+(c.screen==='ending'?Math.max(0,c.people-3-Object.values(c.roster).filter(e=>e.status==='arrived').length):unnamed(c));
export function finale(c:Campaign){
 partings(c);for(const id of aboard(c)){c.roster[id].status='arrived';c.roster[id].at=8;}
 c.seats={lookout:null,flank:null,tail:null,stove:null,medic:null};c.screen='ending';
 const stations=summary(c);
 c.ending=stations.rescues>=3&&stations.chains>=2?'relay':endingKind(!!c.flags.light,arrivedCount(c));
 c.endings=[...c.endings,c.ending].slice(-20);for(const [id,e] of Object.entries(c.roster))if(e.status==='arrived')c.book[id]=(c.book[id]??0)+1;
}
const both=(c:Campaign,a:string,b:string)=>c.roster[a]?.status==='arrived'&&c.roster[b]?.status==='arrived';
/** 兩個人都到了，下落會寫在一起。 */
const PAIRS:readonly [string,string,string,string][]=[
 ['gang','lin','扳手還了。隔天林叔丟一支新的給他：「舊的那支我用不慣了啦。」','每個禮拜跟阿剛吃一次飯，每次都為同一支扳手吵。帳單輪流付。'],
 ['tian','su','接了蘇船長的船。其實就一艘小舢舨，他說：「有夠啦。」先繞港口一圈。','每天記潮水。旁邊那張椅子有人坐了，是田叔。'],
 ['qing','yining','跟以寧輪流顧電台。頻道裡很會聊，真的面對面，兩個人都當機。','跟阿慶輪流顧電台。她教他怎麼從一堆雜訊裡，聽出有人在。'],
 ['cen','lu','燈塔一樓變成她的診間。門口牌子是小路寫的，字超醜，她沒換。','送信回來都先繞去診間報到：「姊，今天沒受傷。」'],
 ['qiu','cen','白天在阿岑的診間幫忙，她說什麼他就做什麼。病歷補到第三本了。','診間多了一個很聽話的醫生。她叫他從包紮重新學起，他說好。'],
 ['mei','yijun','每天放學都去餵宜君的小狗。兩個名字牠都會來，叫饅頭的時候跑比較快。','小狗胖了一圈，有一半是小梅偷餵的。宜君知道，沒有戳破。']
];
export type Fate={id:string;name:string;group:'arrived'|'left'|'parted'|'missed';where:string;text:string};
export function fates(c:Campaign):Fate[]{
 const special=new Map<string,string>();for(const [a,b,x,y] of PAIRS)if(both(c,a,b)){if(!special.has(a))special.set(a,x);if(!special.has(b))special.set(b,y);}
 const order={arrived:0,left:1,parted:2,missed:3,aboard:0};
 return Object.entries(c.roster).map(([id,e]):Fate=>{const p=PERSON.get(id)!,place=PLACES[e.at];return e.status==='arrived'||e.status==='aboard'?{id,name:p.name,group:'arrived',where:'抵達燈塔',text:special.get(id)??p.fate}
  :e.status==='left'?{id,name:p.name,group:'left',where:`在${place}下車`,text:`${p.name}沒有回頭。後來別站的人說有看到${p.name}，過得還可以。`}
  :e.status==='parted'?{id,name:p.name,group:'parted',where:`在${place}走散`,text:'每次有新的燈號進來，大家第一句都先問：「有沒有這個名字？」'}
  :{id,name:p.name,group:'missed',where:`沒上車・${place}`,text:p.miss};}).sort((a,b)=>order[a.group]-order[b.group]||PEOPLE.findIndex(p=>p.id===a.id)-PEOPLE.findIndex(p=>p.id===b.id));
}
/** 結局下面多一段，看途中答應過什麼。 */
export function afterword(c:Campaign):string[]{
 const out:string[]=[];
 const route=summary(c);
 if(c.ending==='relay')out.push(c.flags.light?'海上三艘船正朝光靠過來。':'燈塔黑著，月台的小燈一站接一站亮起來。');
 if(route.bonds)out.push(`當初在車上結伴的 ${route.bonds} 對旅伴，名字還寫在同一行。`);
 if(c.roster.mei?.status==='arrived'&&c.flags.promise)out.push(c.ending==='headlamps'?'小梅坐副駕。她說打過勾勾了，說好要回去接人，就是今天。':'小梅每天都問一次，車什麼時候回去接人。油箱已經加滿了。');
 else if(c.flags.names)out.push('行車簿最後一頁，寫著沒上車的人的名字。每個字跡都不一樣，是大家輪流寫的。');
 if(c.flags.anName)out.push('還有一頁，就寫一個超大的「安」。');return out;
}
/** 願意再跑一趟的人：到了燈塔、還信任你的，最多列六位。 */
export const volunteers=(c:Campaign)=>Object.entries(c.roster).filter(([,e])=>e.status==='arrived'&&e.trust>TRUST_LEAVE).sort((a,b)=>b[1].trust-a[1].trust||PEOPLE.findIndex(p=>p.id===a[0])-PEOPLE.findIndex(p=>p.id===b[0])).slice(0,6).map(([id])=>id);
/** 帶著名冊再出發：保留封存、設定、廣告次數與到過的人，補給和車況重新開始。 */
export function again(c:Campaign,companion=''):Campaign|null{
 if(c.screen!=='ending'||companion&&!volunteers(c).includes(companion))return null;
 const next=newCampaign();next.round=c.round+1;next.book={...c.book};next.endings=[...c.endings];next.archives=c.archives;next.sound=c.sound;next.reduced=c.reduced;next.adSupply={...c.adSupply};next.hints=[...c.hints];
 next.cast=castFor(next.round,next.book,companion);
 if(companion){board(next,companion,`說好再跑一趟。第 ${next.round} 次出發。`);next.roster[companion].trust=1;next.seats[PERSON.get(companion)!.skill==='kid'?'stove':'tail']=companion;}
 next.log=[companion?`${nameOf(companion)}把行李丟上車：「走啦，這次路我熟。」`:'南岸電台：路邊還有人在等，出發囉。'];return next;
}
