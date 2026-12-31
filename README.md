# OnePicLive

**一张正面立绘，校准双眼和嘴，导出可运行的 Live2D 肖像模型。** 不用注册、填 API Key、安装 Python 或下载模型权重。图片、标点和打包都在浏览器里处理。

[**打开在线版**](https://lennyy1116-a11y.github.io/OnePicLive/)　·　[**下载离线版**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html)　·　[示例模型](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip)　·　[English](#english)

![OnePicLive 工作台实拍：明日香 · 来信](docs/asuka-studio.jpg)

> 展示图使用「明日香 · 来信」同人立绘，来自实际标点与预览。角色仅作界面演示；网站内置和可下载的模型示例是原创角色 Mira。

## 先用示例试一次

1. 打开网页，点 **招呼** 看 Mira 转头、眨眼、说话。选 **跟随** 可以让她看向指针。
2. 点 **导出 Live2D 模型包**，解压 ZIP，整个文件夹一起保留。入口是 `Portrait.model3.json`，不是单独的 `.moc3`。
3. 换自己的图：点 **打开图片**，或拖入、粘贴图片。推荐单人、接近正面、双眼睁开、嘴唇闭合的透明底半身立绘。
4. 检查预估的三个点。偏了就选 **重新点三处**，依次点**画面左眼 → 画面右眼 → 嘴中心**。框住睫毛和嘴线，避开眉毛。用 **检查闭眼 / 检查张嘴** 看拆层效果，调整范围后点 **应用并预览**。
5. 点 **保存工程** 留下 `.onepic`，以后用 **打开图片** 继续改。刷新、关页或换图前记得保存。

![明日香操作示例：三点定位、闭眼检查、张嘴检查、模型输出](docs/asuka-quickstart.jpg)

**离线用法：** 下载 `OnePicLive.html`，在电脑上用新版浏览器打开即可。如果浏览器只显示代码，请从 [Releases](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest) 下载压缩版，先解压。也可以在在线版点「下载离线版」。源代码压缩包需完整解压后打开 `index.html`。

## 你会得到什么

| 下载项 | 内容与用途 |
| --- | --- |
| Live2D 模型包 | `.moc3`、`.model3.json`、两张贴图、动作、表情、物理和显示信息。面向兼容 Cubism 5.0 的运行环境。 |
| 分层 PSD | 2048 × 2048 的 7 层画稿。底图、两只睁眼、两条闭眼线、闭嘴和张嘴。替换层默认隐藏，适合继续修画。 |
| 保存工程 | `.onepic` 包含标准化的原图和校准参数，可在本站重开。即使去过底也含原始背景，不要随意分享。 |

导出的是**基础肖像绑定**：12 个参数、10 个变形器、7 个网格、2 段动作、3 个表情、1 组发丝物理。眼口采用局部拆层、肤色填补和程序绘制的替换形状，发丝和身体使用区域形变。自动定位基于图像对比度，**请检查标点**。

- 适合轻微转头、侧倾、呼吸、眨眼、视线和口型。不会补全被挡住的侧脸、逐根分开头发，也不会自动绑定手指、手肘或全身骨骼。
- `.onepic` 不是 Cubism Editor 的 `.cmo3` / `.can3`。这个版本不导出这两种文件，也不能把改过的 PSD 读回。
- 页面用独立的网格播放器预览。首版使用 Cubism Core 5.0.0 和 Web Framework 回读模型与动作，另用 psd-tools 检查 PSD。**没有做 VTube Studio 实机面捕或 Cubism Editor 前台验收。**

[导入、参数、修正残影](docs/USAGE.md) · [从源码运行、测试和重建](docs/DEVELOPMENT.md) · [MIT](LICENSE) · [素材与第三方说明](THIRD_PARTY.md)

## English

[**Launch**](https://lennyy1116-a11y.github.io/OnePicLive/) · [**Download a standalone HTML file**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html) · [Sample rig](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip)

Open a front-facing illustration with both eyes open and lips closed. Check the estimated anchors or click **Set three points**: screen-left eye, screen-right eye, mouth center. Cover the lashes but not the brows. Test blink and lips, **Apply & preview**, then export. Keep the extracted folder intact and load `Portrait.model3.json` in a compatible Cubism 5 runtime.

All processing runs in the browser. No sign-in, API key, model weights, analytics, or image upload. A modern desktop browser is recommended. The app supports PNG, JPEG and WebP. Save a **.onepic** project to resume editing. The project includes your normalized image, even when background removal is enabled.

This is a starter portrait rig, not full-body rigging or generative inpainting. Hair and shoulder motion use regional warps. The seven-layer PSD is editable artwork, **not** a Cubism Editor project. No `.cmo3` or `.can3` export. The preview uses its own renderer; VTube Studio face tracking has not been tested on device.

The Asuka fan-art screenshots illustrate the workflow only. The bundled and downloadable example is our original character Mira. No Asuka model or project files are included.

[Build and test](docs/DEVELOPMENT.md) · [License](LICENSE) · [Third-party notice](THIRD_PARTY.md)
