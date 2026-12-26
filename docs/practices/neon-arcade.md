# 星光游戏厅 · 点按与按键模拟 · 滑落重试

[本仓实践与评估](../PRACTICE.md) · [核心玩法](../X-BY-USE.md#核心玩法) · [操作与手感](../X-BY-USE.md#操作与手感) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/neon-arcade/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把瞄准、下爪和交付拆开。抓章鱼前主动设置一次滑落，失败后继续等同一件玩具，保留原来的顾客。

从 [`main.js#L54`](../../demos/neon-arcade/main.js#L54) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/neon-arcade/main.js#L54)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/neon-arcade/index.html)。

对准星星点一下，按空格下爪。轮到章鱼时照做，滑落后重新瞄准再抓，接着取恐龙并继续到收店。

## 本仓验证结果

三件玩具用了四次下爪。星星一次成功，章鱼第一次滑落，第二次抓到。恐龙交付后进入小猫段落。

## 复跑检查

```sh
cd demos/neon-arcade
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

对比偏离目标和剧情滑落的提示。请第一次玩的用户判断是否应调整位置，观察能否自行重试。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md)

X 来源与参考　[雨夜东京街机四模型实验 · @teddyaisi](https://x.com/teddyaisi/status/2130089981582700990)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
