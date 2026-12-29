# 燼途：最後一站

白天開卡車接人，傍晚守車站，夜裡搭末班車往北。左右兩邊都有人揮手時，你只來得及接一邊。

![朝著北方燈塔前進的裝甲卡車](public/art/r19/keyart.webp)

## 下載

[Android 安裝檔 2.3.0](https://github.com/mars-tw/emberline-last-haven/releases/download/v2.3.0/emberline-last-haven-2.3.0.apk)　·　iPhone 與 iPad 審查中　·　[遊戲介紹](https://mars-tw.github.io/emberline-last-haven/)

開源版只在裝置上運作，無須登入，沒有廣告、內購或訂閱。安裝檔使用開發簽章，支援 Android 7.0 以上及近期的 Android System WebView。開源版和商店版分開儲存進度。換機前，請到行車簿的「備份」複製備份碼。

## 手機畫面

![南岸舊城。甩掉爬上車的追兵，再靠右接小梅。](docs/images/city.png)
![杉嶺山路。路的兩邊都有人等車，先往哪裡開？](docs/images/mountain.png)
![白霜冰湖。冰上多了一道裂痕。往左，趁路還沒斷。](docs/images/snow.png)
![潮汐棧橋。調整方向閃過大浪，海生還在棧橋上等你。](docs/images/coast.png)
![南岸月台。門要落下來了。塞進木箱，還是借出千斤頂？](docs/images/station.png)
![末班列車。聽聽窗邊的動靜，再決定要不要先擋住車頂。](docs/images/train.png)

## 這趟旅程

- 每次接人都要選擇。瞭望的人能先看到危險，修車工在路上就能補焊，多一個人也要多備一份飯。
- 遇到擋路的敵人要閃。抓住輪胎或攀上車頂的，等牠靠近再甩尾。
- 月台有 64 則故事。借出去的工具、沒能接上的人，都可能在下一站有回音。
- 守住車站，把卡車開上列車。夜裡先看看安，再看窗戶，聽清楚聲音從哪裡來。
- 三章九段路有五種結局。通關後選一位同行者，帶著名冊重新出發。

可在行車簿的設定跟著裝置切換，或手選繁中、簡中、英文、日文、韓文。離線也可讀繁中和英文的隱私政策。

## 自己編譯

準備 Node.js 22.12 以上與 npm，在專案根目錄執行 `npm ci` 和 `npm run build`。App 會打包遊戲、插畫和音效。第一次建置需連線下載依賴。

### iPhone 與 iPad

在有 Xcode 26 的 Mac 執行 `npx cap sync ios` 和 `npx cap open ios`。選取 App，設定自己的開發團隊和可用的 Bundle Identifier，再從 Xcode 執行。專案使用 Swift Package Manager。

### Android

準備 Android Studio、JDK 21、Android SDK 36。執行 `npx cap sync android`，然後用 `npx cap open android` 開啟專案。也可以進入 `android`，在 macOS 或 Linux 執行 `./gradlew assembleDebug`，Windows 執行 `gradlew.bat assembleDebug`。測試安裝檔在 `app/build/outputs/apk/debug/`。自行發布時請使用自己的識別名稱與簽署設定。

## 授權與聯絡

程式採 [MIT](LICENSE)。開源版保留環境與動作音效，未收錄商店版配樂。來源和條款見[製作名單](CREDITS.md)。

[更新內容](CHANGELOG.md)　·　[隱私政策](https://mars-tw.github.io/emberline-last-haven/site/privacy.html)　·　[支援](https://mars-tw.github.io/emberline-last-haven/site/support.html)
