import {expect,it} from 'vitest';
import {AD_ARMOR,advance,begin,counter,finish,grantAdSupply,impact,keepAdSupply,newCampaign,retry} from '../src/campaign';
import {nightControlText} from '../src/dispatch-view';
import {parse} from '../src/storage';
import {boxClaim} from '../src/supply-box';

function report(){const c=newCampaign();begin(c);finish(c);return c;}

it('一次有效回呼只入帳一次，取消、舊旅程和已經出發的回呼不發獎',()=>{
 const c=report(),before=c.supplies,claim=boxClaim(c),cancel=boxClaim(c);
 expect(cancel.settle(c,'cancel')).toBe(false);
 expect(cancel.settle(c,'earned')).toBe(false);
 expect(boxClaim(c).settle(report(),'earned')).toBe(false);
 expect(claim.settle(c,'earned')).toBe(true);
 expect(claim.settle(c,'earned')).toBe(false);
 const late=boxClaim(c);advance(c);
 expect(late.settle(c,'earned')).toBe(false);
 expect([c.adSupply.count,c.supplies,c.adArmor]).toEqual([1,before+3,1]);
});

it('同一段看三次不疊加。護板先擋，小傷累計，跨日接回備份不重置，過關拆掉',()=>{
 const c=report();for(let i=0;i<3;i++)grantAdSupply(c,20261222);
 advance(c);c.crew.shield=1;impact(c,20);expect(c.hull).toBe(100);
 for(let i=0;i<16;i++)impact(c,1);
 expect(c.hull).toBe(84);
 const restored=keepAdSupply(newCampaign(),parse(JSON.stringify(c))!,20261223);
 const loaded=parse(JSON.stringify(restored))!;
 for(let i=16;i<100;i++){
  impact(loaded,1);
  expect(loaded.hull).toBe(100-i-1+Math.floor((i+1)*AD_ARMOR/100));
 }
 expect(loaded.hull).toBe(6);expect(100/(100-AD_ARMOR)).toBeLessThanOrEqual(1.08);
 finish(loaded);expect(loaded.adArmor).toBeUndefined();
 expect(loaded.progress.used.padding).toBeUndefined();
});

it('搶修後這一段重試有效，夜車預告和實際扣血一致，沒看就照舊',()=>{
 const c=newCampaign();c.segment=2;begin(c);c.screen='stranded';
 grantAdSupply(c);retry(c);impact(c,15);
 c.progress.started=true;c.progress.wave=1;c.progress.warning=9;
 expect(nightControlText(c,'brace')).toContain('車體 -6％');
 const hp=c.hull;counter(c,'brace');expect(c.hull).toBe(hp-6);
 expect(nightControlText(c,'brace')).toContain('車體 -6％');
 c.screen='stranded';retry(c);impact(c,50);expect(c.hull).toBe(13);
 const free=newCampaign();begin(free);impact(free,50);expect(free.hull).toBe(50);
});

it('舊版不補發防撞墊，拒絕不可能的段落或減傷餘額',()=>{
 const c=report();c.version='0.21.2';expect(parse(JSON.stringify(c))!.adArmor).toBeUndefined();
 grantAdSupply(c);c.adArmor=7;expect(parse(JSON.stringify(c))).toBeNull();
 c.adArmor=1;c.progress.used.padding=100;expect(parse(JSON.stringify(c))).toBeNull();
});
