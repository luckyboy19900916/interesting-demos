# 水琴 · 按键模拟 · 唤醒与合奏

[本仓实践与评估](../PRACTICE.md) · [创意交互](../X-BY-USE.md#创意交互) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/water-koto/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

区分涟漪经过花朵和近处主动触发。用六朵花的唤醒状态启动合奏，结束后交还自由演奏。

从 [`main.js#L66`](../../demos/water-koto/main.js#L66) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/water-koto/main.js#L66)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/water-koto/index.html)。

按顺序敲数字键 1 到 6，每次等一朵花响应。出现合奏提示后停止输入，等月亮入睡。

## 本仓验证结果

六朵花的 want 都变为真。出现「接着点，荷花唱歌给月亮听」后，即使不再按键也会进入晚安段落，最终 act 为 free。

## 复跑检查

```sh
cd demos/water-koto
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在两朵花之间轻点水面，检查连锁涟漪是否会误唤醒。再开声音对照每次触发和实际起音。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-audio-soundscape](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-audio-soundscape/SKILL.md)

X 来源与参考　[水琴 · @KanaWorks_AI](https://x.com/KanaWorks_AI/status/2111461426657423588)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
