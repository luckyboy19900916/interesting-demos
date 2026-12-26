# 红叶找春天 · 自动行走 · 竖屏补用方向键

[本仓实践与评估](../PRACTICE.md) · [场景与世界](../X-BY-USE.md#场景与世界) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/red-leaf-spring/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用角色与雪丛的距离判断是否找到动物。每次移除已找到的目标，三个目标都找齐后才进入下一章。

从 [`story/chapters.js#L65`](../../demos/red-leaf-spring/story/chapters.js#L65) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/red-leaf-spring/story/chapters.js#L65)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/red-leaf-spring/index.html)。

在页面地址后加 ?auto=1&mute=1，点开始。分别在竖屏和横屏跟随红叶。竖屏到雪人处若停止前进，用方向键向左上方靠近第三处雪丛，找到小鹿后松开。

## 本仓验证结果

横屏自动走完四章。竖屏两次停在雪人附近。复测时角色约在 (80.29, 9.21)，距第三处雪丛 (79.3, 7.3) 约 2.16，超过 0.85 的触发半径。方向键辅助走近后找到小鹿，最终提示再听一遍。

## 复跑检查

```sh
cd demos/red-leaf-spring
node verify.mjs
```

5 项自检通过，覆盖模块、资源、章节与地块、字体和许可。

## 改进方向

对比竖屏自动行走和纯触控的落点，检查雪人旁的可行走区域与屏幕投影。修正后在不借助方向键的情况下重走四章。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[Papertrails 纸艺世界 · @xikhar](https://x.com/xikhar/status/2122682962647122403)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
