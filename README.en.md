[简体中文](README.md)　·　[繁體中文](README.zh-TW.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)　·　[한국어](README.ko.md)

# OnePicLive

**Animate an existing illustration, no AI required.** Position two eyes and a mouth in your browser. Preview and export a Live2D portrait, a layered PSD or a project you can reopen. No account, API key, Python, model weights or image upload.

[**Open editor**](https://lennyy1116-a11y.github.io/OnePicLive/?lang=en) · [**Offline HTML**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html) · [**Play The Unsent Letter**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=en) · [**Watch full motion**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4)

## What the editor makes

**Portrait** adds subtle turns, blinks, gaze, mouth shapes, breathing and regional hair movement. You supply the finished drawing and check three anchors. The editor does not draw a character for you.

**The Unsent Letter** is a separately authored fan-art performance: 53 layers, 33 parameters, custom hand animation and interaction. Some artwork was filled in with AI assistance during production. Neither playback nor the portrait editor needs AI.

![OnePicLive · Asuka](docs/asuka-studio.jpg)

> The hand pose, costume and envelope were already drawn in the prepared, background-removed input. The editor preview shows actual anchor placement and facial motion. The bundled example is an original character, Mira.

Try taking the envelope when she offers it, then open the letter. Wait instead to see her pull it back. Tap the sunflower for a reaction. The silent interactive page supports five languages; the MP4 contains the full 7.6-second hand-off, without the interactive branches.

## Your first model

1. Open a single front-facing illustration (PNG, JPG or WebP). Open eyes, closed lips and a transparent background work best.
2. Check the suggested anchors or use **Set three points**: screen-left eye, screen-right eye, then mouth center. Include lashes but not brows. Test both closed eyes and open mouth. Adjust the cuts if outlines remain.
3. Select **Apply & preview**. Test the greeting, cursor follow and manual controls. The greeting has a mouth animation, not generated speech.
4. Export and unzip the model. Keep its files together and load `Portrait.model3.json` in a compatible Cubism 5 runtime. Save a **.onepic** project before closing the tab.
5. Offline: download the HTML and open it in a modern desktop browser. If a site previews source code instead, use the ZIP from [Releases](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest).

![OnePicLive · 1-2-3](docs/asuka-quickstart.jpg)

## Output and limits

The basic rig has 12 parameters, 10 deformers, 7 meshes, 2 motion clips, 3 expressions and one physics group. Its 2048 × 2048 PSD contains a filled base, two eyes, two alternate lids, closed lips and an open mouth. Hidden parts are not automatically reconstructed. Hair and shoulder movement uses regional warps.

A project contains the normalized input, including its original background. Keep it private. A PSD is editable artwork, not an Editor project. No `.cmo3` or `.can3` export. The preview uses a separate player. Model data and motions were checked in Cubism Core and Web Framework, not in a live VTube Studio tracking session.

The Asuka showcase and screenshots are for demonstration only and are excluded from the MIT grant. Do not treat the full scene as one-click output.

[Mira ZIP](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip) · [Developer notes](docs/DEVELOPMENT.md) · [MIT](LICENSE) · [Notices](THIRD_PARTY.md)
