import {it,expect} from 'vitest';
import {pickUp} from './helpers';
import {newCampaign,begin,finish} from '../src/campaign';
import {countdown,clockNote,reportSummary,controlKey} from '../src/feedback';
it('keeps convoy overtime numeric and defense group progress free of a second countdown',()=>{
 const c=newCampaign();begin(c);c.progress.time=49;const before=structuredClone(c);
 expect([countdown(c),clockNote(c)]).toEqual(['再甩掉 2 隻才能進站','最多再 29 秒']);expect(c).toEqual(before);
 c.segment=1;c.progress.started=true;c.progress.time=41;expect([countdown(c),clockNote(c)]).toEqual(['貨裝好了','整群離站 0／2']);
 c.progress.time=61;expect(clockNote(c)).toBe('整群離站 0／2');
});
it('separates the untimed bait decision from combat and displays earned rewards',()=>{
 const c=newCampaign();begin(c);c.segment=1;expect(countdown(c)).toBe('誘餌要放哪邊？');finish(c);
 expect(countdown(c)).toContain(`補給 +${c.reward}`);expect(reportSummary(c)).toContain('一隻都沒引開');
});
it('shows rescued people and guard power in the report while retaining full journal',()=>{
 const c=newCampaign();begin(c);c.progress.flung=4;pickUp(c);finish(c);expect(reportSummary(c)).toContain('接到小梅、阿剛、夏婆婆');expect(reportSummary(c)).toContain('火力 3');expect(c.lastReport).toContain('搶修');
});
it('keeps a held steering control stable across logs, spawns and cooldowns',()=>{
 const c=newCampaign();begin(c);const key=controlKey(c);c.log.push('hit');c.progress.serial++;c.progress.cooldown=8;expect(controlKey(c)).toBe(key);
 c.screen='report';expect(controlKey(c)).not.toBe(key);
});
