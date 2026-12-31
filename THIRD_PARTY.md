# License and provenance

**[MIT](LICENSE)** applies to the OnePicLive source, documentation text, and the original Mira demo drawing in this repository. It does not grant rights to a user's artwork or to third-party software, marks or distribution channels. Keep the MIT notice when redistributing the software or substantial portions of it.

**Fan-art showcase — excluded from the MIT grant.** The screenshots in `docs/asuka-*.jpg` and the files under `showcase/` depict Asuka. The character and design remain the property of their respective rights holders. These assets illustrate a separately authored performance. The interactive HTML includes its own display textures and motion data; no editable character project, PSD, Cubism SDK or character model ZIP is supplied. Publishing a playable example does not provide a license to repackage that character or its artwork. Some artwork and concealed areas were created with image-generation assistance. No AI service is contacted during playback.

## What ships

- The editor and its offline build include the original Mira drawing, three blank layouts, and the hand-off kit. The project's own separable hand, sleeve and envelope artwork (`assets/letter-hand.png`) and room backdrop (`assets/sunset.jpg`) are supplied for reuse, modification and export under the repository license to the extent of the contributors' rights. This does not license any underlying third-party character. Some artwork used image-generation assistance.
- The website additionally loads two prepared Asuka demonstration images and a matching brow, eye and fringe region guide. These images, the standalone fan performance, and their character design are excluded from the reusable kit. No CDN, AI weights, SDK or server is needed to run the offline editor.
- `src/basis.js`, `src/handbasis.js` and `src/freebasis.js` are data, not an SDK. The topology, UV layout, parameter names, opacity curves and mesh order originate in `src/rig.js`, `src/hands.js`, `src/skeleton.js` and `src/bodyrig.js`. The generator builds two synthetic rigs, identifies their numeric warp fields and clears them. No existing character model is a template.
- Generated portraits incorporate the image you select. You are responsible for having the right to use and share it. The project file embeds the normalized input, including areas you chose to remove from the output. Treat project files as private artwork.

## Separate tools

- [PSD2Live v3.9.1](https://github.com/tsunehimatoi/psd2live/tree/v3.9.1) by tsunehimatoi is used **only by maintainers regenerating the blank layout**. Its main application and Cubism exporter are [GPL-3.0](https://github.com/tsunehimatoi/psd2live/blob/v3.9.1/LICENSE); see the tagged upstream tree for module-specific terms. The generator invokes installed libraries via JPype. No upstream jars, source, examples or runtimes are distributed here. Use the upstream terms when building or distributing that toolchain.
- Node.js builds the standalone file; Python, NumPy and JPype1 are needed only for layout regeneration. Playwright is an optional development test tool. None of these packages are shipped to a browser.
- The project is independent of Live2D Inc. and VTube Studio. Product and format names describe intended compatibility, not endorsement. The separately obtained [Cubism SDK](https://www.live2d.com/en/sdk/) and [Cubism Editor](https://www.live2d.com/en/cubism/) and any host application have their own terms. Check the applicable [Live2D agreements](https://www.live2d.com/en/sdk/license/) and your artwork rights before integration, publication or commercial use.

本仓库的原创代码和原创示例 Mira 采用 MIT。手部、衣袖、信封及背景在贡献者有权授权的范围内可按同一许可替换、修改和导出。明日香截图、网页示例图与 showcase 下的完整同人演出仅供展示，不在 MIT 授权范围内。互动网页包含播放需要的贴图和绑定数据，未附送明日香的原始工程。用户画稿、外部制作工具、SDK、编辑器及其发布许可分别处理。网页不附带官方 SDK 或模型权重。
