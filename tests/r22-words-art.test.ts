/** 守門：玩家看得到的字不准出現內部用語，換成插畫的地方不准退回程式圖或表情符號。
 * 拿舊版來跑（EMBER_ROOT 指到舊版資料夾）會失敗，那才表示這支測試抓得到東西。 */
import {describe,it,expect} from 'vitest';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import ts from 'typescript';
const root=process.env.EMBER_ROOT??'.',src=join(root,'src'),read=(p:string)=>readFileSync(join(root,p),'utf8');
/** 一個檔案裡所有會變成文字的東西：字串、樣板字串的每一段。註解和程式名稱不算。 */
function texts(file:string){
 const out:{line:number;text:string}[]=[],tree=ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 const walk=(n:ts.Node)=>{if(ts.isImportDeclaration(n)||ts.isRegularExpressionLiteral(n))return;if(ts.isStringLiteralLike(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail)out.push({line:tree.getLineAndCharacterOfPosition(n.getStart()).line+1,text:(n as ts.LiteralLikeNode).text.replace(/<[^>]*>/g,m=>[...m.matchAll(/(?:alt|title|aria-label)="([^"]*)/g)].map(a=>a[1]).join(' '))});ts.forEachChild(n,walk);};walk(tree);return out;
}
const files=readdirSync(src).filter(f=>f.endsWith('.ts')).map(f=>join(src,f)),all=files.flatMap(f=>texts(f).map(t=>({...t,where:f})));
/** 給工程師看的、像填表的、像會計單的字。 */
export const BANNED=/素材|就緒|封存|判讀|盾格|擋擊|補盾|本段|上段|下段|整備等級不|基礎秒數|下限|上限扣|每格|結算|入帳|總值|備修|即修|轉存|溢出|扣用|扣款|待生效|生效中|共引離|引離|出界|離場|裝車區|封箱|首波|首批|首次連線|協作|主守夜|反制|舊作|原作|匯入|匯出|\bJSON\b|代碼|\d\s?[KM]B|快取|載入行車|版位|落點|掃描|佔位|白膜|測試版|除錯|debug|undefined|null|NaN|\bV?0\.\d+\.\d+/i;
const EMOJI=/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u25A0\u25A1\u2573]/u;
const chinese=/[\u4e00-\u9fff]/;
describe('玩家看得到的字',()=>{
 it('原始碼裡的每一句中文都沒有內部用語',()=>{
  const bad=all.filter(t=>chinese.test(t.text)&&BANNED.test(t.text)).map(t=>`${t.where}:${t.line} ${t.text.match(BANNED)![0]}｜${t.text.slice(0,60)}`);expect(bad).toEqual([]);
 });
 it('每一頁上面都不掛工程版號，設定頁寫的是商店版本',async()=>{
  const main=read('src/main.ts');expect(main).not.toMatch(/\$\{VERSION\}/);expect(main).toContain('版本 ${STORE_VERSION}');
  const {VERSION,STORE_VERSION}=await import('../src/campaign');const [,minor,patch]=VERSION.split('.').map(Number);expect(STORE_VERSION).toBe(`2.${minor-20}.${patch}`);expect(JSON.parse(read('package.json')).version).toBe(VERSION);
 });
 it('網頁說明和名稱也沒有內部用語',()=>{for(const f of ['index.html','public/manifest.webmanifest'])for(const t of read(f).match(/[^<>"]*[\u4e00-\u9fff][^<>"]*/g)??[])expect(t).not.toMatch(BANNED);});
 it('沒有拿表情符號或方塊字元當圖示',()=>{expect(all.filter(t=>EMOJI.test(t.text)).map(t=>`${t.where}:${t.line} ${t.text.slice(0,40)}`)).toEqual([]);});
 it('錯誤訊息不帶檔名給玩家看',()=>{const main=read('src/main.ts');expect(main).not.toContain('textContent=String(e)');expect(main).not.toMatch(/textContent=`?\$?\{?e\.message/);});
});
describe('險況用插畫',()=>{
 const render=read('src/render.ts'),part=(from:string,to:string)=>{const a=render.indexOf('\n '+from),b=render.indexOf('\n '+to,a);expect(a,from).toBeGreaterThan(0);expect(b,to).toBeGreaterThan(a);return render.slice(a,b);};
 it('裂冰、冰洞、大浪和水花不准自己畫線、填色塊或拉漸層',()=>{
  const code=part('ice(c:Campaign)','flood(c:Campaign');
  expect(code).not.toMatch(/lineTo|quadraticCurveTo|bezierCurveTo|createLinearGradient|createRadialGradient|fillRect|strokeRect|ellipse\(|\.arc\(|\.fill\(|\.stroke\(/);
  for(const art of ['r22/ice-crack-','r22/ice-hole-','r22/wave-roll.webp','r22/wave-hit.webp','r22/wave-lace.webp'])expect(code).toContain(art);
 });
 it('要用的圖都在，也會一起打包；沒有用向量圖充數',()=>{
  for(const f of ['ice-crack-tall','ice-crack-wide','ice-hole-tall','ice-hole-wide','wave-roll','wave-hit','wave-lace','spray'])expect(existsSync(join(root,`public/art/r22/${f}.webp`)),f).toBe(true);
  expect(read('scripts/precache.mjs')).toContain("walk('public/art')");expect(render).not.toMatch(/\.svg/);
 });
 it('圖的寬度直接拿判定的車道寬度和警戒線來算',()=>{const code=part('ice(c:Campaign)','flood(c:Campaign');expect(code).toContain('this.roadX(LANE_HALF)');expect(code).toContain('this.roadX(LANES[');expect(code).toContain('this.roadX(WAVE_LINE)');});
});
describe('0.21.1 的存檔',()=>{
 it('讀得進來，數字都在，行車簿裡的舊句子換成現在的講法',async()=>{
  const {newCampaign,begin,VERSION}=await import('../src/campaign'),{parse}=await import('../src/storage');
  const c=newCampaign();begin(c);c.supplies=17;c.hull=63;c.people=9;c.crew.fatigue=[1,2,0];const old=JSON.parse(JSON.stringify(c));old.version='0.21.1';
  old.log=['交接已封存，首波預警 24 秒（含交接判讀結果；後續每波依輪班）。','工具箱已帶走：車體 82→100％；備修 18％，下段受損時扣用。救援包留站封存。','工具箱已帶走：車體已滿；備修 18％，下段受損時扣用。救援包留站封存。','灰燼出城工具箱：車體先受損 100→93％；備修 18→11％，扣用 7％；車體修至 100％。','整備等級 0→1：補給 8→4（花4）；車體 85→100％；盾格 0→0（升級不補盾）。','段落完成，補給 +5。開飯 -2。誰累了，行車簿都有記。','熹擋下這次撞擊！車體沒事，擋擊 1→0（窗側）。','西側攔截：已花 1 補給。只引西線，慢速拖住；東線會繼續前進。','先退回上一個安全點。修車最多花 2 補給，疲勞和擋擊不會重來。後兩批敵人的時間和數量可能會變。'];
  old.lastReport='正確反制 3／3 波，0 次撞擊。中繼站有人來接了。';
  const now=parse(JSON.stringify(old))!;expect(now.version).toBe(VERSION);expect([now.supplies,now.hull,now.people,now.crew.fatigue]).toEqual([17,63,9,[1,2,0]]);expect(now.log).toHaveLength(old.log.length);
  for(const line of [...now.log,now.lastReport])expect(line).not.toMatch(BANNED);
  expect(now.log[0]).toBe('猜好了，還有 24 秒準備。');expect(now.log[1]).toContain('82→100％');expect(now.log[3]).toBe('車體被撞到剩 93％，拿備用零件補了 7％，回到 100％。零件還有 11％。');expect(now.lastReport).toBe('三波擋下 3 波，一次都沒被撞到。中繼站有人來接了。');
 });
});
