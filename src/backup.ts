/** 備份碼：手機 App 沒辦法直接下載檔案，改給一段可以複製、貼回來的文字。 */
const HEAD='EMBER1.',MAX=2_000_000;
async function through(bytes:Uint8Array<ArrayBuffer>,change:CompressionStream|DecompressionStream):Promise<Uint8Array<ArrayBuffer>>{
 const reader=new Blob([bytes]).stream().pipeThrough(change).getReader(),parts:Uint8Array<ArrayBuffer>[]=[];let size=0;
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX){void reader.cancel();throw Error('太大');}parts.push(value);}
 return new Uint8Array(await new Blob(parts).arrayBuffer());
}
/** 壓縮過再給，聊天軟體一則訊息貼得下。太舊的系統不會壓縮，就給原本的文字，一樣貼得回來。 */
export async function backupCode(value:unknown):Promise<string>{
 const text=JSON.stringify(value);if(typeof CompressionStream==='undefined')return text;
 try{const b=await through(new TextEncoder().encode(text),new CompressionStream('deflate'));let s='';for(const n of b)s+=String.fromCharCode(n);return HEAD+btoa(s);}catch{return text;}
}
/** 貼進來或從檔案讀到的內容。不是備份碼就原樣還回去，由各款的讀檔程式判斷。讀不懂回傳 null。 */
export async function readBackup(text:string):Promise<string|null>{
 const t=text.trim();if(!t.startsWith(HEAD))return t;
 try{return new TextDecoder().decode(await through(Uint8Array.from(atob(t.slice(HEAD.length).replace(/\s+/g,'')),c=>c.charCodeAt(0)),new DecompressionStream('deflate')));}catch{return null;}
}
/** 存檔裡的字要放進畫面文字前先過這一關。備份檔可能是別人給的。 */
export const plain=(text:unknown)=>String(text??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
