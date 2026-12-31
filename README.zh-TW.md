[简体中文](README.md)　·　[繁體中文](README.zh-TW.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)　·　[한국어](README.ko.md)

# OnePicLive

**讓現成的立繪動起來，不必搭配 AI。** 在瀏覽器裡確認雙眼和嘴巴的位置，就能預覽並匯出 Live2D 肖像模型、分層 PSD 和可重新開啟的專案。免登入、免 API 金鑰，圖片只在本機處理。

[**開啟工作台**](https://lennyy1116-a11y.github.io/OnePicLive/?lang=zh-TW) · [**離線版**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html) · [**體驗《未寄出的信》**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=zh-TW) · [**觀看完整動作**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4)

## 哪些效果是工具做的？

**基礎肖像**：輕微轉頭、眨眼、視線、嘴型、呼吸與局部髮絲擺動。你需要準備已經畫好的立繪，並確認三個定位點。

**遞信演出**：將預先綁好的衣袖、手掌、五指和信封對準乾淨的立繪。可用同尺寸透明 PNG 替換個別部件，匯出 21 層 PSD 或填入自己的信件內容，製作可互動的單檔 HTML。

**自由骨架**：開啟四肢分開的正面全身圖，調整關節與分區。拖動手腕或腳踝可帶動肘膝；換手後可分別調整五指。於不同時間記錄關鍵影格，再於骨架視窗匯出 ZIP（16 段骨骼、45 個參數、Action 動作）。

**選用 3D 參考**：載入已在外部綁好骨架的 GLB / VRM，將第一段動作投影到平面。靜態模型只會取得一個姿勢。工具不生成 3D 網格，也不會補畫被遮擋的部位。

**《未寄出的信》**：另外製作的同人演出，包含 53 個圖層、33 個參數、手指動作和互動腳本。製作時以 AI 輔助補畫，播放和使用工具都不需要 AI。

![OnePicLive · Asuka](docs/asuka-studio.jpg)

> 遞信模式會換用預先補好的底圖，手勢和信封由可動部件繪製。線上使用已標記分區的明日香半身圖。換圖時可在校準面板修正前髮、眉毛和眼睛的分區離線範例為原創的 Mira。腿部動作請換用全身圖。

她遞出信封時，點一下接信，再拆開信封。也可以先等一會兒，看她把信收回去，或輕觸向日葵髮飾。互動版無聲，支援五種語言。MP4 是完整的 7.6 秒遞信動作，不含互動分支。

## 第一次使用

1. 開啟一張正面單人立繪（PNG、JPG、WebP）。建議雙眼睜開、嘴唇閉合、背景透明。
2. 檢查定位點，必要時依序點畫面左眼、右眼和嘴巴中心。眼框要蓋住睫毛、避開眉毛。測試閉眼與張嘴，若有殘影就微調範圍。
3. 套用後預覽打招呼、跟隨游標或手動調整。嘴型動作不會產生語音。
4. 匯出並解壓縮模型包，保留資料夾結構。用相容 Cubism 5 的執行環境載入 `Portrait.model3.json`。關頁前先儲存 `.onepic` 專案。
5. 離線使用時，下載 HTML，用新版桌面瀏覽器開啟即可。若只看到原始碼，可到 [Releases](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest) 下載 ZIP 再解壓縮。

![OnePicLive · 1-2-3](docs/asuka-quickstart.jpg)

## 輸出與限制

基礎肖像有 15 個參數、13 個變形器、10 個網格、2 段動作、3 種表情和 1 組物理。2048 × 2048 的 PSD 有底圖、兩眼、兩條閉眼線、閉嘴、張嘴、雙眉和前髮共 10 層。頭髮和肩膀採區域變形，無法自動補出被遮住的部位。

`.onepic` 內含標準化圖片及原背景，請勿任意分享。不匯出 Cubism Editor 的 `.cmo3` 或 `.can3`。模型與動作已用 Cubism Core 和 Web Framework 讀回，未在 VTube Studio 實機測試臉部追蹤。

明日香截圖和完整演出僅作展示，不在 MIT 授權範圍內。

[Mira ZIP](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip) · [Developer notes](docs/DEVELOPMENT.md) · [MIT](LICENSE) · [Notices](THIRD_PARTY.md)
