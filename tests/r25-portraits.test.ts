import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {newCampaign} from '../src/campaign';
import {board} from '../src/roster';
import {answer,TALKS,TALK} from '../src/talks';
import {portraits} from '../src/portraits';
import {snapshot,talkResult,talkView} from '../src/roster-view';

const sources=(html:string)=>[...html.matchAll(/src="(\/art\/r25\/talk\/[a-z]+\.webp)"/g)].map(m=>m[1]);
it('夜車每則對話的當事人都有三格透明立繪，作答後仍是原來的人',()=>{
 const paths=new Set<string>();
 for(const talk of TALKS){
  const before=portraits(talk,8);
  expect(sources(before).length,talk.id).toBeGreaterThan(0);
  for(const id of talk.who)expect(before).toContain(`/talk/${id}.webp`);
  for(const path of sources(before))paths.add(path);
  talk.options.forEach((_,i)=>{
   const result=portraits(talk,8,String(i));
   expect(sources(result)).toEqual(sources(before));
   expect(result,talk.id+' '+i).not.toEqual(before);
  });
 }
 expect(paths.size).toBe(18);
 for(const path of paths){
  const buf=readFileSync('public'+path);
  expect(buf.toString('ascii',8,16)).toBe('WEBPVP8X');
  expect(buf[20]&16,path).toBe(16);
  expect(buf.readUIntLE(24,3)+1).toBe(3*(buf.readUIntLE(27,3)+1));
 }
});

it('姊弟各有反應，不提早顯示下一則的小梅',()=>{
 const c=newCampaign();c.screen='play';c.segment=2;c.talkQueue=['siblings','mei'];
 for(const id of ['cen','lu','mei'])board(c,id,'上車');
 const start=talkView(c,TALK.get('siblings')!),before=snapshot(c);
 const result=talkResult(c,answer(c,1)!,before);
 expect(sources(result)).toEqual(sources(start));
 expect(result).toContain('cen.webp" data-mood="smile"');
 expect(result).toContain('lu.webp" data-mood="quiet"');
 expect(result).not.toContain('mei.webp');
});

it('最後一桶油按先不插手等於留油取暖，安會低頭，遠處燈塔熄滅',()=>{
 const c=newCampaign();c.screen='play';c.segment=8;c.talkQueue=['fuel'];
 const before=snapshot(c),result=talkResult(c,answer(c,-1)!,before);
 expect(result).toContain('an.webp" data-mood="quiet"');
 expect(result).toContain('data-chapter="0"');
});
