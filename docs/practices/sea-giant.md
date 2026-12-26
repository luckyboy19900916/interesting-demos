# 海上的大个子 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [角色与动画](../X-BY-USE.md#角色与动画) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/sea-giant/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把木桩和巨人的手都作为跳跃落点，登手时单独处理承托关系。通过送光、指路和归还角色完成往返。

从 [`main.js#L501`](../../demos/sea-giant/main.js#L501) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/sea-giant/main.js#L501)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/sea-giant/index.html)。

点四根木桩逐次跳过去。点巨人的心，再点手掌跳上去。给小船照路，点乌云让月亮出来。

## 本仓验证结果

四次木桩输入后才提示送光。登手和点船后出现「小船回来了」，拨开乌云后小孩自动被送回木桩并跳回来。

两个视口均到达结束状态，末句为「他睡着了，心里的光一直亮着。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 84,539 → 204,545 → 110,494 → 184,503 → 218,363 → 158,555 → 142,417 → 139,174 |
| 844 × 390 | 338,309 → 420,317 → 367,285 → 420,293 → 454,198 → 408,311 → 350,227 → 425,29 |

## 复跑检查

```sh
cd demos/sea-giant
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

慢放登手、抬手、落桩三段，检查人物脚底能否持续贴合移动的手掌。另测点远处木桩会否跳步。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md)

X 来源与参考　[Tidebreaker 分阶段做游戏 · @chongdashu](https://x.com/chongdashu/status/2109452512160039063)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
