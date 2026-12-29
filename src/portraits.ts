/** 夜車上的半身像。每人一張橫排圖集，依序是開口、微笑與低頭。 */
import {nameOf} from './people';
import type {Talk} from './talks';

const crew:Record<string,string>={an:'安',xi:'熹',laoxi:'老席'};
const speakers:Record<string,string[]>={
 name:['an','xi'],driver:['laoxi','xi'],fuel:['laoxi','an'],salt:['xia','xi']
};
type Mood='asking'|'smile'|'quiet';
const description:Record<Mood,string>={asking:'開口說話',smile:'微笑',quiet:'低下頭'};
const opening:Record<string,Mood[]>={
 wrench:['quiet','asking'],sorry:['asking','quiet'],puppy:['smile','asking'],
 handover:['asking','smile'],name:['quiet','asking'],fuel:['asking','quiet']
};

// 每列一個選項，順序與當事人相同。表情跟著情節走，不拿信任增減當喜怒。
// 例如點完沒上車的人的名字，黎老師更信任你，臉上卻沒有笑容。
const reaction:Record<string,Mood[][]>={
 wrench:[['smile','smile'],['quiet','smile'],['smile','quiet']],
 siblings:[['smile','smile'],['smile','quiet'],['quiet','smile']],
 harbor:[['quiet','smile'],['quiet','quiet']],
 sorry:[['quiet','smile'],['quiet','quiet']],
 puppy:[['smile','smile'],['quiet','quiet']],
 frequency:[['smile'],['quiet']],
 mei:[['smile'],['quiet'],['quiet']],
 salt:[['smile','smile'],['quiet','quiet']],
 rollcall:[['quiet'],['smile']],
 rifle:[['smile'],['quiet']],
 checkpoint:[['smile'],['quiet']],
 handover:[['smile','smile'],['smile','quiet']],
 name:[['smile','smile'],['smile','quiet']],
 driver:[['quiet','smile'],['asking','smile'],['smile','quiet']],
 fuel:[['smile','smile'],['smile','quiet']]
};

export function portraits(t:Talk,segment:number,choice?:string){
 const people=speakers[t.id]??t.who;
 // 把油留給車上時，窗外不能再出現亮著的燈塔。
 const chapter=choice==='1'&&t.id==='fuel'?0:Math.floor(segment/3);
 const row=choice===undefined?opening[t.id]:reaction[t.id]?.[Number(choice)];
 const figures=people.map((id,i)=>{
  const mood=row?.[i]??(choice===undefined?'asking':'quiet');
  const name=crew[id]??nameOf(id);
  return `<figure><img src="/art/r25/talk/${id}.webp" data-mood="${mood}" alt="${description[mood]}"><figcaption>${name}</figcaption></figure>`;
 });
 return `<div class="talk-portraits" data-chapter="${chapter}">${figures.join('')}</div>`;
}
