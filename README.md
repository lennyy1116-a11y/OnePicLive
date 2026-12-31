[简体中文](README.md)　·　[繁體中文](README.zh-TW.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)　·　[한국어](README.ko.md)

# OnePicLive

**用自己的立绘做一个会动的肖像。无需配合 AI。** 打开一张已经画好的正面图，确认双眼和嘴三个点，即可预览、导出 Live2D 模型和分层 PSD。不用账号、API Key、Python 或模型权重，图片留在浏览器里。

[**打开工作台**](https://lennyy1116-a11y.github.io/OnePicLive/)　·　[**下载离线版**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html)　·　[**试玩《未寄出的信》**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=zh-CN)　·　[观看完整动作](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4)

## 工具能做什么？哪些是另外制作的？

| | 得到的效果 | 需要准备 |
| --- | --- | --- |
| **工作台 · 基础肖像** | 轻转头、眨眼、视线、口型、呼吸和局部发丝摆动 | 一张成图和手动校准。无需 AI，不自动生成画稿。 |
| **进阶案例 · 未寄出的信** | 递信、手指松开、迟疑收手、发饰互动、拆信 | 另做的 53 层画稿、33 个参数、动作和互动脚本。制作时用过 AI 辅助补画，播放不需要 AI。 |

[![OnePicLive 工作台实际截图：明日香 · 来信](docs/asuka-studio.jpg)](https://lennyy1116-a11y.github.io/OnePicLive/)

> 此图的服装、手势和信封在导入前就已画好，画稿另做了去底处理。工作台负责标点、眨眼、张嘴和形变。在线示例使用明日香，离线版和单独下载的示例模型使用原创角色 [Mira](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip)。

**[进入完整互动演出](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=zh-CN)**：等她伸出手，点信封、拆信；也可以先不接，看她把信收回。轻触向日葵发饰试试。静音，支持五种语言。单独的 [MP4](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4) 是 7.6 秒的完整递信动作，分支和信件在互动网页里。

## 先试一次

1. 打开网页，点 **招呼** 看角色转头、眨眼、做口型。选 **跟随** 可以让她看向指针。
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

完整演出是独立制作的同人示例，不是单图自动生成的结果。演出文件和截图中的角色不属于 MIT 授权的可复用素材。[English documentation](README.en.md)
