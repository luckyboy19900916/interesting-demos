# 石头巨人睡着了 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [核心玩法](../X-BY-USE.md#核心玩法) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/stone-giant/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

每次从仍藏着的齿轮生成可选目标，找到后移出集合。全部找回才开放金钥匙，把寻找和启动分成两步。

从 [`main.js#L57`](../../demos/stone-giant/main.js#L57) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/stone-giant/main.js#L57)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/stone-giant/index.html)。

点小女孩，按提示找齿轮。点花苞、挠痒让巨人打喷嚏，再分三次点金钥匙，最后点鼻子和花苞。

## 本仓验证结果

找回三枚齿轮时巨人仍睡着。第三次转动钥匙后才出现醒来和送花的对白，两个阶段可以从字幕区分。

两个视口均到达结束状态，末句为「“谢谢你，帮我上发条。”」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 265,370 → 112,532 → 68,354 → 85,358 → 104,363 → 172,137 → 180,416 → 179,416 → 179,416 → 179,299 → 179,299 → 179,298 → 172,377 → 144,581 |
| 844 × 390 | 625,233 → 491,375 → 447,208 → 466,216 → 484,224 → 542,8 → 550,274 → 550,274 → 549,274 → 550,172 → 550,171 → 550,170 → 544,238 → 427,340 |

## 复跑检查

```sh
cd demos/stone-giant
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

把藏点倒序找一遍，再回点已找到的位置。检查提示能否切到剩余齿轮，计数能否保持不变。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md)

X 来源与参考　[林中机械遗迹 · @threejs](https://x.com/threejs/status/2131163819645026652)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
