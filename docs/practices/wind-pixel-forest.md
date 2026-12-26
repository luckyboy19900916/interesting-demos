# 风中像素林 · 按键模拟与阵风测试

[本仓实践与评估](../PRACTICE.md) · [情绪与氛围](../X-BY-USE.md#情绪与氛围) · [光影与特效](../X-BY-USE.md#光影与特效) · [作品说明与许可](../../demos/wind-pixel-forest/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

新风向加入正在运行的阵风队列，最多同时保留四阵风。暂停时停住模拟时间，重置时一起清掉风和落叶。

从 [`app.js#L42`](../../demos/wind-pixel-forest/app.js#L42) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/wind-pixel-forest/app.js#L42)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/wind-pixel-forest/index.html)。

按 →，紧接着按 ←。按空格暂停，观察模拟时间，再按 R 重置。

## 本仓验证结果

竖屏阶段从 east-entering 切到 west-entering。空格后时间停在 0.36 秒，R 后为 0，状态为 calm，阵风队列与落叶数量均归零。

## 复跑检查

```sh
cd demos/wind-pixel-forest
node verify-d14.mjs
node verify-d14-app.mjs
```

8 组共 88,689 次断言通过，另通过应用层输入、镜头、暂停和减少动态效果等检查。

## 改进方向

把换向次数增加到五次，观察最早的风被移除时有没有跳帧。用真机分别测减少动态效果和普通模式的帧耗。

关联 agent-skills　[atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [web-game-perf-mobile-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/web-game-perf-mobile-opt/SKILL.md)

X 来源与参考　[像素树整像素风动画 · @vikingmute](https://x.com/vikingmute/status/2121584360247988409) · [像素树的风 · @asynkimo](https://x.com/asynkimo/status/2121230694860890582)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
