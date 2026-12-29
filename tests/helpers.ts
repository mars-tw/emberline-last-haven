import {stopX,tickStops} from '../src/roster';
import type {Campaign} from '../src/campaign';
/** 照真實規則把車開到路邊的人面前；左右二選一時只接先列出的那位。 */
export function pickUp(c:Campaign,count=3){
 const seen=new Set<number>();for(const s of c.progress.stops){if(seen.has(s.at)||seen.size>=count)continue;seen.add(s.at);c.progress.x=stopX(s)<180?80:280;c.progress.time=s.at+7.5;tickStops(c);}
 c.progress.x=180;
}
