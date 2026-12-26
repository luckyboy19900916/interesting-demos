# 林间一瞥（2D Mesh Gaze-Warp Twilight Owl）

[本仓技术复评 · 角色网格逻辑测试](../../docs/PRACTICE.md#woodland-glimpse)

![林间一瞥 实机渲染预览](./preview.jpg)

暮色林间伫立的猫头鹰肖像：随指针或触控凝视位置产生柔和的 2D 网格视差变形与呼吸微动，萤火灯笼在林间缓游，提供 WebGL2 主路径与 Canvas 2D 等价回退。

- **编号与定位**：`D05`（Wave 2 · 精选）
- **技术栈**：WebGL2 2D 网格凝视变形 + Canvas 2D 回退 · Web Audio
- **许可证**：MIT（本目录源码、原创美术素材与合成音频均为 100% 原创 MIT；若含第三方本地依赖则在 `vendor/LICENSE` 单独保留）

## 来源与署名

- 灵感来源：`shinshin86/mesh-avatar-studio` 2D 网格凝视思路；本仓未使用任何受限角色素材（严禁包含 Miko），猫头鹰与林间背景、着色器与回退路径均为 100% 原创 MIT。
- 本仓库不包含任何第三方原帖视频、受限角色或原版对照截图；上方 `preview.jpg` 为本实现实机渲染画面。

## 本地运行与测试

在仓库根目录启动本地静态服务（支持 `.mjs` 与 `.splat` MIME）：

```bash
./serve.sh
# 浏览器打开 http://127.0.0.1:8788/demos/woodland-glimpse/index.html
```

运行自动化自检：

```bash
node demos/woodland-glimpse/test-logic.mjs
```

## 交互说明

- 移动指针或触控引导猫头鹰凝视 · 支持减少动态与 WebGL/Canvas2D 路径切换

## 核心机制与可复用做法

- GLSL ES 3.00 严格类型可移植 `smoothstep` 网格形变着色器
- WebGL2 不可用时的 Canvas 2D 视觉等价降级

## 实测验收与未证明边界

- **实测结果**：`test-logic.mjs` 全部通过；WebGL2 与 Canvas 2D 双路径实测 0 报错。
- **未证明边界**：所有验收均在桌面无头/实机 Chrome（含 4× CPU 限频与 390×844 移动视口模拟）下完成；**尚未**进行真实物理手机触屏/温控实测、人类盲测主观评分或系统级 VoiceOver 读屏实测。
