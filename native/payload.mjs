// 把網頁版 dist 變成原生 App 內的網頁：掛上原生橋接與該平台的廣告單元，拿掉只有網站用得到的檔案。
// 用法：node native/payload.mjs <android|ios> <native-host.js> <輸出資料夾>（資料夾須不存在）
import {cp,readFile,writeFile,rm,copyFile,access} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
export const admob=JSON.parse(await readFile(join(root,'native/admob.json'),'utf8'));
/** 只有網站用得到：離線快取、加到主畫面的設定和各種尺寸的圖示。App 的圖示在原生殼裡。 */
const WEB_ONLY=['sw.js','manifest.webmanifest','favicon.ico','icons'];
export function nativeHtml(html,platform){
 const unit=admob[platform]?.unit;if(!/^ca-app-pub-0000000000000000\/\d{10}$/.test(unit??''))throw Error('缺少本機測試設定：'+platform);
 if(html.split('<head>').length!==2||html.includes('ad-config'))throw Error('index.html 結構與預期不同');
 html=html.replace(/<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/g,'');
 return html.replace('<head>',`<head><script src="/native-host.js"></script><script id="ad-config" type="application/json">${JSON.stringify({platform,unit})}</script>`);
}
export async function payload(platform,host,out){
 if(await access(out).then(()=>true,()=>false))throw Error('輸出資料夾已存在');
 await cp(join(root,'dist'),out,{recursive:true});for(const f of WEB_ONLY)await rm(join(out,f),{recursive:true});await copyFile(host,join(out,'native-host.js'));
 await writeFile(join(out,'index.html'),nativeHtml(await readFile(join(out,'index.html'),'utf8'),platform));
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href)await payload(...process.argv.slice(2,5));
