[简体中文](README.md)　·　[繁體中文](README.zh-TW.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)　·　[한국어](README.ko.md)

# OnePicLive

**手持ちの立ち絵をブラウザで動かせます。AI は不要です。** 両目と口の位置を合わせて、Live2D モデルやレイヤー付き PSD を書き出せます。登録、API キー、Python、学習済みモデルは不要です。画像は端末内で処理されます。

[**エディターを開く**](https://lennyy1116-a11y.github.io/OnePicLive/?lang=ja) · [**オフライン版**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html) · [**手紙の演出を体験**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=ja) · [**動きを動画で見る**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4)

## どこまで自動でできる？

**基本のポートレート**では、軽い顔の向きの変化、まばたき、視線、口の開閉、呼吸、髪の揺れを作れます。完成したイラストを用意し、3 点の位置を確認してください。

**手紙の受け渡し（Letter hand-off）**：元の腕が見えない立ち絵に、袖、手のひら、指、封筒を合わせます。同じサイズの透過 PNG で各部品を差し替え、21 層の PSD や自分の文面入りの単体 HTML を書き出せます。

**全身リグ（Free 2D rig）**：手足が離れた全身画を読み込み、関節の位置と領域を補正します。手首や足首をドラッグしてポーズを付け、手を差し替えると指ごとに曲げられます。異なる時刻にキーを記録して専用 ZIP を出力します（16 ボーン、45 パラメータ、Action モーション）。

**任意の 3D 参照**：外部でリギングした GLB / VRM から最初のモーションを平面に投影します。静止モデルは 1 ポーズのみ。3D モデルの生成や隠れた部分の描き足しは行いません。

**『出せなかった手紙』**は別途制作したファン作品です。53 レイヤーと 33 パラメータを使い、指の動きや分岐を個別に作りました。隠れていた部分の加筆には画像生成 AI も使いましたが、再生やツールの利用に AI は必要ありません。

![OnePicLive · Asuka](docs/asuka-studio.jpg)

> 手紙モードはあらかじめ腕と封筒を取り除いた画像を使います。オンライン版は領域を設定済みのアスカの上半身、オフライン版はオリジナルの Mira です。足を動かす場合は全身画を読み込んでください。

差し出された封筒をクリックして受け取り、手紙を開いてください。しばらく待つと、手紙を引っ込めます。ひまわりの髪飾りにも触れてみてください。無音の体験版は 5 言語対応。MP4 は手渡しの動作全体（7.6 秒）で、分岐は体験版のみです。

## はじめて使うとき

1. 正面を向いた 1 人の立ち絵（PNG・JPG・WebP）を開きます。両目を開き、口を閉じた透過画像がおすすめです。
2. 自動で付いた印を確認し、必要なら画面左の目、右の目、口の中心の順にクリックします。まつげは含め、眉は含めません。閉じた目と開いた口を確認して調整します。前髪や眉がまばたきに連動する場合は、Adjust → Edit bangs, brows & eyes で領域を塗り直せます。
3. 適用してプレビューします。挨拶、カーソルへの追従、手動調整を試せます。音声合成はありません。
4. モデルの ZIP を展開し、フォルダー構成を変えずに Cubism 5 対応環境で `Portrait.model3.json` を読み込みます。再編集には `.onepic` を保存してください。
5. オフライン版はダウンロードした HTML をデスクトップブラウザで開きます。コードが表示された場合は [Releases](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest) の ZIP を展開してください。

![OnePicLive · 1-2-3](docs/asuka-quickstart.jpg)

## 出力と制約

基本モデルは 15 パラメータ、13 デフォーマ、10 アートメッシュ、2 モーション、3 表情、物理演算 1 グループ。2048 × 2048 の PSD はベース、両目、両目の閉じ線、閉じた口、開いた口、左右の眉、前髪の 10 枚です。髪や肩は領域単位で変形し、隠れた面の自動描画は行いません。

`.onepic` には背景を含む変換後の画像が入ります。共有時はご注意ください。`.cmo3` と `.can3` の出力には対応していません。Cubism Core と Web Framework でモデルとモーションを読み込み確認済みです。VTube Studio での実機トラッキングは未検証です。

アスカのスクリーンショットとファン作品の演出はデモ専用で、MIT ライセンスの対象外です。

[Mira ZIP](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip) · [Developer notes](docs/DEVELOPMENT.md) · [MIT](LICENSE) · [Notices](THIRD_PARTY.md)
