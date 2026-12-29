import {it,expect} from 'vitest';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {climberAlarm} from '../src/atmosphere';
import {VERSION,newCampaign,begin} from '../src/campaign';
import {parse} from '../src/storage';

const sha=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex');

it('climber alarm is urgent only for two biting climbers with the swerve ready',()=>{
 const bite=(n:number)=>Array.from({length:n},(_,i)=>({slot:i,state:'attack'}));
 expect(climberAlarm(bite(1),80,true).urgent).toBe(false);
 expect(climberAlarm(bite(2),80,true).urgent).toBe(true);
 expect(climberAlarm(bite(3),80,false).urgent).toBe(false);
 expect(climberAlarm([{slot:-1,state:'attack'},{slot:0,state:'walk'}],80,true).latched).toBe(0);
 expect(climberAlarm([],35,true).hullAlarm).toBe(true);
 expect(climberAlarm([],36,true).hullAlarm).toBe(false);
});

it('every web icon points at the one gpt-image-2 master and the retired icons are gone',()=>{
 const html=readFileSync('index.html','utf8'),manifest=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'));
 expect(html).not.toMatch(/r5\/app-|icon\.svg/);
 const linked=[...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
 expect(linked).toEqual(['/favicon.ico','/icons/favicon-32.png','/icons/apple-touch-icon.png']);
 expect(manifest.icons.map((i:any)=>i.src)).toEqual(['/icons/icon-192.png','/icons/icon-512.png','/icons/maskable-512.png']);
 expect(manifest.icons.find((i:any)=>i.purpose==='maskable')).toBeTruthy();
 const art=JSON.parse(readFileSync('docs/art/ASSET_MANIFEST_R19.json','utf8'));
 expect(art.source.model).toBe('gpt-image-2-2026-04-21');
 expect(art.source.sha256).toBe('b091dd3ace3d594fa3e7b1cc90b50a85848b618ec4edd19c7cb5ec4409a2cd4b');
 // Master art remains outside the public export. Check each shipped derivative below.
 const derived=art.derivatives.filter((d:any)=>!d.path.endsWith('.svg')),paths=derived.map((d:any)=>d.path);
 for(const p of [...linked,...manifest.icons.map((i:any)=>i.src)])expect(paths).toContain('public'+p);
 for(const d of derived){expect(existsSync(d.path)).toBe(true);expect(sha(d.path)).toBe(d.sha256);}
 const precache=readFileSync('scripts/precache.mjs','utf8');
 expect(readdirSync('public/art/r5').filter(f=>f.startsWith('app-'))).toEqual([]);
 expect(precache).toContain("'art/r19/keyart.webp'");
 expect(readFileSync('CREDITS.md','utf8')).toContain('gpt-image-2-2026-04-21');
});

it('R19 bump keeps 0.18.4 saves loadable',()=>{
 expect(VERSION).toBe('0.23.0');
 const c=newCampaign();begin(c);c.supplies=21;const old={...JSON.parse(JSON.stringify(c)),version:'0.18.4'};
 const loaded=parse(JSON.stringify(old));
 expect(loaded?.version).toBe(VERSION);expect(loaded?.supplies).toBe(21);
});
