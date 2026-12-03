# D05《林间一瞥》

从仓库根目录的本地静态服务器访问 `/demos/d05/index.html`。无构建步骤、无 CDN、无摄像头权限；素材与共享模块均使用相对路径。

## 使用

- 点击或键盘聚焦灯笼：锁定目光。悬停另一盏灯可临时预览。
- 回正 / R / Home：回到中心并解锁；之后在森林内移动鼠标可引导目光。
- M：原地切换局部网格 / 整体平移，保留当前注视角度。
- 空格（焦点不在按钮上时）/ 眨眼：手动眨眼。
- 右上角：声音、减少动态、重置。声音默认关闭。

## 自动化

运行 `node --test test-logic.mjs`。18 项测试覆盖实测坐标、刚体平移、脚爪零位移、面部相对头缘视差、耳簇、呼吸、颈部连续性、所有极端姿态下的 1152 个三角形面积、弹簧、眨眼、查询参数与响应式布局。

`window.__D05__` 提供 `getState()`、`selectTarget(name)`、`setMode(mode)`、`triggerBlink()`、`setStaticPose({ target, mode, blink })`、`reset()`。`data-ready="true"` 在第一帧绘制完成后写入。

确定性截图入口（固定灯光、呼吸、灯笼与萤火虫时间，并屏蔽指针干扰）：

- `?target=left&mode=mesh&still=1`
- `?target=left&mode=flat&still=1`
- `?target=center&blink=1&still=1`
- `?target=up&mode=mesh&still=1`
- `?target=down&reducedMotion=1&still=1`

## 验证记录与限制

- Node 测试通过；主模块与纯逻辑模块语法检查通过。
- 布局数学检查覆盖 1280×900、390×844、768×1024、844×390；390px 下猫头鹰实际不透明轮廓约占宽度 61%。
- 625 个顶点使用预计算几何权重和复用的 Float32Array。独立 Node 热身采样约 0.016–0.037 ms/帧，但测试进程中的读数明显波动，不能视为浏览器性能保证。
- 本次环境未能启动浏览器验收（浏览器访问主机不可用，独立 Chrome 启动退出），因此没有宣称完成截图、GPU 着色器编译或 4× CPU 节流下的 60fps 验证。
- WebGL2 为主路径；不支持时使用 Canvas2D 三角纹理回退，保留变形、闭眼、灯笼和控制。软件回退不包含 GPU 虹膜追踪效果，也不承诺 60fps。

待在浏览器确认：上述五种姿态在桌面与手机视口的构图、完全闭眼遮挡、灯笼焦点环、M/Space/R/Home、音效开启、减少动态、WebGL 上下文恢复，以及 DevTools 4× CPU 节流帧率。运行时性能采样可从 `getState().performance` 读取；它只计 CPU 提交时间，不计 GPU 完成时间。
