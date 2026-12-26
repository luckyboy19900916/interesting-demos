# Saltmarsh 纸艺立体书（Tactile Three.js Pop-Up Folio）

[本仓技术复评 · 折叠与镜头逻辑测试](../../docs/PRACTICE.md#saltmarsh-papercraft)

![Saltmarsh 纸艺立体书 实机渲染预览](./preview.jpg)

平铺于温暖亚麻桌面上的立体书纸艺湿地：远处纸鹭平伏藏于折痕，行近时随距离从 3° 舒展至 88° 并伴随纸张折痕拟音，支持岸边/近景视角切换与减少动态即时折展模式。

- **编号与定位**：`D07`（Wave 1 · 旗舰）
- **技术栈**：Three.js r160 (MIT) · 多铰链折纸动画 · Web Audio
- **许可证**：MIT（本目录源码、原创美术素材与合成音频均为 100% 原创 MIT；若含第三方本地依赖则在 `vendor/LICENSE` 单独保留）

## 来源与署名

- 灵感来源：`xikhar/papertrails` & `xikhar/papercraft` (MIT) 公开概念；本仓《Saltmarsh 纸艺立体书》场景、冷压纸纹理、铰链折叠逻辑与音频均为 100% 原创 MIT（内含 Three.js r160 MIT 本地副本）。
- 本仓库不包含任何第三方原帖视频、受限角色或原版对照截图；上方 `preview.jpg` 为本实现实机渲染画面。

## 本地运行与测试

在仓库根目录启动本地静态服务（支持 `.mjs` 与 `.splat` MIME）：

```bash
./serve.sh
# 浏览器打开 http://127.0.0.1:8788/demos/saltmarsh-papercraft/index.html
```

运行自动化自检：

```bash
node demos/saltmarsh-papercraft/test-logic.mjs
```

## 交互说明

- WASD / 方向键或点击纸面移动 · `V` 切换岸边/近景视角 · 拖拽微调轨道 · 支持 `?dist=...&view=...` 复现参数

## 核心机制与可复用做法

- 多铰链 YXZ 折纸展开曲线（藏于折痕 -> 空间发现展开 -> 退后平滑收折）
- 冷压纸凹凸贴图 + 实时软阴影 + 四边亚麻桌布构图留白校准
- 严格纸面边界射线检测，点击纸外不误触发位移

## 实测验收与未证明边界

- **实测结果**：28/28 逻辑测试通过；Live Chrome 桌面 60.0 fps / 4× CPU 移动 58.7–60.0 fps；竖屏四边留白 ≥ 21px；0 控制台报错。
- **未证明边界**：所有验收均在桌面无头/实机 Chrome（含 4× CPU 限频与 390×844 移动视口模拟）下完成；**尚未**进行真实物理手机触屏/温控实测、人类盲测主观评分或系统级 VoiceOver 读屏实测。
