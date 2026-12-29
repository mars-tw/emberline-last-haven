import policy from '../docs/site/privacy.html?raw';
import {currentLanguage} from './language';

// 政策本文隨程式打包。閱讀、返回與切換語言都不經過廣告或外部瀏覽器。
export const policyUrl='https://mars-tw.github.io/emberline-last-haven/site/privacy.html';
// Only the controls follow the game language. The two published texts stay intact.
const labels={
 'zh-Hant':{title:'隱私政策',back:'返回設定',source:'政策原文',text:'正文語言',zh:'繁體中文',en:'英文',toZh:'切換為繁體中文',toEn:'切換為英文'},
 'zh-Hans':{title:'隐私政策',back:'返回设置',source:'政策原文',text:'正文语言',zh:'繁体中文',en:'英语',toZh:'切换为繁体中文',toEn:'切换为英语'},
 en:{title:'Privacy policy',back:'Back to settings',source:'Public page',text:'Policy language',zh:'Traditional Chinese',en:'English',toZh:'Read in Traditional Chinese',toEn:'Read in English'},
 ja:{title:'プライバシーポリシー',back:'設定に戻る',source:'公開ページ',text:'本文の言語',zh:'繁体字中国語',en:'英語',toZh:'繁体字中国語で読む',toEn:'英語で読む'},
 ko:{title:'개인정보 처리방침',back:'설정으로',source:'공개 웹페이지',text:'본문 언어',zh:'중국어 번체',en:'영어',toZh:'중국어 번체로 읽기',toEn:'영어로 읽기'}
};
export function readPolicy(){
 const gameLanguage=currentLanguage();
 const copy=labels[gameLanguage];
 const modal=document.createElement('dialog');
 modal.id='policy';
 modal.lang=gameLanguage;
 modal.setAttribute('aria-labelledby','policy-title');
 modal.innerHTML=`<div class="book-header"><h2 id="policy-title">${copy.title}</h2><button type="button">${copy.back}</button></div>
 <p id="policy-current" aria-live="polite"></p>
 <button type="button" id="policy-language" aria-describedby="policy-current"></button>
 <p class="policy-source">${copy.source}<br>${policyUrl}</p>`;
 const article=new DOMParser().parseFromString(policy,'text/html').querySelector('main')!;
 // 原生殼不允許跳離遊戲。列出可選取的完整位置和信箱，離線可查。
 for(const a of article.querySelectorAll('a')){
  const text=document.createElement('span');
  text.textContent=a.protocol==='https:'?a.textContent+'（'+a.href+'）':a.textContent;
  a.replaceWith(text);
 }
 const en=article.querySelector<HTMLElement>('#english')!;
 article.lang='zh-Hant';
 en.remove();article.querySelector('hr')?.remove();
 modal.append(article,en);
 const lang=modal.querySelector<HTMLButtonElement>('#policy-language')!;
 const current=modal.querySelector<HTMLElement>('#policy-current')!;
 const switchTo=(english:boolean)=>{
  en.hidden=!english;article.hidden=english;
  current.textContent=copy.text+' · '+(english?copy.en:copy.zh);
  lang.textContent=english?copy.toZh:copy.toEn;
  modal.scrollTop=0;
 };
 switchTo(gameLanguage!=='zh-Hant'&&gameLanguage!=='zh-Hans');
 lang.onclick=()=>switchTo(en.hidden);
 modal.querySelector('button')!.onclick=()=>modal.close();
 modal.onclose=()=>modal.remove();
 // Android 的返回鍵會關閉文件裡第一個已開的對話框，先收政策、後收行車簿。
 document.body.prepend(modal);
 modal.showModal();
}
