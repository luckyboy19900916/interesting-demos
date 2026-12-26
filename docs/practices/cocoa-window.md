# 对面也有一颗心 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [交互动效](../X-BY-USE.md#交互动效) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/cocoa-window/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用步骤和本段已经过的时间共同控制窗上画心。跨过提示边界时把剩余时间带到下一段，减少低帧率下额外的停顿。

从 [`main.js#L80`](../../demos/cocoa-window/main.js#L80) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/cocoa-window/main.js#L80)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/cocoa-window/index.html)。

等玻璃起雾，按提示分别画出两个弯，再点路灯和对面的窗。最后点心尖敲玻璃。

## 本仓验证结果

两个弯分别收到点按，第二个弯之后才出现「一颗心，画好啦」。心尖处的敲击得到两下回应，最后大心里亮出小心。

两个视口均到达结束状态，末句为「晚安，窗那边的朋友。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 183,696 → 219,382 → 325,380 → 100,172 → 271,395 → 271,462 |
| 844 × 390 | 297,320 → 443,151 → 556,148 → 203,61 → 499,164 → 499,235 |

## 复跑检查

```sh
cd demos/cocoa-window
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

对比连续小步和单次跨越提示时间的大步推进，检查是否丢了某一笔。再测试用手指连续描画时的反馈。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[窗前热可可 · @okno_studio](https://x.com/okno_studio/status/2132098641103831457)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
