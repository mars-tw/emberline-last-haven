import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const app = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, open: false },
});
await app.listen();
const origin = 'http://127.0.0.1:' + app.httpServer.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  headless: true,
  args: ['--disable-gpu', '--disable-background-networking', '--mute-audio'],
});

async function openPage(language, width = 390, height = 844) {
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: true, isMobile: true, locale: language,
    serviceWorkers: 'block', reducedMotion: 'reduce'
  });
  await context.route('**/*', route => route.request().url().startsWith(origin + '/')
    ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', error => { console.error(error.message); process.exitCode = 1; });
  return page;
}

try {
  const scenarios = [
    ['zh-Hant','這一下擋住了，護板用掉了','看廣告','剩 3 次'],
    ['en','Blocked · Armor used','Watch ad','3 left'],
    ['ja','防御成功・装甲板消費','広告','残り3回'],
    ['ko','방어 성공 · 장갑판 소모','광고','3회 남음'],
    ['zh-Hans','挡住了，护板已用掉','看广告','剩 3 次'],
  ];
  for (const [lang,blocked,offer,remaining] of scenarios) {
    const page = await openPage(lang, lang === 'en' ? 320 : 390, lang === 'en' ? 640 : 844);
    await page.addInitScript(lang => localStorage.setItem('emberline.display.language',lang), lang);
    // This fixture only runs in Playwright's browser response. The game and its
    // offline ad stub are not modified. No ad or network request is triggered.
    await page.route('**/src/main.ts*', async route => {
      const response = await route.fetch();
      const setup = [
        'renderer.ready.then(() => {',
        '  paused=true; waiting=false; c.segment=2; begin(c); c.hull=100;',
        '  c.crew.rested=c.crew.plan.watch; c.crew.shield=1; c.progress.started=true;',
        '  c.progress.wave=1; c.progress.time=7; c.progress.warning=2; c.progress.used.brace=1;',
        '  counter(c,"brace"); c.progress.nightFeedback.age=.8;',
        '  render();renderNightControls();',
        '  if(c.hull!==100 || c.crew.shield!==0 || ads.available())throw new Error("Guard or offline state changed");',
        '  document.dispatchEvent(new Event("guard-ready"));',
        '  document.addEventListener("inspect-supplies",()=>{',
        '    if (ads.available()) throw new Error("Expected the offline build");',
        '    paused=false; c.screen="report";lastControlKey="";render();',
        '    if (document.querySelector("#supply-ad")) throw new Error("Unexpected live offer");',
        '    ads.available=()=>true;lastControlKey="";render();',
        '  },{once:true});',
        '});',
      ].join('\n');
      await route.fulfill({response,body:(await response.text()) + '\n' + setup});
    });
    await page.goto(origin);
    const label = page.locator('#brace .night-control-outcome');
    await label.waitFor();
    assert.equal((await label.textContent()).trim(),blocked);
    const hull = await page.locator('#hull').evaluate(n => {
      const range = document.createRange();
      range.selectNodeContents(n);
      return {value:n.textContent, lines:range.getClientRects().length};
    });
    assert.deepEqual(hull,{value:'100',lines:1});
    assert.ok(await page.locator('#brace').evaluate(n => n.clientWidth>=n.scrollWidth && n.clientHeight>=n.scrollHeight));

    await page.evaluate(() => document.dispatchEvent(new Event('inspect-supplies')));
    const button = page.locator('#supply-ad');
    await button.waitFor();
    const text = await button.textContent();
    assert.ok(text.includes(offer) && text.includes(remaining) && text.includes('3'),text);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => !document.getElementById('controls').inert);
    const positions = await page.locator('#supply-ad,#upgrade,#next').evaluateAll(nodes => nodes.map(el=>{
      const box=el.getBoundingClientRect();
      const hit = el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      return { id:el.id, w:box.width, h:box.height, hit, extraX:el.scrollWidth-el.clientWidth, extraY:el.scrollHeight-el.clientHeight };
    }));
    assert.equal(positions.length,3);
    for (const pos of positions) {
      assert.ok(pos.w>=44 && pos.h>=44 && pos.extraX<=0 && pos.extraY<=0 && pos.hit, JSON.stringify({lang,...pos}));
    }
    console.log('PASS:',lang,'guard spent exactly one armor, hull 100% on one line, offline and simulated crate labels');
    await page.context().close();
  }
} finally {
  await browser.close();
  await app.close();
}
