# 走进秋天 · 长按模拟 · 跟随状态

[本仓实践与评估](../PRACTICE.md) · [核心玩法](../X-BY-USE.md#核心玩法) · [操作与手感](../X-BY-USE.md#操作与手感) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/autumn-walk/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

前进方向接近等待中的伙伴时，逐步修正朝向。走近后先触发找回颜色，再把伙伴切到跟随队列。

从 [`main.js#L275`](../../demos/autumn-walk/main.js#L275) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/autumn-walk/main.js#L275)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/autumn-walk/index.html)。

按住视口正中央向前走，等红、黄、绿三种颜色依次回来再松开。换成横屏时重新取中心点。

## 本仓验证结果

横竖屏都找到三个伙伴，turn 到 3，三者均为 follow。松手后速度降至 0.001 以下。横屏照搬竖屏坐标时一直转向，未找到第一个伙伴。

## 复跑检查

```sh
cd demos/autumn-walk
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

对比长按中心、轻微偏移和主动转弯，观察引导转向何时干扰玩家。换方向后提示新的前进区域。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md)

X 来源与参考　[可步行油画 · @rewind02](https://x.com/rewind02/status/2121575140307706285)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
