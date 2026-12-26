# 小狗陪我回家 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [角色与动画](../X-BY-USE.md#角色与动画) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/walk-home/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把封面、等待和移动分成独立阶段，只有前两者接收前进指令。用石头上的逐次跳跃协调小禾和小狗的行程。

从 [`main.js#L68`](../../demos/walk-home/main.js#L68) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/walk-home/main.js#L68)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/walk-home/index.html)。

跟小狗出发，依次点三块石头。上岸后点蒲公英，等家里的灯亮起再敲门。

## 本仓验证结果

三次点石头分别得到一、二、三的起跳提示，上岸自动衔接。点蒲公英后转向家门，敲门后出现妈妈与到家的字幕。

两个视口均到达结束状态，末句为「晚安，小禾。晚安，豆包。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 257,467 → 105,446 → 198,445 → 288,446 → 305,661 → 282,408 |
| 844 × 390 | 455,264 → 243,268 → 421,268 → 601,268 → 733,321 → 610,182 |

## 复跑检查

```sh
cd demos/walk-home
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

分别在起跳前和落地前追加一次点按，确认不会跨过石头。逐帧核对小狗与孩子的落脚点和水纹起点。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md)

X 来源与参考　[Getting There 绘本 · @Rubzem](https://x.com/Rubzem/status/2127489547328233732) · [Getting There 互动绘本游戏 · @8x8x8_x](https://x.com/8x8x8_x/status/2129486005183074763)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
