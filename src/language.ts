import strings from './language.json';

// The game owns all source strings. Only project them onto text nodes and
// accessibility labels. Never translate saved campaigns, action IDs or input.
const locales = ['auto','zh-Hant','en','ja','ko','zh-Hans'] as const;
type Choice = typeof locales[number];
type Locale = Exclude<Choice,'auto'>;
const labels = ['Auto','繁體中文','English','日本語','한국어','简体中文'];
const automatic:Record<Locale,string> = {'zh-Hant':'自動','zh-Hans':'自动',en:'Auto',ja:'自動',ko:'자동'};
const key = 'emberline.display.language';
const catalog:Record<string,string[]> = strings;
const memo = new Map<string,string>();
export function deviceLanguage(raw:string):Locale {
 const id = raw.toLowerCase().replace(/_/g,'-').split('-');
 if(id[0]==='ko'||id[0]==='ja') return id[0];
 if(id[0]!=='zh') return 'en';
 if(id.includes('hant')) return 'zh-Hant';
 if(id.includes('hans')) return 'zh-Hans';
 return id.some(tag=>['tw','hk','mo'].includes(tag)) ? 'zh-Hant' : 'zh-Hans';
}
let choice:Choice='auto';
let locale:Locale='zh-Hant';
let column=-1;
const cjk=/[一-鿿]/u;
const patterns = Object.keys(catalog).filter(k=>k.includes('%s')).map(id=>{
 const bits=id.split('%s'),literal=bits.slice().sort((a,b)=>b.length-a.length)[0];
 return {id,bits,literal,size:bits.join('').length};
}).filter(p=>cjk.test(p.bits.join(''))).sort((a,b)=>b.size-a.size);
// A literal walk keeps cost bounded, even for imported journals containing
// repeated punctuation. Captured names or amounts never become regexes.
function capture(input:string,bits:string[]):string[]|null {
 if(!input.startsWith(bits[0])||!input.endsWith(bits.at(-1)!))return null;
 let pos=bits[0].length;
 const result:string[]=[];
 for(let i=1;i<bits.length;i++){
  const bit=bits[i];
  const end=i===bits.length-1?input.length-bit.length:input.indexOf(bit,pos);
  if(end<pos)return null;
  result.push(input.slice(pos,end));
  pos=end+bit.length;
 }
 return result;
}
// Names plus a complete sentence, or a list of ready-made status fields.
// Require coverage of every character before displaying a composition.
const pieces=new Map<string,string[]>();
for(const id of Object.keys(catalog)){
 if(id.includes('%s')||id.length<2&&!['安','熹','右','左'].includes(id))continue;
 const pool=pieces.get(id[0])??[];
 pool.push(id);
 pieces.set(id[0],pool);
}
for(const pool of pieces.values())pool.sort((a,b)=>b.length-a.length);
function assembled(raw:string):string|undefined {
 let pos=0;
 const out:string[]=[];
 while(pos<raw.length){
  const part=pieces.get(raw[pos])?.find(item=>raw.startsWith(item,pos));
  if(part){out.push(catalog[part][column]);pos+=part.length;continue;}
  if(cjk.test(raw[pos]))return;
  const char=raw[pos++];
  if(out.length&&/[\d.+\-]/.test(char)&&/[\d.+\-]$/.test(out[out.length-1]))out[out.length-1]+=char;
  else out.push(char);
 }
 return out.join(locale==='en'?' ':'').replace(/ +/g,' ').replace(/ ([,.!])/g,'$1');
}

function phrase(raw:string,depth=0):string {
 if(depth>6||!cjk.test(raw)||column<0)return raw;
 if(Object.hasOwn(catalog,raw))return catalog[raw][column];
 const exact=memo.get(raw);
 if(exact!==undefined)return exact;
 const input=raw.trim();
 if(input!==raw)return raw.replace(input,()=>phrase(input,depth+1));
 let value:string|undefined;
 if(input.length<=1100){
  for(const {id,bits,literal} of patterns){
   // The longest known sentence wins. An unknown full sentence is kept
   // together instead of swapping individual words out of context.
   if(!input.includes(literal))continue;
   const found=capture(input,bits);
   if(!found||found.includes(input))continue;
   let i=0;
   const fields=found.map(part=>phrase(part,depth+1));
   if(fields.some((part,j)=>part===found[j]&&cjk.test(part)))continue;
   value=catalog[id][column].replace(/%s/g,()=>fields[i++]);
   break;
  }
 }
 if(value===undefined){
  const chunks=raw.split(/(\n+|　+|(?<=[。！？])|[、｜／・，；：]| · | → )/u).filter(Boolean);
  if(chunks.length>1) value=chunks.map((part,i)=>{
   if(locale==='en'||locale==='ko'){
    if(part==='、'||part==='，')return ', ';
    if(part==='；'||part==='｜'||part==='・')return ' · ';
    if(part==='：')return ': ';
   }
   let next=phrase(part,depth+1);
   if((locale==='en'||locale==='ko')&&/[。！？]$/u.test(part)&&i<chunks.length-1)next+=' ';
   return next;
  }).join('');
  else if(raw.endsWith('。')&&Object.hasOwn(catalog,raw.slice(0,-1)))value=phrase(raw.slice(0,-1),depth+1)+(locale==='en'||locale==='ko'?'.':'。');
 }
 if(value===undefined)value=assembled(raw);
 if(memo.size>1000)memo.clear();
 memo.set(raw,value??raw);
 return value??raw;
}

type Copy = {source:string;display:string};
const nodes=new WeakMap<Text,Copy>();
const attributes=new WeakMap<Element,Map<string,Copy>>();
const attrs=['aria-label','aria-description','alt','title','placeholder'];
const exclude='script,style,textarea,code,pre,#policy,[data-local-language],[translate="no"]';

function translate(current:string,previous:Copy|undefined):Copy {
 const source=current===previous?.display?previous.source:current;
 return {source,display:phrase(source)};
}
export function sameText(el:Node,source:string){
 if(el.textContent===source)return true;
 if(el.childNodes.length!==1||el.firstChild?.nodeType!==Node.TEXT_NODE)return false;
 const copy=nodes.get(el.firstChild as Text);
 return copy?.source===source&&copy.display===el.textContent;
}
function visit(node:Node){
 if(node.nodeType===Node.TEXT_NODE) {
  const text=node as Text;
  if(!text.parentElement||text.parentElement.closest(exclude))return;
  const prior=nodes.get(text);
  if(!prior&&!cjk.test(text.data))return;
  const copy=translate(text.data,prior);
  nodes.set(text,copy);
  if(text.data!==copy.display)text.data=copy.display;
  return;
 }
 if(!(node instanceof Element)||node.closest(exclude))return;
 for(const attr of attrs)readAttr(node,attr);
 node.childNodes.forEach(visit);
}
function readAttr(el:Element,attr:string){
 const value=el.getAttribute(attr);
 if(value===null||el.closest(exclude))return;
 let record=attributes.get(el);
 if(!record)attributes.set(el,record=new Map());
 const copy=translate(value,record.get(attr));
 record.set(attr,copy);
 if(value!==copy.display)el.setAttribute(attr,copy.display);
}
function apply(){
 locale=choice==='auto'?deviceLanguage(navigator.language):choice;
 column=locales.indexOf(locale)-2;
 memo.clear();
 document.documentElement.lang=locale;
 document.title=phrase('燼途：最後一站');
 visit(document.body);
 const setting=document.getElementById('language');
 if(setting)setting.textContent=languageCaption();
}
export function currentLanguage():Locale {return locale;}
export function languageCaption(){
 return 'A/文 · '+(choice==='auto'?automatic[locale]:labels[locales.indexOf(choice)]);
}
export function changeLanguage(){
 choice=locales[(locales.indexOf(choice)+1)%locales.length];
 try{localStorage.setItem(key,choice);}catch{ /* session only */ }
 apply();
}
export function installLanguages(){
 try{
  const saved=localStorage.getItem(key) as Choice;
  if(locales.includes(saved))choice=saved;
 }catch{ /* private browsing */ }
 apply();
 const observer=new MutationObserver(changes=>{
  for(const event of changes){
   if(!event.target.isConnected)continue;
   if(event.type==='characterData')visit(event.target);
   else if(event.type==='attributes')readAttr(event.target as Element,event.attributeName!);
   else for(const child of event.addedNodes)if(child.isConnected)visit(child);
  }
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 window.addEventListener('languagechange',()=>{if(choice==='auto')apply();});
}
