# 星星隧道 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [镜头与运镜](../X-BY-USE.md#镜头与运镜) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/star-tunnel/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

按隧道中的目标位置和速度上限控制巡航，把开门、收集和开灯放在不同的行程节点。

从 [`main.js#L386`](../../demos/star-tunnel/main.js#L386) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/star-tunnel/main.js#L386)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/star-tunnel/index.html)。

点小熊发动飞船，点门灯。连续收下三颗星星糖，带上小机器人，点小熊打开大灯，最后点家里的窗。

## 本仓验证结果

收集提示逐次推进到第三颗。接上机器人后还需单独开灯，接着提示隧道亮起、抵达出口，结尾交代三颗糖的去向。

两个视口均到达结束状态，末句为「晚安，小熊。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 153,518 → 181,420 → 89,371 → 276,468 → 186,333 → 269,393 → 175,525 → 170,420 |
| 844 × 390 | 371,281 → 416,214 → 345,177 → 485,249 → 418,149 → 480,193 → 388,286 → 403,220 |

## 复跑检查

```sh
cd demos/star-tunnel
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

分别以低帧率和正常速度穿过门口，确认收集目标不会越过视野。比较进出隧道时相机的加减速。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[Keraunos 作者工序说明 · @yugen_matuni](https://x.com/yugen_matuni/status/2120121332700705203) · [Keraunos · @yugen_matuni](https://x.com/yugen_matuni/status/2120109639803265059)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
