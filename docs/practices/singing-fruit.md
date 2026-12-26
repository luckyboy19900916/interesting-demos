# 一串会唱歌的果子 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [创意交互](../X-BY-USE.md#创意交互) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/singing-fruit/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

按编号单独唤醒三颗果子，随后把水中倒影设为一次独立输入，用最后的细茎把角色带回藤上。

从 [`main.js#L287`](../../demos/singing-fruit/main.js#L287) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/singing-fruit/main.js#L287)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/singing-fruit/index.html)。

点豆豆，按大果子、右边、后面中间的顺序唤醒三颗果子。点倒影所在的水面，再点细茎。

## 本仓验证结果

第三颗响应后出现三颗合唱的字幕。水面操作后才提示山洞亮起，细茎落下，豆豆回到了藤上。声音未采集。

两个视口均到达结束状态，末句为「晚安，会唱歌的果子。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 270,540 → 109,354 → 282,372 → 205,384 → 132,627 → 192,495 |
| 844 × 390 | 470,312 → 343,148 → 492,152 → 426,159 → 394,349 → 410,277 |

## 复跑检查

```sh
cd demos/singing-fruit
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

用有声设备分别单点和连点，听同一颗果子是否重复起音。检查倒影响应是否与水波同步。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-audio-soundscape](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-audio-soundscape/SKILL.md)

X 来源与参考　[红光洞窟 · @threejs](https://x.com/threejs/status/2131325591328854525)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
