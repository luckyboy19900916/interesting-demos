# 渡影（Rain Harbor & Lantern Market）

[本仓技术复评 · 几何与状态测试](../../docs/PRACTICE.md#duying-puddle)

![渡影 实机渲染预览](./preview.jpg)

雨后石板巷道中的可交互水洼倒影世界：行走踩水激起折射涟漪，点击水面可切换雨港与灯笼夜市两重倒影，纸船与光影蝠鲼在双世界中异步游弋。

- **编号与定位**：`D01`（Wave 1 · 旗舰）
- **技术栈**：WebGL2 · 自研水洼反射着色器 · Web Audio
- **许可证**：MIT（本目录源码、原创美术素材与合成音频均为 100% 原创 MIT；若含第三方本地依赖则在 `vendor/LICENSE` 单独保留）

## 来源与署名

- 灵感来源：`openpixel` (`puddle-worlds`, MIT, 喵老弟 / MarkMFFF) 公开演示概念；本仓《渡影》源码、水洼反射着色器、美术素材与音频均为 100% 原创 MIT 实现，未复制原版素材。
- 本仓库不包含任何第三方原帖视频、受限角色或原版对照截图；上方 `preview.jpg` 为本实现实机渲染画面。

## 本地运行与测试

在仓库根目录启动本地静态服务（支持 `.mjs` 与 `.splat` MIME）：

```bash
./serve.sh
# 浏览器打开 http://127.0.0.1:8788/demos/duying-puddle/index.html
```

运行自动化自检：

```bash
node demos/duying-puddle/verify-d01.mjs
```

## 交互说明

- 用手指或鼠标在画面上画一个朋友：停笔后它会长出眼睛活过来，掉进水洼 · 点水洼跳下去找它，它会跟到对岸的天上 · 键盘：回车或空格跳、`←` `→` 发现小纸船和光鳐、`R` 重来、`M` 静音

## 打包分享

```bash
node demos/duying-puddle/build-share.mjs
```

生成 `dist/index.html`（单个网页，不联网，手机可直接打开）和 `dist/duying-xhs.zip`（小红书「小工具」上传用）。

## 核心机制与可复用做法

- WebGL2 单通道水洼遮罩 + 倒影折射扰动与石板法线高光混合
- 与物理步态耦合的 Web Audio 雨滴/踩水瞬态发声
- 桌面 1280×900 与移动 390×844 响应式画布与焦点守护键盘绑定

## 实测验收与未证明边界

- **实测结果**：Live Chrome 桌面与 4× CPU 移动限频实测通过；`verify-d01.mjs` 全部通过；0 控制台报错、0 404。
- **未证明边界**：所有验收均在桌面无头/实机 Chrome（含 4× CPU 限频与 390×844 移动视口模拟）下完成；**尚未**进行真实物理手机触屏/温控实测、人类盲测主观评分或系统级 VoiceOver 读屏实测。
