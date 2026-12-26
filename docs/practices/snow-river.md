# 独钓寒江雪 · 按键模拟 · 水位复位

[本仓实践与评估](../PRACTICE.md) · [情绪与氛围](../X-BY-USE.md#情绪与氛围) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/snow-river/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把浮标、塞子和水面绑定到同一段涨落过程。低水位既可主动塞回，也能在无人操作时自行复原。

从 [`tide.js#L29`](../../demos/snow-river/tide.js#L29) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/snow-river/tide.js#L29)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/snow-river/index.html)。

按一次空格拉浮标，看到塞子后不再输入。等到江水流走，再等小熊猫继续钓鱼。

## 本仓验证结果

水位从 0 降至 −2.16，回到 0，状态恢复 calm，重新提示「拉一拉红浮标」。无人干预也可以开启下一轮。

## 复跑检查

```sh
cd demos/snow-river
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

对照低水位立刻再按、等待自动回水两种路径。检查回水中连按会不会打断复位。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md)

X 来源与参考　[独钓寒江雪 · @gofelixpy](https://x.com/gofelixpy/status/2130158232320799173)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
