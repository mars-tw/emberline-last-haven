/** 聲音播放。音檔清單在 sound-map.json，由 scripts/audio-build.py 從實錄和配樂原檔做出來。
 * 手機的規矩：第一次觸控才出聲；跟著 iPhone 靜音鍵走，也不打斷玩家自己放的音樂；來電、切到背景就停，回來再接著放。 */
import MAP from './sound-map.json';
import type {Cue,Loop,Track} from './cues';
type Entry={files:string[];gain:number;loop?:boolean;music?:boolean;start?:number;end?:number;/** 剪出來的這一段，從原曲第幾秒開始。 */from?:number;cool?:number;rate?:[number,number]};
const SOUNDS=MAP as Record<string,Entry>;
/** 解開的聲音最多佔幾 MB。 */
const MEMORY=96;
type Voice={name:string;source:AudioBufferSourceNode;gain:GainNode;pan:StereoPannerNode;filter:BiquadFilterNode;used:boolean};
export class Sound{
 private ctx:AudioContext|null=null;private master!:GainNode;private music!:GainNode;private fx!:GainNode;private buffers=new Map<string,AudioBuffer>();private loading=new Set<string>();private missing=new Set<string>();
 private voices=new Map<string,Voice>();private song:{name:string;source:AudioBufferSourceNode;gain:GainNode}|null=null;private wanted:Track|null=null;private turn=new Map<string,number>();private quietUntil=new Map<string,number>();private recent:{name:string;pan:number;at:number}[]=[];private hidden=false;
 constructor(private on:()=>boolean){
  const wake=()=>this.unlock();for(const e of ['pointerup','touchend','keydown'])addEventListener(e,wake,{passive:true});
  document.addEventListener('visibilitychange',()=>{this.hidden=document.hidden;if(!this.ctx)return;if(this.hidden)void this.ctx.suspend();else this.resume();});addEventListener('pagehide',()=>{void this.ctx?.suspend();});
 }
 private resume(){if(this.ctx&&this.ctx.state!=='running'&&!this.hidden&&this.on())void this.ctx.resume().catch(()=>{});}
 private unlock(){
  if(!this.on())return;if(this.ctx){this.resume();return;}
  try{
   // ambient：靜音鍵一撥就沒聲音，也不會關掉玩家正在聽的音樂。
   const session=(navigator as any).audioSession;if(session)session.type='ambient';
   const ctx=this.ctx=new AudioContext({latencyHint:'interactive'}),limit=ctx.createDynamicsCompressor();limit.threshold.value=-7;limit.knee.value=6;limit.ratio.value=8;limit.attack.value=.004;limit.release.value=.16;this.master=ctx.createGain();this.music=ctx.createGain();this.fx=ctx.createGain();this.music.gain.value=0;this.music.connect(this.master);this.fx.connect(this.master);this.master.connect(limit).connect(ctx.destination);this.master.gain.value=.9;
   // 來電或被別的 App 搶走時系統會停掉；下一次碰螢幕或回到前景就接回來。
   ctx.onstatechange=()=>{if(ctx.state==='running'&&this.wanted)this.track(this.wanted);};this.resume();
  }catch(e){console.warn('這台裝置開不了聲音',e);this.ctx=null;}
 }
 private load(file:string){
  if(!this.ctx||this.buffers.has(file)||this.loading.has(file)||this.missing.has(file))return;this.loading.add(file);
  fetch('/audio/'+file).then(r=>{if(!r.ok)throw new Error(String(r.status));return r.arrayBuffer();}).then(b=>this.ctx!.decodeAudioData(b)).then(b=>{this.buffers.set(file,b);this.trim(file);}).catch(()=>{this.missing.add(file);setTimeout(()=>this.missing.delete(file),20000);}).finally(()=>this.loading.delete(file));
 }
 /** 解開的聲音很佔記憶體（一首配樂三、四十 MB）。超過上限就丟掉最久沒用、現在也沒在放的，要用時再載。 */
 private trim(fresh:string){
  const busy=new Set([fresh,...(this.wanted?SOUNDS[this.wanted]?.files??[]:[]),...(this.song?SOUNDS[this.song.name]?.files??[]:[]),...[...this.voices.values()].flatMap(v=>SOUNDS[v.name]?.files??[])]);
  for(const file of [...this.buffers.keys()]){if(this.held()<=MEMORY)break;if(!busy.has(file))this.buffers.delete(file);}
 }
 private held(){let n=0;for(const b of this.buffers.values())n+=b.length*b.numberOfChannels*4;return n/1048576;}
 /** 先把等一下會用到的載進來。 */
 warm(names:string[]){for(const n of names)for(const f of SOUNDS[n]?.files??[])this.load(f);}
 private buffer(name:string){const e=SOUNDS[name];if(!e||!e.files.length)return null;const i=((this.turn.get(name)??-1)+1)%e.files.length,file=e.files[i];const b=this.buffers.get(file);if(!b){this.load(file);return null;}this.turn.set(name,i);this.buffers.delete(file);this.buffers.set(file,b);return b;}
 private chain(gain:number,pan:number,far:number){const ctx=this.ctx!,g=ctx.createGain(),p=ctx.createStereoPanner(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=this.cut(far);f.Q.value=.3;g.gain.value=gain;p.pan.value=pan;f.connect(g).connect(p).connect(this.fx);return {g,p,f};}
 /** 越遠越悶：旁邊是全頻，最遠只剩低頻。 */
 private cut(far:number){return 16000*Math.pow(.045,Math.max(0,Math.min(1,far)));}
 play(q:Cue){
  const e=SOUNDS[q.name],ctx=this.ctx;if(!e||!ctx||ctx.state!=='running'||!this.on())return;if(ctx.currentTime<(this.quietUntil.get(q.name)??0)&&!q.pan)return;const b=this.buffer(q.name);if(!b)return;this.quietUntil.set(q.name,ctx.currentTime+(e.cool??.04));
  const far=q.far??0,s=ctx.createBufferSource(),{g,p,f}=this.chain((q.gain??1)*e.gain*(1-far*.45),q.pan??0,far),[lo,hi]=e.rate??[.96,1.05];s.buffer=b;s.playbackRate.value=(q.rate??1)*(lo+(hi-lo)*Math.random());s.connect(f);s.start();s.onended=()=>{for(const n of [s,f,g,p])n.disconnect();};this.recent.push({name:q.name,pan:q.pan??0,at:ctx.currentTime});if(this.recent.length>40)this.recent.shift();
 }
 /** 持續的聲音：同名同一側算同一個，音量和方位慢慢滑過去，不會喀一聲。 */
 loops(list:Loop[]){
  const ctx=this.ctx;if(!ctx||ctx.state!=='running')return;for(const v of this.voices.values())v.used=false;const now=ctx.currentTime;
  if(this.on())for(const q of list){
   const e=SOUNDS[q.name];if(!e||q.gain<=.005)continue;const pan=q.pan??0,key=q.name+Math.round(pan*1.4),far=q.far??0,level=q.gain*e.gain*(1-far*.35);let v=this.voices.get(key);
   if(!v){const b=this.buffer(q.name);if(!b)continue;const source=ctx.createBufferSource(),{g,p,f}=this.chain(0,pan,far);source.buffer=b;source.loop=true;source.connect(f);source.start(0,Math.random()*b.duration*.8);v={name:q.name,source,gain:g,pan:p,filter:f,used:true};this.voices.set(key,v);}
   v.used=true;v.gain.gain.setTargetAtTime(level,now,.18);v.pan.pan.setTargetAtTime(pan,now,.2);v.filter.frequency.setTargetAtTime(this.cut(far),now,.2);v.source.playbackRate.setTargetAtTime(q.rate??1,now,.15);
  }
  for(const [key,v] of this.voices)if(!v.used){v.gain.gain.setTargetAtTime(0,now,.25);v.source.stop(now+1.4);v.source.onended=()=>{for(const n of [v.source,v.filter,v.gain,v.pan])n.disconnect();};this.voices.delete(key);}
 }
 /** 配樂：換段落就淡進淡出。檔案已經剪在小節頭，直接無縫循環。 */
 track(name:Track|null){
  this.wanted=name;const ctx=this.ctx;if(!ctx||ctx.state!=='running')return;const on=this.on()?name:null;if(this.song?.name===on)return;const now=ctx.currentTime;
  if(on){const e=SOUNDS[on],file=e?.files[0];if(!e||!file)return this.fade(now);const b=this.buffers.get(file);if(!b){this.load(file);return;}this.fade(now);const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;source.loop=e.loop!==false;if(e.end){source.loopStart=e.start??0;source.loopEnd=e.end;}gain.gain.value=0;gain.gain.linearRampToValueAtTime(e.gain,now+1.6);source.connect(gain).connect(this.music);source.start();this.song={name:on,source,gain};}else this.fade(now);
 }
 /** 換到原曲的第幾秒。守點用：讓「整個停住再壓過來」那一下，剛好落在最後一批進門的時候。 */
 seek(name:Track,at:number){const e=SOUNDS[name],ctx=this.ctx,b=e&&this.buffers.get(e.files[0]);if(!e||!ctx||!b||ctx.state!=='running'||!this.on()||e.end===undefined)return;const len=e.end-(e.start??0),into=(((at-(e.from??0))%len)+len)%len+(e.start??0),now=ctx.currentTime;this.fade(now);const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;source.loop=true;source.loopStart=e.start??0;source.loopEnd=e.end;gain.gain.value=0;gain.gain.linearRampToValueAtTime(e.gain,now+1.1);source.connect(gain).connect(this.music);source.start(now,into);this.song={name,source,gain};this.wanted=name;}
 private fade(now:number){const s=this.song;if(!s)return;this.song=null;s.gain.gain.cancelScheduledValues(now);s.gain.gain.setValueAtTime(s.gain.gain.value,now);s.gain.gain.linearRampToValueAtTime(0,now+1.4);s.source.stop(now+1.5);}
 level(music:number,rest=1){const ctx=this.ctx;if(!ctx||ctx.state!=='running')return;this.music.gain.setTargetAtTime(music,ctx.currentTime,.4);this.fx.gain.setTargetAtTime(rest,ctx.currentTime,.12);}
 /** 看廣告時整個停下來，看完再接。 */
 pause(){void this.ctx?.suspend();}
 unpause(){this.resume();}
 /** 岔道電台的長短訊號：實錄的無線電聲，按長短剪開。 */
 beep(group:string,seconds:number){const ctx=this.ctx,b=ctx&&this.buffer('carrier');if(!ctx||!b||ctx.state!=='running'||!this.on())return;const s=ctx.createBufferSource(),{g,p,f}=this.chain(0,group==='west'?-.7:group==='east'?.7:0,.05),now=ctx.currentTime,level=(SOUNDS.carrier?.gain??1)*.7;s.buffer=b;s.loop=true;s.playbackRate.value=group==='call'?1:group==='west'?.92:1.1;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(level,now+.012);g.gain.setValueAtTime(level,now+seconds-.03);g.gain.linearRampToValueAtTime(0,now+seconds);s.connect(f);s.start(now,Math.random()*b.duration*.5);s.stop(now+seconds+.05);s.onended=()=>{for(const n of [s,f,g,p])n.disconnect();};}
 report(){return {state:this.ctx?.state??'locked',megabytes:Math.round(this.held()),track:this.song?.name??null,loops:[...this.voices.values()].map(v=>({name:v.name,pan:+v.pan.pan.value.toFixed(2),gain:+v.gain.gain.value.toFixed(3)})),recent:this.recent.slice(-12),missing:[...this.missing]};}
}
