# Interesting Demos · 有意思的 Demo

这里收藏已完成独立实现与实机验收的交互、视觉与技术微体验 Demo。所有条目均可离线零构建本地运行，源码、视觉资产与 Web Audio 声景均为 100% 原创 MIT（`saltmarsh-papercraft` 另含本地 Three.js r160 MIT 副本），不包含任何第三方受限素材或原帖截图。

[接手现状与下一步](docs/HANDOFF.md) · [展厅灵感来源](DEMO-SOURCES.md) · [X 上的 AI 案例索引](docs/X-AI-CASES.md)

## 快速启动本地展厅

```bash
./serve.sh
# 默认打开 http://127.0.0.1:8788/index.html（端口被占用时自动顺延）
```

## 已收录并通过验收的 11 个 Demo

| 作品 | 实机预览 | 分组 | 技术栈 | 入口 |
| --- | --- | --- | --- | --- |
| [渡影](./demos/duying-puddle/README.md) (`D01`) | <img src="./demos/duying-puddle/preview.jpg" width="160" alt="渡影"> | Wave 1 · 旗舰 | WebGL2 · 自研水洼反射着色器 · Web Audio | [启动页面](./demos/duying-puddle/index.html) · [说明](./demos/duying-puddle/README.md) |
| [Saltmarsh 纸艺立体书](./demos/saltmarsh-papercraft/README.md) (`D07`) | <img src="./demos/saltmarsh-papercraft/preview.jpg" width="160" alt="Saltmarsh 纸艺立体书"> | Wave 1 · 旗舰 | Three.js r160 (MIT) · 多铰链折纸动画 · Web Audio | [启动页面](./demos/saltmarsh-papercraft/index.html) · [说明](./demos/saltmarsh-papercraft/README.md) |
| [风中像素林](./demos/wind-pixel-forest/README.md) (`D14`) | <img src="./demos/wind-pixel-forest/preview.jpg" width="160" alt="风中像素林"> | Wave 1 · 旗舰 | Canvas 2D 整数像素渲染 · 有向阵风物理 · Web Audio | [启动页面](./demos/wind-pixel-forest/index.html) · [说明](./demos/wind-pixel-forest/README.md) |
| [苔桥守望](./demos/mossbridge-watch/README.md) (`D10`) | <img src="./demos/mossbridge-watch/preview.jpg" width="160" alt="苔桥守望"> | Wave 1 · 旗舰 | 确定性仿真核心 (`sim.mjs`) · 穷举求解器 · Feel Engine | [启动页面](./demos/mossbridge-watch/index.html) · [说明](./demos/mossbridge-watch/README.md) |
| [雾里航路](./demos/fog-harbour/README.md) (`D02`) | <img src="./demos/fog-harbour/preview.jpg" width="160" alt="雾里航路"> | Wave 2 · 精选 | Canvas 2D 海图 · 潮汐通路求解 · Web Audio | [启动页面](./demos/fog-harbour/index.html) · [说明](./demos/fog-harbour/README.md) |
| [穿谷巡检](./demos/canyon-inspection/README.md) (`D03`) | <img src="./demos/canyon-inspection/preview.jpg" width="160" alt="穿谷巡检"> | Wave 2 · 精选 | 透视投影飞行仿真 · 单拇指触控盘 · Web Audio | [启动页面](./demos/canyon-inspection/index.html) · [说明](./demos/canyon-inspection/README.md) |
| [窗边的四个座位](./demos/four-window-seats/README.md) (`D09`) | <img src="./demos/four-window-seats/preview.jpg" width="160" alt="窗边的四个座位"> | Wave 2 · 精选 | 约束逻辑解谜核心 · 拖拽与键盘双控 · Web Audio | [启动页面](./demos/four-window-seats/index.html) · [说明](./demos/four-window-seats/README.md) |
| [候潮 · 岬角观察室](./demos/tide-headland/README.md) (`D08 / D13`) | <img src="./demos/tide-headland/preview.jpg" width="160" alt="候潮 · 岬角观察室"> | Wave 2 · 精选 | 厚涂三联画混合 · 静谧天气叠加 · Web Audio | [启动页面](./demos/tide-headland/index.html) · [说明](./demos/tide-headland/README.md) |
| [林间一瞥](./demos/woodland-glimpse/README.md) (`D05`) | <img src="./demos/woodland-glimpse/preview.jpg" width="160" alt="林间一瞥"> | Wave 2 · 精选 | WebGL2 2D 网格凝视变形 + Canvas 2D 回退 · Web Audio | [启动页面](./demos/woodland-glimpse/index.html) · [说明](./demos/woodland-glimpse/README.md) |
| [折页观察站](./demos/folio-observatory/README.md) (`D04 / D06 / D15`) | <img src="./demos/folio-observatory/preview.jpg" width="160" alt="折页观察站"> | Wave 2 · 精选 | 弹簧阻尼微交互 · 档案纸折页 · WCAG AAA 对比度 | [启动页面](./demos/folio-observatory/index.html) · [说明](./demos/folio-observatory/README.md) |
| [原初点云匣 · 3D Gaussian Splatting](./demos/coastal-cairn-splat/README.md) (`D12`) | <img src="./demos/coastal-cairn-splat/preview.jpg" width="160" alt="原初点云匣 · 3D Gaussian Splatting"> | Wave 2 · 精选 | WebGL2 3DGS 光栅化 · 16,300 合成高斯体 · Python 生成脚本 | [启动页面](./demos/coastal-cairn-splat/index.html) · [说明](./demos/coastal-cairn-splat/README.md) |

## 共享零依赖模块（`shared/`）

- `shared/audio-engine.js`：统一 Web Audio 总线、软限幅、静音与自动解锁。
- `shared/feel-engine.js`：命中顿帧、创伤平方镜头震动、挤压拉伸与 `prefers-reduced-motion` 保护。
- `shared/soundscapes/`：各作品专属程序化拟音与自适应声景。
- 运行共享模块自检：`node shared/verify-shared.mjs`（21/21 断言通过）。

## 统一自检

每个 Demo 目录均附带独立自动化测试或求解器脚本，可在 Node 环境下直接运行；全部 11 个 Demo 均已通过桌面（1280×900）与移动视口（390×844，含 4× CPU 限频）实机 Chrome 验收（0 控制台报错、0 404）。

## 诚实边界与许可说明

- **未证明边界**：自动化实机验收不等同于人类盲测体验；真实物理手机触屏/散热、长时间运行稳定性与系统级读屏（VoiceOver）需后续人工实机体验补充。
- **许可与署名**：本仓库代码与原创资产采用 [MIT License](./LICENSE)。各条目 `README.md` 均明确区分外部灵感来源与本仓原创实现；严禁将未获再分发许可的第三方原版素材或视频提交入库。
