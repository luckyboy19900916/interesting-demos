# 窗边的四个座位（Ghibli Tearoom Logic Puzzle）

[本仓技术复评 · 排列穷举与撤销测试](../../docs/PRACTICE.md#four-window-seats)

![窗边的四个座位 实机渲染预览](./preview.jpg)

暖光茶室窗边的逻辑入座谜题：根据线索将三位小客（苔、沙丘、回声）安排到合适窗座，支持拖拽与键盘无障碍操作、防误拖保护与即时线索校验。

- **编号与定位**：`D09`（Wave 2 · 精选）
- **技术栈**：约束逻辑解谜核心 · 拖拽与键盘双控 · Web Audio
- **许可证**：MIT（本目录源码、原创美术素材与合成音频均为 100% 原创 MIT；若含第三方本地依赖则在 `vendor/LICENSE` 单独保留）

## 来源与署名

- 灵感来源：Catomino 逻辑排座谜题机制启发；本仓茶室背景、三只原创角色插画、谜题求解器与音效为 100% 原创 MIT。
- 本仓库不包含任何第三方原帖视频、受限角色或原版对照截图；上方 `preview.jpg` 为本实现实机渲染画面。

## 本地运行与测试

在仓库根目录启动本地静态服务（支持 `.mjs` 与 `.splat` MIME）：

```bash
./serve.sh
# 浏览器打开 http://127.0.0.1:8788/demos/four-window-seats/index.html
```

运行自动化自检：

```bash
node demos/four-window-seats/test-d09.mjs && node demos/four-window-seats/solver.mjs
```

## 交互说明

- 拖拽角色入座，或使用键盘选中角色后按座位键落座 · 支持撤销与重置

## 核心机制与可复用做法

- 拖放失效回弹、拖拽中键盘锁防冲突、非驱逐安全落座保护
- 独立 `solver.mjs` 验证唯一解与无死局

## 实测验收与未证明边界

- **实测结果**：`test-d09.mjs` 与 `solver.mjs` 全部通过；Live Chrome 桌面/移动 0 报错。
- **未证明边界**：所有验收均在桌面无头/实机 Chrome（含 4× CPU 限频与 390×844 移动视口模拟）下完成；**尚未**进行真实物理手机触屏/温控实测、人类盲测主观评分或系统级 VoiceOver 读屏实测。
