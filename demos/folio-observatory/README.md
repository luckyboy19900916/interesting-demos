# 折页观察站（Archival Paper Accordion & Spring Micro-UI）

[本仓实践样板 · 模拟触控与逻辑测试](../../docs/practices/folio-observatory.md)

![折页观察站 实机渲染预览](./preview.jpg)

融合实体纸张质感与弹簧物理的档案折页系统：支持纸张/素面皮肤切换、平滑折页展开、撤销自动滚入视口，以及严格覆盖系统 Reduce Motion 与 14.33:1 纹理纸面高对比度墨色。

- **编号与定位**：`D04 / D06 / D15`（Wave 2 · 精选）
- **技术栈**：弹簧阻尼微交互 · 档案纸折页 · WCAG AAA 对比度
- **许可证**：MIT（本目录源码、原创美术素材与合成音频均为 100% 原创 MIT；若含第三方本地依赖则在 `vendor/LICENSE` 单独保留）

## 来源与署名

- 灵感来源：`ckissi/kinetics`、`kevintngo/looseleaf` 及纸面微交互设计参考；本仓弹簧物理、纸纹桌面、SVG 毛边与无障碍控件均为 100% 原创 MIT。
- 本仓库不包含任何第三方原帖视频、受限角色或原版对照截图；上方 `preview.jpg` 为本实现实机渲染画面。

## 本地运行与测试

在仓库根目录启动本地静态服务（支持 `.mjs` 与 `.splat` MIME）：

```bash
./serve.sh
# 浏览器打开 http://127.0.0.1:8788/demos/folio-observatory/index.html
```

运行自动化自检：

```bash
node demos/folio-observatory/test-logic.mjs
```

## 交互说明

- 点击折页展开/收起 · 切换纸面皮肤 · 支持键盘导航与撤销

## 核心机制与可复用做法

- 纹理纸面上的 14.33:1 AAA 级可读墨色对比度配置
- OS `prefers-reduced-motion` 覆盖与离屏撤销项自动滚入视口

## 实测验收与未证明边界

- **实测结果**：`test-logic.mjs` 全部通过；Live Chrome 桌面/移动与 Reduce Motion 实测 0 报错。
- **未证明边界**：所有验收均在桌面无头/实机 Chrome（含 4× CPU 限频与 390×844 移动视口模拟）下完成；**尚未**进行真实物理手机触屏/温控实测、人类盲测主观评分或系统级 VoiceOver 读屏实测。
