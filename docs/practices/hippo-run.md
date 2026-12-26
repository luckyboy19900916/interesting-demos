# 太阳，等等我 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [角色与动画](../X-BY-USE.md#角色与动画) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/hippo-run/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把普通跳和远跳共用同一段起落进度，远跳临时提高跑速并延长腾空时间。接伙伴和冲刺由独立提示触发。

从 [`main.js#L65`](../../demos/hippo-run/main.js#L65) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/hippo-run/main.js#L65)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/hippo-run/index.html)。

点小河马起跳，再跳过障碍。带上小鸭和青蛙，按三次加速提示点按，到海边后告别太阳、点第一颗星。

## 本仓验证结果

两次跳跃后可以依次带上两个伙伴。三次加速提示结束才出现「跑到了大海边」，点星星后小河马打哈欠入睡。

两个视口均到达结束状态，末句为「晚安，小河马。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 236,399 → 229,393 → 338,558 → 338,554 → 219,378 → 232,394 → 233,395 → 187,280 → 100,81 |
| 844 × 390 | 531,173 → 525,167 → 713,311 → 710,306 → 531,171 → 526,160 → 525,157 → 452,134 → 241,41 |

## 复跑检查

```sh
cd demos/hippo-run
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

逐帧比较普通跳和远跳落地时伙伴的相对位置。另试腾空中连点，确认不会提前消费下一次跳跃。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md)

X 来源与参考　[河马跑步循环三模型对照 · @jony_palino](https://x.com/jony_palino/status/2110456897077702969)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
