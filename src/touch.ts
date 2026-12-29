/** 手機上兩隻拇指同時用。按住「左轉」時另一隻手再點別的按鈕，瀏覽器不會送出 click，這裡補上。 */
const TAP=28,PRESSABLE='button,summary,canvas';
type Touch={x:number;y:number;el:Element|null;shared:boolean};
export function secondFinger(doc:Document){
 const down=new Map<number,Touch>(),made=new Map<Element,number>();
 const touch=(e:PointerEvent)=>e.pointerType==='touch';
 doc.addEventListener('pointerdown',e=>{
  if(!touch(e))return;const el=e.target instanceof Element?e.target.closest(PRESSABLE):null;if(el)made.delete(el);
  if(e.isPrimary)down.clear();down.set(e.pointerId,{x:e.clientX,y:e.clientY,el,shared:false});if(down.size>1)for(const t of down.values())t.shared=true;
 },true);
 doc.addEventListener('pointercancel',e=>{down.delete(e.pointerId);},true);
 doc.addEventListener('pointerup',e=>{
  const t=down.get(e.pointerId);down.delete(e.pointerId);if(!t?.shared||!t.el?.isConnected||Math.hypot(e.clientX-t.x,e.clientY-t.y)>TAP||t.el instanceof HTMLButtonElement&&t.el.disabled)return;
  t.el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:doc.defaultView,clientX:e.clientX,clientY:e.clientY}));made.set(t.el,e.timeStamp);
 },true);
 // 有的瀏覽器還是會自己送 click，同一下不能算兩次。
 doc.addEventListener('click',e=>{const el=e.isTrusted&&e.target instanceof Element?e.target.closest(PRESSABLE):null,at=el?made.get(el):undefined;if(!el||at===undefined)return;made.delete(el);if(e.timeStamp-at<700){e.stopImmediatePropagation();e.preventDefault();}},true);
}
/** 手指按下時那個位置還是「右轉」，放開時已經換成「出發」：瀏覽器會把這一下算給新的按鈕。按下和放開不是同一顆就不算。 */
export function sameButton(doc:Document,inside:string){
 let down:Element|null=null,at=-1e9;const button=(e:Event)=>e.target instanceof Element?e.target.closest('button'):null;
 doc.addEventListener('pointerdown',e=>{down=button(e);at=e.timeStamp;},true);
 doc.addEventListener('click',e=>{const b=button(e);if(!e.isTrusted||!e.detail||e.timeStamp-at>1000||!b?.closest(inside)||b===down)return;e.stopImmediatePropagation();e.preventDefault();},true);
}
/** 方向由最後按下、還沒放開的那一個決定。左手還沒放、右手先按，放開左手後要繼續往右。 */
export class Steering{
 private held=new Map<string,number>();
 get value(){return [...this.held.values()].at(-1)??0;}
 press(key:string,dir:number){this.held.set(key,dir);}
 release(key:string){this.held.delete(key);}
 clear(){this.held.clear();}
}

/** 切到下一頁時，擋住落在同一位置的第二下。等畫面真的畫出來才起算。
 * 按住轉向、多指、鍵盤和同一顆按鈕的連擊仍沿用原本行為。 */
export function guardTransitions(doc:Document){
 type Tap={button:Element;x:number;y:number;until:number;page:string};
 let last:Tap|null=null;
 const page=()=>doc.querySelector('dialog[open]')?.id||doc.querySelector<HTMLElement>('#app')?.dataset.screen||'';
 doc.addEventListener('click',e=>{
  if(!e.detail&&e.clientX===0&&e.clientY===0)return;
  const button=e.target instanceof Element?e.target.closest('button'):null;
  if(!button)return;
  const current=page();
  if(last&&button!==last.button&&performance.now()<last.until&&(!last.button.isConnected||current!==last.page)
    &&Math.hypot(last.x-e.clientX,last.y-e.clientY)<28){
    e.stopImmediatePropagation();e.preventDefault();return;
  }
  const tap={button,x:e.clientX,y:e.clientY,until:Infinity,page:current};last=tap;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{tap.until=performance.now()+550;}));
 },true);
}
