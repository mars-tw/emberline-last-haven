import {modeFor,note,type Campaign} from './campaign';
import {board,sayOf} from './roster';
import {PERSON} from './people';
export const RADIO_SIGNALS=[
 {code:'短・長・短',west:'長・短・短',east:'短・長・短',answer:'east'},
 {code:'長・短・長',west:'長・短・長',east:'短・長・長',answer:'west'},
 {code:'短・短・長',west:'短・長・短',east:'短・短・長',answer:'east'}
] as const;
/** 這一站在電台裡求援的人。再出發時可能換人，也可能只剩補給。 */
export const radioPerson=(c:Campaign)=>PERSON.get(c.cast[Math.floor(c.segment/3)]?.[4]??'')??null;
export const radioName=(c:Campaign)=>radioPerson(c)?.name??'月台';
const radioLine=(c:Campaign)=>{const p=radioPerson(c);return p?`${p.name}：「${sayOf(c,p.id)}」`:'月台上沒有人，只留下兩份補給。';};
export type RadioGroup='call'|'west'|'east';
export const RADIO_SHORT_MS=240,RADIO_LONG_MS=720,RADIO_GAP_MS=180;
/** The UI uses this same timeline for visible lamps and audible carrier tones. */
export function radioTimeline(code:string){let at=0;return code.split('・').map((beat,i)=>{const duration=beat==='長'?RADIO_LONG_MS:RADIO_SHORT_MS;const frame={beat,index:i,start:at,duration};at+=duration+RADIO_GAP_MS;return frame;});}
export type RadioLog={heard:string[];choice:'west'|'east'|null;done:boolean;attempts:number};
export const radioLog=(c:Campaign):RadioLog=>c.radio[String(Math.floor(c.segment/3))]??{heard:[],choice:null,done:false,attempts:0};
export function radioAction(c:Campaign,action:'west'|'east'|'call'|'send-west'|'send-east'){
 if(c.screen!=='play'||modeFor(c.segment)!=='defense'||c.progress.started)return false;
 const key=String(Math.floor(c.segment/3)),r=c.radio[key]??={heard:[],choice:null,done:false,attempts:0};if(r.done)return false;
 if(!action.startsWith('send-')){if(!r.heard.includes(action))r.heard.push(action);return true;}
 if(r.heard.length<3)return false;
 const chosen=action==='send-west'?'west':'east',signal=RADIO_SIGNALS[Number(key)];r.choice=chosen;r.attempts++;
 if(chosen!==signal.answer){note(c,'燈號對不上，車先不派。再聽一次，不花補給。');return true;}
 r.done=true;const before=c.people;const id=c.cast[Number(key)]?.[4]??'';if(id&&!c.roster[id])board(c,id,`燈號對上了，在${chosen==='west'?'西側':'東側'}接上車。`);c.supplies+=2;note(c,`${radioLine(c)} ${chosen==='west'?'西側':'東側'}接到了：${c.people>before?'同行 +1、':''}補給 +2。`);return true;
}
export function radioView(c:Campaign){
 const r=radioLog(c),s=RADIO_SIGNALS[Math.floor(c.segment/3)],ready=r.heard.length===3,code=s.code.split('・');
 const mismatch=r.choice?s[r.choice].split('・').flatMap((beat,i)=>beat!==code[i]?[i+1]:[]):[];
 const missing=(['call','west','east'] as const).filter(k=>!r.heard.includes(k)).map(k=>({call:'求救',west:'西側',east:'東側'}[k]));
 return `<img class="radio-art" src="/art/content-r10/radio.webp" alt="手搖電台、雙向月台與海霧鐵道"><p>先聽求救的節奏，再聽兩邊的。哪邊跟求救一樣，人就在哪邊。聽幾次都不用錢。</p><div class="radio-stations">${(['call','west','east'] as const).map((k,i)=>{const heard=r.heard.includes(k),beats=s[k==='call'?'code':k].split('・');return `<section data-radio-group="${k}"><button id="radio-${k}" aria-pressed="${heard}">${heard?'再聽':'聽'}${['求救','西側','東側'][i]}</button><p>${k==='call'?radioName(c)+'打的燈號':k==='west'?'西側燈號':'東側燈號'}</p><div class="rhythm" aria-label="${heard?beats.join('・'):'還沒聽'}">${beats.map((beat,n)=>`<span data-beat="${n+1}" data-mismatch="${Boolean(r.choice)&&ready&&k===r.choice&&beat!==code[n]}"><b>${heard?beat:'？'}</b><small>第 ${n+1} 拍</small></span>`).join('')}</div></section>`;}).join('')}</div><p id="radio-playback" role="status">${missing.length?'還沒聽：'+missing.join('、'):'三個都聽過了。哪邊跟求救一樣，就派車去哪邊。'}</p><p id="radio-feedback" role="status">${r.done?`${radioPerson(c)?`<img class="face radio-face" src="/art/r21/face-${radioPerson(c)!.id}.webp" width="52" height="52" alt="${radioName(c)}">`:''}${radioLine(c)} ${radioPerson(c)?'接回 1 人、':''}補給 +2。現在同行 ${c.people} 人、補給 ${c.supplies}。這一站沒有別人在喊了。`:r.choice?`不是這邊。第 ${mismatch.join('、')} 拍跟求救的不一樣。車沒派出去，補給也沒花，再聽一次。`:'還沒派車。猜錯沒關係，不花補給，可以再來。'}</p><div class="radio-send">${(['west','east'] as const).map(k=>`<button id="radio-send-${k}" ${r.done||!ready?'disabled':''}>${ready?`派車去${k==='west'?'西':'東'}側`:`先聽完・${k==='west'?'西':'東'}側`}</button>`).join('')}</div>`;
}
