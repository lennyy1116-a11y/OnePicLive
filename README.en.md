[简体中文](README.md)　·　[繁體中文](README.zh-TW.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)　·　[한국어](README.ko.md)

# OnePicLive

**Animate an existing illustration, no AI required.** Position two eyes and a mouth in your browser. Preview and export a Live2D portrait, a layered PSD or a project you can reopen. No account, API key, Python, model weights or image upload.

[**Open editor**](https://lennyy1116-a11y.github.io/OnePicLive/?lang=en) · [**Offline HTML**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html) · [**Play The Unsent Letter**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=en) · [**Watch full motion**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4)

## What the editor makes

**Portrait** adds subtle turns, blinks, gaze, mouth shapes, breathing and regional hair movement. You supply the finished drawing and check three anchors. The editor does not draw a character for you.

**Letter hand-off** uses an interchangeable sleeve, palm, five fingers and envelope (20 parameters, 21 meshes). Align the arm over a clean portrait or erase the old one. Replace any tile with a same-size transparent PNG. Export a model or a standalone interactive letter with your own text. [Mira hand-off model](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira-Hand.zip)

**Free 2D rig**: load a front-facing full figure with separate limbs, align the face and joints, then paint region corrections. Drag wrists or ankles for two-bone IK. Enable a hand swap to curl individual fingers. Set keys at different times, preview and export the rig ZIP (16 bones, 45 parameters, 37 meshes, `Action` motion). The portrait and rig export buttons are separate. Hidden surfaces need extra art.

**Optional 3D reference:** open a locally rigged humanoid GLB / VRM or hand rig, choose the projection angle and bake the first clip onto the timeline. A static rig gives one pose. For a new 3D model, first model and rig it in an external tool. No Tripo calls, 3D mesh generation or arbitrary palm rotation.

**The Unsent Letter** is a separately authored fan-art performance: 53 layers, 33 parameters, custom hand animation and interaction. Some artwork was filled in with AI assistance during production. Neither playback nor the portrait editor needs AI.

![OnePicLive · Asuka](docs/asuka-studio.jpg)

> The online editor opens with a pre-marked Asuka bust. For other drawings, check the estimates under **Adjust → Edit bangs, brows & eyes**. The region brush assigns pixels to foreground hair, eyebrows, eyes or the base. Letter mode uses a separately prepared clean plate. Load your own full figure for legs. The offline example is Mira, an original character.

Try taking the envelope when she offers it, then open the letter. Wait instead to see her pull it back. Tap the sunflower for a reaction. The silent interactive page supports five languages; the MP4 contains the full 7.6-second hand-off, without the interactive branches.

## Your first model

1. Open a single front-facing illustration (PNG, JPG or WebP). Open eyes, closed lips and a transparent background work best.
2. Check the suggested anchors or use **Set three points**: screen-left eye, screen-right eye, then mouth center. Include lashes but not brows. Test both closed eyes and open mouth. Adjust the cuts if outlines remain.
3. Select **Apply & preview**. Test the greeting, cursor follow and manual controls. The greeting has a mouth animation, not generated speech.
4. Export and unzip the model. Keep its files together and load `Portrait.model3.json` in a compatible Cubism 5 runtime. Save a **.onepic** project before closing the tab.
5. Offline: download the HTML and open it in a modern desktop browser. If a site previews source code instead, use the ZIP from [Releases](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest).

![OnePicLive · 1-2-3](docs/asuka-quickstart.jpg)

## Output and limits

The basic rig has 15 parameters, 13 deformers, 10 meshes, 2 motion clips, 3 expressions and one physics group. Its 2048 × 2048 PSD contains a filled base, two eyes, two alternate lids, closed lips, an open mouth, two independent eyebrows and an overlapping fringe. Hidden parts are not automatically reconstructed. Hair and shoulder movement uses regional warps.

Letter mode exports a 21-layer PSD. A project contains the normalized input including its original background, replacement art, letter text, region edits and keys. Keep it private. A PSD is editable artwork, not an Editor project. No `.cmo3` or `.can3` export. The preview uses a separate player. Model data and motions were checked in Cubism Core and Web Framework, not in a live VTube Studio tracking session.

The Asuka showcase and screenshots are for demonstration only and are excluded from the MIT grant. Do not treat the full scene as one-click output.

[Mira ZIP](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip) · [Developer notes](docs/DEVELOPMENT.md) · [MIT](LICENSE) · [Notices](THIRD_PARTY.md)
