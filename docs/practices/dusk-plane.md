# 飞机眨眨眼 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [情绪与氛围](../X-BY-USE.md#情绪与氛围) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/dusk-plane/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用飞行进度计算飞机经过画面的坐标。近处的路灯和水洼、远处的飞机与父亲分别承担一段等待中的回应。

从 [`main.js#L63`](../../demos/dusk-plane/main.js#L63) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/dusk-plane/main.js#L63)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/dusk-plane/index.html)。

点路灯、跳水洼、叫醒墙头的猫。飞机出现后点它打招呼，再点巷尾的小灯和小桃。

## 本仓验证结果

飞机段收到点按后先出现挥手，接着得到「飞机眨眨灯」。巷尾的灯另需一次输入才揭示爸爸，点小桃后到家。

两个视口均到达结束状态，末句为「晚安，小巷。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 25,144 → 195,696 → 350,491 → 310,173 → 250,480 → 149,556 |
| 844 × 390 | 277,22 → 462,389 → 743,267 → 619,125 → 559,269 → 418,291 |

## 复跑检查

```sh
cd demos/dusk-plane
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

用不同等待时间点击移动中的飞机，对照灯光回应时机。复查窄屏下飞机刚进入和将离开时的可点范围。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[暮色湿街与飞机 · @threejs](https://x.com/threejs/status/2132083257214980548)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
