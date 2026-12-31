[简体中文](README.md)　·　[繁體中文](README.zh-TW.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)　·　[한국어](README.ko.md)

# OnePicLive

**用自己的立绘做一个会动的肖像。无需配合 AI。** 打开一张已经画好的正面图，确认双眼和嘴三个点，即可预览、导出 Live2D 模型和分层 PSD。不用账号、API Key、Python 或模型权重，图片留在浏览器里。

[**打开工作台**](https://lennyy1116-a11y.github.io/OnePicLive/)　·　[**下载离线版**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html)　·　[**试玩《未寄出的信》**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=zh-CN)　·　[观看完整动作](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4)

## 工具能做什么？哪些是另外制作的？

| | 得到的效果 | 需要准备 |
| --- | --- | --- |
| **工作台 · 基础肖像** | 轻转头、眨眼、视线、口型、呼吸和局部发丝摆动 | 一张成图和手动校准。无需 AI，不自动生成画稿。 |
| **工作台 · 递信演出** | 抬臂、递信、分指松手、迟疑和收手，可导出自己的互动网页 | 自动套用可替换的手、袖口、信封。对齐位置并处理原画里多余的手臂。 |
| **工作台 · 自由骨架** | 拖动手脚摆姿、换手、逐指弯曲、录制关键帧，导出带 Action 动作的模型 | 四肢可见的全身图，手动校准骨点和分区。可选带骨骼的 GLB / VRM 作动作参考。 |
| **进阶案例 · 未寄出的信** | 递信、手指松开、迟疑收手、发饰互动、拆信 | 另做的 53 层画稿、33 个参数、动作和互动脚本。制作时用过 AI 辅助补画，播放不需要 AI。 |

[![OnePicLive 工作台实际截图：明日香 · 来信](docs/asuka-studio.jpg)](https://lennyy1116-a11y.github.io/OnePicLive/)

> 在线示例是明日香的半身图。切到「递信演出」会换用预先补好的底图，手和信封由可动部件绘制。试腿部动作请换全身图。离线版和单独下载的示例模型使用原创角色 [Mira](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip)。

**[进入完整互动演出](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=zh-CN)**：等她伸出手，点信封、拆信；也可以先不接，看她把信收回。轻触向日葵发饰试试。静音，支持五种语言。单独的 [MP4](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4) 是 7.6 秒的完整递信动作，分支和信件在互动网页里。

## 先试一次

1. 打开网页，点 **招呼** 看角色转头、眨眼、做口型。选 **跟随** 可以让她看向指针。
2. 点 **导出 Live2D 模型包**，解压 ZIP，整个文件夹一起保留。入口是 `Portrait.model3.json`，不是单独的 `.moc3`。
3. 换自己的图：点 **打开图片**，或拖入、粘贴图片。推荐单人、接近正面、双眼睁开、嘴唇闭合的透明底半身立绘。
4. 检查预估的三个点。偏了就选 **重新点三处**，依次点**画面左眼 → 画面右眼 → 嘴中心**。框住睫毛和嘴线，避开眉毛。用 **检查闭眼 / 检查张嘴** 看拆层效果，调整范围后点 **应用并预览**。
5. 点 **保存工程** 留下 `.onepic`，以后用 **打开图片** 继续改。刷新、关页或换图前记得保存。

![明日香操作示例：三点定位、闭眼检查、张嘴检查、模型输出](docs/asuka-quickstart.jpg)

**离线用法：** 下载 `OnePicLive.html`，在电脑上用新版浏览器打开即可。如果浏览器只显示代码，请从 [Releases](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest) 下载压缩版，先解压。也可以在在线版点「下载离线版」。源代码压缩包需完整解压后打开 `index.html`。

## 换图做手部和全身动作

- **递信**：选「递信演出」试播。打开「配色与部件替换」可下载手掌、单根手指或整张图集，用等尺寸透明 PNG 替换。填好信件正文后点「导出互动页」，对方直接打开 HTML 就能接信、拆信。[下载 Mira 递信模型](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira-Hand.zip)
- **自由摆姿**：打开正面全身图 → 校准眼口 → 自由骨架 → 对骨点 → 修分区 → 绑定并试动。拖手腕、脚踝可带动肘膝；启用「手部换绑」后可分别控制五指。先在 0 秒记录姿势，再将时间拖到 1 秒，改姿势，记录第二帧。播放确认后在骨架窗口导出 ZIP。
- **3D 参考可选**：已有带骨骼的 GLB / VRM，直接打开、选投影视角并写入时间轴。需要从零建模时，先在外部建模、绑骨、导出带动作的文件。工具本身不调用 Tripo，不生成 3D 网格。[素材条件和详细步骤](docs/USAGE.md)

## 你会得到什么

| 下载项 | 内容与用途 |
| --- | --- |
| Live2D 模型包 | `.moc3`、`.model3.json`、两张或三张贴图、动作、表情、物理和显示信息。面向兼容 Cubism 5.0 的运行环境。 |
| 分层 PSD | 2048 × 2048，肖像 7 层、递信 18 层（含手和信封）。自由骨架请在专用窗口导出模型 ZIP。 |
| 保存工程 | `.onepic` 包含标准化原图、眼口标点、替换部件、正文、骨点、分区笔迹和关键帧，可在本站重开。即使去过底也含原始背景，不要随意分享。 |

**基础肖像绑定**：12 个参数、10 个变形器、7 个网格、2 段动作、3 个表情、1 组发丝物理。眼口采用局部拆层、肤色填补和程序绘制的替换形状，发丝和身体使用区域形变。自动定位基于图像对比度，**请检查标点**。

- **递信**：17 个参数，18 个网格，8 组动作；**自由骨架**：16 段骨骼，42 个参数，34 个网格。两套绑定独立导出。手部换绑使用预制分指素材，不会自动拆出原画的指骨。
- 单张画看不到的侧脸、手背、腋下和衣服背面需要补画。衣裙、长发、交叠的手可能跟错部件；先修分区，再减小动作幅度或换底图。自由骨架是平面关节动画，不支持任意视角翻掌。
- `.onepic` 不是 Cubism Editor 的 `.cmo3` / `.can3`。这个版本不导出这两种文件，也不能把改过的 PSD 读回。
- 页面用独立的网格播放器预览。三种绑定均使用 Cubism Core 5.0.0 和 Web Framework 回读模型与动作，另用 psd-tools 检查 PSD。**没有做 VTube Studio 实机面捕或 Cubism Editor 前台验收。**

[导入、参数、修正残影](docs/USAGE.md) · [从源码运行、测试和重建](docs/DEVELOPMENT.md) · [MIT](LICENSE) · [素材与第三方说明](THIRD_PARTY.md)

完整演出是独立制作的同人示例，不是单图自动生成的结果。演出文件和截图中的角色不属于 MIT 授权的可复用素材。[English documentation](README.en.md)
