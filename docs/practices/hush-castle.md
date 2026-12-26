# 嘘，小王子睡着了 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [核心玩法](../X-BY-USE.md#核心玩法) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/hush-castle/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

分段增加怪兽的困意，跨过阈值触发一次哈欠。最后一只另设合唱条件，把三次放塔转为三塔协作。

从 [`main.js#L73`](../../demos/hush-castle/main.js#L73) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/hush-castle/main.js#L73)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/hush-castle/index.html)。

依次点三处塔位，第三只怪兽仍在敲镲时逐个点三座塔。给怪兽们盖好被子，最后点灯。

## 本仓验证结果

前两座塔各让一只怪兽睡着，第三座出现「一座塔不够」。点齐三塔后才提示第三个也睡着了，关灯后故事结束。

两个视口均到达结束状态，末句为「晚安，小怪兽们。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 183,409 → 200,387 → 192,391 → 52,392 → 257,304 → 182,228 → 145,546 → 140,471 → 321,461 → 152,388 → 196,293 |
| 844 × 390 | 525,224 → 525,214 → 528,216 → 467,212 → 566,169 → 512,134 → 457,303 → 447,261 → 555,255 → 449,215 → 523,168 |

## 复跑检查

```sh
cd demos/hush-castle
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

把三塔改成不同点击顺序，检查重复点同一座的计数。开声音比较每次哈欠和乐队减弱的时刻。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-audio-soundscape](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-audio-soundscape/SKILL.md)

X 来源与参考　[单文件程序化微缩塔防 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2122947921708822860) · [单 HTML 中土风塔防 · @sunset_evm](https://x.com/sunset_evm/status/2122338014529503368)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
