/** 夜車上的對話。選擇會改信任、疲累、補給與旗標；同一輪每則只出現一次。 */
import {note,type Campaign} from './campaign';
import {aboard,isAboard,remember,trust} from './roster';
import {nameOf} from './people';
export type Option={text:string;result:string;cost?:number;apply?:(c:Campaign)=>void};
export type Talk={id:string;title:string;who:string[];chapters:number[];when?:(c:Campaign)=>boolean;scene:(c:Campaign)=>string[];options:Option[]};
const rest=(c:Campaign,ids:string[],by:number)=>{for(const id of ids){const e=c.roster[id];if(e?.status==='aboard')e.strain=Math.max(0,Math.min(3,e.strain+by));}};
const tire=(c:Campaign,i:number,by:number)=>{c.crew.fatigue[i]=Math.max(0,Math.min(3,c.crew.fatigue[i]+by));};
const others=(c:Campaign,except:string[],n:number)=>aboard(c).filter(id=>!except.includes(id)).slice(0,n);
export const FUEL_COST=12;
export const TALKS:readonly Talk[]=[
 {id:'wrench',title:'那把扳手',who:['gang','lin'],chapters:[1,2],scene:()=>['林叔盯著阿剛腰上那支扳手。「那支我的啦。」','「啊你又不教，我只好自己拿。」阿剛頭低低的。'],options:[
  {text:'叫他們一起修暖爐',cost:1,result:'兩個人為了螺絲往左還往右，吵了一個小時。暖爐修好了，漏風的門也順便補了。嘴巴沒停，手也沒停。車體 +5％。',apply:c=>{trust(c,'gang',1);trust(c,'lin',1);c.hull=Math.min(100,c.hull+5);}},
  {text:'叫阿剛還給林叔',result:'阿剛把扳手往桌上一放，超大聲。「好啦，還你啦。」',apply:c=>{trust(c,'lin',1);trust(c,'gang',-1);}},
  {text:'讓阿剛留著用',result:'林叔點點頭，沒講話，自己走去車廂另一頭坐。',apply:c=>{trust(c,'gang',1);trust(c,'lin',-1);}}]},
 {id:'siblings',title:'三封信',who:['cen','lu'],chapters:[0,1,2],scene:()=>['小路想在下一站下車，把包包裡的信送完。','「信是有比你重要喔？」阿岑問。','「姊，人家搞不好還在等啊。」'],options:[
  {text:'繞一點路，先送一封',cost:2,result:'信箱還在，房子不見了。小路還是把信投進去。回車上的時候，他腳步輕很多。',apply:c=>{trust(c,'lu',1);trust(c,'cen',1);}},
  {text:'勸他留下來',result:'小路抱著信差包面對牆壁，躺到天亮。大家都知道他沒睡，沒人講。',apply:c=>{trust(c,'cen',1);trust(c,'lu',-1);}},
  {text:'讓他自己決定',result:'他沒下車。他把三個地址念一遍，拜託大家幫忙記。阿岑整晚沒跟你講話。',apply:c=>{trust(c,'lu',1);trust(c,'cen',-1);}}]},
 {id:'harbor',title:'只教過一個人的結',who:['tian','su'],chapters:[2],scene:()=>['蘇船長看田叔打結。「這個結，我只教過一個人。」','「船長妳記錯了啦。」田叔把繩子拉緊，「那個人在港邊等到天亮。」'],options:[
  {text:'讓他們兩個慢慢講',result:'講到半夜。她說：「那天我不該先開船。」田叔沒回話，把自己那杯熱水推到她面前。',apply:c=>{trust(c,'tian',1);trust(c,'su',1);rest(c,['tian','su'],1);}},
  {text:'先講明天的路線',result:'蘇船長把海圖攤開。兩個人坐同一張桌子，中間空一個位子。',apply:c=>{trust(c,'tian',-1);trust(c,'su',-1);rest(c,aboard(c),-1);}}]},
 {id:'sorry',title:'欠一句話',who:['qiu','cen'],chapters:[2],scene:()=>['邱醫師把聽診器拿給阿岑。「撤離那天，我先走了。」','阿岑接過來，沒有戴。'],options:[
  {text:'讓阿岑把話講完',result:'她講了很久，他一句都沒有辯。快天亮的時候，他說：「對不起。」然後兩個人一起去幫大家量體溫。',apply:c=>{trust(c,'cen',1);trust(c,'qiu',1);rest(c,['cen','qiu'],1);}},
  {text:'先看傷患，私事晚點再講',result:'他們把全車的傷口都換好藥。動作超快，話超少。',apply:c=>{trust(c,'cen',-1);rest(c,aboard(c),-1);}}]},
 {id:'puppy',title:'兩個名字',who:['yijun','mei'],chapters:[1,2],scene:()=>['小狗從宜君外套裡鑽出來，一屁股坐在小梅腳上。','「牠可以叫饅頭嗎？拜託拜託拜託。」','「牠有名字了啦。」宜君想一下，「不過也沒人規定不能有兩個。」'],options:[
  {text:'分牠一份吃的',cost:1,result:'小狗吃飽，輪流睡在每個人腳上，好像在巡房。這一晚大家都睡得比較久。',apply:c=>{trust(c,'yijun',1);trust(c,'mei',1);rest(c,aboard(c),-1);}},
  {text:'補給先留給人吃',result:'小狗肚子叫得有夠大聲。小梅假裝沒聽到，把自己的餅乾偷偷藏了一半。',apply:c=>{trust(c,'yijun',-1);trust(c,'mei',-1);}}]},
 {id:'frequency',title:'頻道那一頭',who:['qing'],chapters:[0,1],when:c=>!c.roster.yining&&c.cast.flat().includes('yining'),scene:()=>['阿慶分你一邊耳機。雜音裡有個女生在講話。','「這裡是最後補給站，有人在嗎？」','「她每天晚上都會喊欸。」阿慶說，「可是要回她的話，會吃掉一份電池。」'],options:[
  {text:'回她',cost:1,result:'「收到。」那頭安靜了好幾秒。「……真的有人喔。」阿慶把整張臉埋進帽T裡。',apply:c=>{trust(c,'qing',1);c.flags.answered=true;}},
  {text:'電池先留著',result:'「喔，那先已讀。」阿慶把耳機戴回去，音量轉到最小。他沒有關掉。',apply:c=>trust(c,'qing',-1)}]},
 {id:'mei',title:'會有別的車嗎',who:['mei'],chapters:[0,1,2],scene:()=>['小梅用雨帽蓋著臉，其實沒睡。','「路邊那些人，會有別的車去載他們嗎？」'],options:[
  {text:'會，我們會再開回來',result:'她想了一下，伸出小指頭。「打勾勾。」你也伸了。',apply:c=>{trust(c,'mei',1);c.flags.promise=true;}},
  {text:'我不知道',result:'她點點頭。過很久才說：「那你們要記得他們的名字喔。」',apply:c=>{c.flags.names=true;}},
  {text:'先睡啦，明天再說',result:'她把雨帽拉更低，翻過去面對牆壁。',apply:c=>{trust(c,'mei',-1);rest(c,['mei'],-1);}}]},
 {id:'salt',title:'鹽罐',who:['xia'],chapters:[0,1,2],scene:()=>['「補給少一份，我數三遍了喔。」熹說。','夏婆婆把舊鹽罐推到桌子中間。「我拿的啦。沒鹽是要怎麼喝？那個叫燒開水。」'],options:[
  {text:'煮給大家一起喝',cost:1,result:'湯有夠鹹。車廂安靜了一下，然後有人舉手要第二碗。全車少累 1 格。',apply:c=>{trust(c,'xia',1);rest(c,aboard(c),-1);}},
  {text:'放回去，下次先講一聲',result:'她把罐子放回櫃子，整晚沒再講話。補給 +1。',apply:c=>{trust(c,'xia',-1);c.supplies++;}}]},
 {id:'rollcall',title:'點名',who:['li'],chapters:[1,2],scene:()=>['黎老師翻開點名簿，從沒上車的名字開始念。','念到一半，有人把臉轉過去看窗外。'],options:[
  {text:'讓他念完',result:'每念一個，就有人小聲講一件那個人的事。大家都很晚睡，沒有人先走。',apply:c=>{for(const id of aboard(c))trust(c,id,1);rest(c,aboard(c),1);c.flags.names=true;}},
  {text:'今天先念車上的',result:'他翻到另一頁。每個人都喊「有」，連最小聲的都聽得到。',apply:c=>{trust(c,'li',-1);rest(c,aboard(c),-1);}}]},
 {id:'rifle',title:'枕頭邊的槍',who:['xiaoqing'],chapters:[1,2],when:c=>aboard(c).length>=3,scene:c=>['曉青連睡覺都把槍放旁邊。',`${nameOf(others(c,['xiaoqing'],1)[0])}小聲說：「看到那把槍，我們哪睡得著啊。」`],options:[
  {text:'請老席保管一晚',result:'她把槍交出去，手放得很慢。後來她睡著了，還打呼，上車到現在第一次。沒有人叫醒她。',apply:c=>{trust(c,'xiaoqing',-1);rest(c,['xiaoqing'],-3);for(const id of others(c,['xiaoqing'],3))trust(c,id,1);}},
  {text:'讓她自己收著',result:'「我轉過去就是了。」她把槍口朝牆。有幾個人還是抱著棉被，換到比較遠的床。',apply:c=>{trust(c,'xiaoqing',1);for(const id of others(c,['xiaoqing'],2))trust(c,id,-1);}}]},
 {id:'checkpoint',title:'檢查哨',who:['kuan'],chapters:[2],when:c=>aboard(c).length>=2,scene:c=>[`${nameOf(others(c,['kuan'],1)[0])}盯著阿寬看很久。「那年攔我們的，是不是你？」`,'「是我。」阿寬說，「那台車我記得。」'],options:[
  {text:'今晚讓他守門',result:'他整晚沒坐下。有人起來上廁所，他都先開門幫忙看過外面。',apply:c=>{trust(c,'kuan',2);trust(c,others(c,['kuan'],1)[0],-1);}},
  {text:'請他坐到最後面',result:'他自己拿行李走過去，沒問為什麼。',apply:c=>{trust(c,'kuan',-2);trust(c,others(c,['kuan'],1)[0],1);}}]},
 {id:'handover',title:'電台換人',who:['qing','yining'],chapters:[2],scene:()=>['阿慶的耳機掉在地上，以寧先撿起來。','「你就是每晚十一點那個喔？」她說。','「妳……妳比頻道裡小聲欸。」阿慶講完，臉紅到耳朵。'],options:[
  {text:'電台交給他們兩個',result:'兩個人面對面坐，誰都不敢先按發話鍵。最後是海上的船先回訊，幫他們破冰。',apply:c=>{trust(c,'qing',1);trust(c,'yining',1);c.flags.radio=true;}},
  {text:'叫他們早點睡',result:'他們各躺走道一邊，隔著走道一直講，講到睡著。這樣也算早睡啦。',apply:c=>rest(c,['qing','yining'],-1)}]},
 {id:'name',title:'寫在玻璃上的字',who:[],chapters:[0],scene:()=>['安對著冷窗呵氣，寫一個字，又擦掉。','「寫什麼啦？」熹湊過來看。','「我的名字。不寫，會忘記。」'],options:[
  {text:'行車簿給她寫',result:'她把字寫得超大，占掉一整頁。那一頁，後來沒有人捨得撕。',apply:c=>{tire(c,2,-1);c.flags.anName=true;}},
  {text:'陪她把窗戶擦乾淨',result:'擦乾淨就看得到外面的雪了。熹說要陪她看，結果自己先睡著。',apply:c=>tire(c,1,-1)}]},
 {id:'driver',title:'彎不直的手指',who:[],chapters:[1],scene:()=>['老席把手從方向盤拿下來，手指頭彎著，伸不直。','「再兩個小時就好啦。」他說。兩個小時前，他也是這樣講。'],options:[
  {text:'停車，大家都休息一下',cost:1,result:'引擎一停，整車的人都醒了。看看沒事，又一個一個睡回去。',apply:c=>{for(const i of [0,1,2])tire(c,i,-1);}},
  {text:'換熹開',result:'熹光椅子就調了三次。老席坐旁邊，右腳一直在踩一個不存在的煞車。',apply:c=>{tire(c,0,-1);tire(c,1,1);}},
  {text:'讓他開完',result:'他多開了一段，在路邊撿到一箱沒泡到水的補給。「看吧，我就說。」補給 +1。',apply:c=>{tire(c,0,1);c.supplies++;}}]},
 {id:'fuel',title:'最後一桶油',who:[],chapters:[2],scene:()=>['燈塔的油只夠再亮一晚。車上剛好剩一桶。','「給燈，海上的人就看得到我們。」老席說，「給人，今晚大家不用抱在一起發抖。」',`點燈得花 ${FUEL_COST} 補給。今晚還要擋五波，沒補給只能硬扛。`],options:[
  {text:'油給燈塔',cost:FUEL_COST,result:'油倒下去，整片海亮了起來。車上的人把外套湊一湊，肩膀靠著肩膀。很冷，沒有人說後悔。',apply:c=>{c.flags.light=true;rest(c,aboard(c),1);}},
  {text:'油留給大家取暖',result:'爐子燒得很旺，連走道都是暖的。窗外的燈塔黑黑的，只看得到輪廓。安小聲說：「對不起喔，燈塔。」',apply:c=>{c.flags.warm=true;rest(c,aboard(c),-2);for(const id of aboard(c))trust(c,id,1);}}]}
];
export const TALK=new Map(TALKS.map(t=>[t.id,t]));
export const FLAGS=['answered','promise','names','anName','radio','light','warm'] as const;
/** 上車時排好這一晚的對話：最多兩則，第三章最後一定是那桶油。 */
export function queueTalks(c:Campaign){
 const ch=Math.floor(c.segment/3),fits=(t:Talk)=>t.id!=='fuel'&&!c.talks[t.id]&&t.chapters.includes(ch)&&t.who.every(id=>isAboard(c,id))&&(!t.when||t.when(c));
 const list=TALKS.filter(fits).map(t=>t.id);c.talkQueue=ch===2&&!c.talks.fuel&&!c.flags.light&&!c.flags.warm?[...list.slice(0,2),'fuel']:list.slice(0,2);
}
export const currentTalk=(c:Campaign)=>c.screen==='play'&&c.segment%3===2&&!c.progress.started?TALK.get(c.talkQueue[0]??'')??null:null;
export const affordable=(c:Campaign,o:Option)=>c.supplies>=(o.cost??0);
/** option 為 -1 代表不插手。那桶油不插手就是留給人。 */
export function answer(c:Campaign,option:number):string|null{
 const t=currentTalk(c);if(!t)return null;
 // 舊存檔可能已經重排過最後一桶油。保留第一次的結果，不再扣款或加信任。
 if(t.id==='fuel'&&(c.talks.fuel||c.flags.light||c.flags.warm)){c.talkQueue.shift();return '最後一桶油已經分好了。';}
 const index=option<0&&t.id==='fuel'?t.options.length-1:option,o=t.options[index];
 if(index>=0&&(!o||!affordable(c,o)))return null;
 c.talkQueue.shift();c.talks[t.id]=index<0?'skip':String(index);
 if(!o){note(c,`${t.title}：你先不插手。`);return '你沒有插手。過了一下，車廂自己安靜下來了。';}
 c.supplies-=o.cost??0;o.apply?.(c);for(const id of t.who)remember(c,id,`夜車上，${t.title}：${o.text}。`);
 note(c,`${t.title}：${o.text}。`);return o.result;
}
export function validTalks(c:any){
 return c.talks&&typeof c.talks==='object'&&!Array.isArray(c.talks)&&Object.entries(c.talks).every(([id,v])=>TALK.has(id)&&(v==='skip'||/^[0-2]$/.test(String(v))&&typeof v==='string'))
  &&Array.isArray(c.talkQueue)&&c.talkQueue.length<=3&&c.talkQueue.every((id:unknown)=>TALK.has(id as string))
  &&c.flags&&typeof c.flags==='object'&&!Array.isArray(c.flags)&&Object.entries(c.flags).every(([k,v])=>(FLAGS as readonly string[]).includes(k)&&v===true);
}
