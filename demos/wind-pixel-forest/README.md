# 风中像素林（Directional Gust Pixel Woodland）

![风中像素林 实机渲染预览](./preview.jpg)

纯手工像素美术与有向阵风物理场结合的林间空地：阵风自西/东掠过时，远景林冠、桦树、橡树、云杉与前景灌木按风场相位差逐层摇曳，落叶随涡旋漂移。

- **编号与定位**：`D14`（Wave 1 · 旗舰）
- **技术栈**：Canvas 2D 整数像素渲染 · 有向阵风物理 · Web Audio
- **许可证**：MIT（本目录源码、原创美术素材与合成音频均为 100% 原创 MIT；若含第三方本地依赖则在 `vendor/LICENSE` 单独保留）

## 来源与署名

- 灵感来源：SpriteCook 像素风摇曳教程思路与公开像素林演示；本仓全部像素图层、风场耦合算法与音频为 100% 原创 MIT。
- 本仓库不包含任何第三方原帖视频、受限角色或原版对照截图；上方 `preview.jpg` 为本实现实机渲染画面。

## 本地运行与测试

在仓库根目录启动本地静态服务（支持 `.mjs` 与 `.splat` MIME）：

```bash
./serve.sh
# 浏览器打开 http://127.0.0.1:8788/demos/wind-pixel-forest/index.html
```

运行自动化自检：

```bash
node demos/wind-pixel-forest/verify-d14.mjs && node demos/wind-pixel-forest/verify-d14-app.mjs
```

## 交互说明

- 滑块或键盘调节风向与阵风强度 · 点击林间触发局部阵风脉冲 · `R` 重置风场

## 核心机制与可复用做法

- 多树种分层剪切/弯曲的整数像素无模糊渲染管线
- 风速梯度驱动的落叶粒子与树冠相位延迟传播模型
- 无抗锯齿像素资产的无损 PNG 管线（严禁 JPEG 压缩像素图）

## 实测验收与未证明边界

- **实测结果**：`verify-d14.mjs` 与 `verify-d14-app.mjs` 全部通过；Live Chrome 桌面/移动流畅渲染；0 控制台报错。
- **未证明边界**：所有验收均在桌面无头/实机 Chrome（含 4× CPU 限频与 390×844 移动视口模拟）下完成；**尚未**进行真实物理手机触屏/温控实测、人类盲测主观评分或系统级 VoiceOver 读屏实测。
