import {readdir,writeFile,readFile,copyFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())out.push(...await walk(p));else if(!p.endsWith('/sw.js'))out.push(p);}return out;}
const runtime=['manifest.webmanifest','favicon.ico','art/r19/keyart.webp'];
/** 圖和聲音都整個資料夾帶走；沒用到的不放在 public，留在 Git 歷史。 */
for(const dir of ['icons','audio'])runtime.push(...(await readdir('public/'+dir)).map(p=>`${dir}/${p}`));
for(const file of await walk('public/art'))if(!file.startsWith('public/art/r19/')&&!/\/r24\/beast-(face|claw)\.webp$/.test(file))runtime.push(file.slice('public/'.length));
for(const p of runtime){await mkdir(dirname(`dist/${p}`),{recursive:true});await copyFile(`public/${p}`,`dist/${p}`);}
await copyFile('CREDITS.md','dist/CREDITS.txt');await copyFile('LICENSE','dist/LICENSE.txt');
const paths=await walk('dist'),files=paths.map(p=>'/'+p.slice(5));
const digest=createHash('sha256');for(const p of paths)digest.update(await readFile(p));const revision=digest.digest('hex').slice(0,16);
const code=`const CACHE='emberline-${revision}',FILES=${JSON.stringify(['/',...files])};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('emberline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request,{ignoreSearch:true,ignoreVary:true}))||fetch(e.request)));});`;
await writeFile('dist/sw.js',code);console.log(`Offline precache: ${files.length} files, revision ${revision}`);
