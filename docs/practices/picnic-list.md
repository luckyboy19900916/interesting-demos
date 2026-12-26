# 星期六去野餐 · 点气球为什么勾上了冰淇淋？

[本仓实践与评估](../PRACTICE.md) · [App 开发 / UI 视觉设计](../X-BY-USE.md#ui-视觉设计) · [数据与信息展示](../X-BY-USE.md#数据与信息展示) · [作品说明与许可](../../demos/picnic-list/README.md)

**已复现相邻行误触，尚未修复。** 作品仍在展厅。作为绘本，跟着光圈可以推进故事。若要复用为清单控件，应先让手指点到的行与发生变化的行一致。

2026-12-26 · `8adea54` · Chrome 模拟触控 390 × 780 · 坐标以视口左上角为原点，单位为 CSS px。

## 怎么复现

在仓库根目录运行 `./serve.sh`，打开 [demos/picnic-list/](../../demos/picnic-list/index.html)。点一下开始，等提示「点点冰淇淋，给它打个勾」和蓝色光圈出现。每次从刷新页面开始，不带自动播放参数。

| 操作 | 预期 | 本次观察 |
| --- | --- | --- |
| 确认初始状态 | 两个空框 | 樱桃和小蛋糕已选，进度 2/4 |
| 只点第四行气球方框中心约 (33, 265) | 按故事顺序保留当前提示，不替用户勾上一行 | 第三行冰淇淋被勾上，气球仍空，进度 3/4 |
| 重新开始，点第三行冰淇淋中心约 (33, 236) | 勾选冰淇淋 | 冰淇淋被勾上，进度 3/4 |

| 触摸前，光圈在第三行 | 点第四行后，第三行被勾选 |
| --- | --- |
| <img src="images/picnic-before.jpg" alt="清单第三和第四行均未勾选，进度 2/4" width="255"> | <img src="images/picnic-balloon.jpg" alt="冰淇淋被勾上，气球仍为空，进度 3/4" width="255"> |

## 从代码解释结果

[main.js](../../demos/picnic-list/main.js) 的 `box_` 给出行中心。故事先等待 `press(() => box_(2))`，然后执行 `check(2)`。`tap` 只比较当前目标和当前允许的备选项，气球尚未成为候选项。

本视口里判定半径为 `max(44, 390 × 0.12) = 46.8`，两行中心只相距约 29 px。点下一行也落在当前目标半径内。用键盘、自动播放或只点光圈都容易漏掉这个问题。

另用 DOM 模拟复跑三组触点，每次重新启动同一故事。在提示出现后，`window.__WALK__.goal` 为 `[33, 236]`。读取 `window.__WALK__.S.items.map(item => item.on)`，点 (33, 236) 和 (33, 265) 都得到 `[true, true, true, false]`。同一高度移到右侧空白 (120, 265) 时仍是 `[true, true, false, false]`，可把问题缩小到目标附近的命中范围。

从仓库根目录运行 `node demos/picnic-list/verify.mjs`。[4 项自检](../../demos/picnic-list/verify.mjs) 分别检查模块路径、外部请求、字体和许可，均通过。它们没有触摸相邻行。

## 下次怎么评

优先保留孩子容易点中的宽度，竖向按行中线划分。点未轮到的选项时可再次提示当前目标。修改后对照目标中心、相邻中心、两行之间和卡片空白处，检查勾选行与进度是否同时正确。横屏和真机需要重新量位置，儿童实际使用的容错需求尚未观察。

用 [interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) 设计故事引导，用 [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) 固定触摸前后的可见状态。[X 上的 Looseleaf 介绍](https://x.com/ricouii/status/2117169896379551936) 是视觉与组件来源，误触来自本仓故事的命中逻辑。
