# 折页观察站 · 动画被打断后，哪一行应该展开？

[本仓实践与评估](../PRACTICE.md) · [App 开发 / 交互动效](../X-BY-USE.md#交互动效) · [作品说明与许可](../../demos/folio-observatory/README.md)

**本仓实测通过这组操作。** 快速反向点击后，展开状态和可见内容一致。手指从标题滑过可以滚动页面。移除再撤销，原来的行、展开状态和键盘焦点都能找回来。作品已下架，代码仍适合做列表交互参考。

2026-12-26 · `8adea54` · Chrome 模拟触控 390 × 844 · 未在实体手机或系统读屏中复核。

## 怎么复现

在仓库根目录运行 `./serve.sh`，打开服务地址下的 [demos/folio-observatory/](../../demos/folio-observatory/index.html)。保留「轻回弹」和「相邻交接」。各行可从刷新后的初始状态单独测试。

| 操作 | 观察点 | 本次结果 |
| --- | --- | --- |
| 快速连点第二行「海边纸瓦」三次 | 最后一次点击决定展开状态 | 展开，详情高度 90 CSS px，动画结束后运行中的弹簧数为 0 |
| 从标题向上滑动约 170 CSS px | 滚动手势不应触发折页 | 页面滚动，原本关闭的条目仍关闭 |
| 打开系统「减少动态效果」后点标题 | 立即到达最终状态 | 展开状态与可见内容一致，没有残留动画 |
| 展开「海边纸瓦」后移除它，再点「撤销移除」 | 删除时移焦，撤销时回到原处 | 焦点先到「午前薄霜」，撤销后回到「海边纸瓦」的移除按钮，第二行仍展开 |

<img src="images/folio-undo.jpg" alt="撤销后海边纸瓦回到第二行，现场补记仍展开" width="285">

截图展示顺序和展开状态。焦点用 `document.activeElement` 检查，动画是否结束看 `document.body.dataset.runningSprings`。90 px 是本视口的测量值，换字号后应比较内容高度。

## 哪段实现值得复用

- [d04-logic.mjs](../../demos/folio-observatory/d04-logic.mjs) 的 `setSpringTarget` 切换目标时保留当前高度和速度。减弱动效时直接落在目标高度。
- [main.js](../../demos/folio-observatory/main.js) 的 `removeNote` 在退出动画前移交焦点。撤销时取消退出任务，按原顺序插回节点，再恢复展开和焦点。
- 从仓库根目录运行 `node demos/folio-observatory/test-logic.mjs`。本次 [9 项测试](../../demos/folio-observatory/test-logic.mjs) 通过，包括间隔 60 ms 的三连点、动画中途减弱动效和 24 种删除顺序。浏览器里的滚动取消另测。

## 下次怎么评

真机开启读屏后，从第一行和最后一行分别删除，听是否只播报一次，再撤销并核对焦点。页面跳转与返回位置恢复仍需独立案例。

用 [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) 检查反转过程和最终状态，用 [ui-draft-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/ui-draft-pipeline/SKILL.md) 复核纸面控件的层次与焦点可读性。[X 微交互动效合集](https://x.com/guanmo_ai/status/2125922208421978615) 只作设计参考。
