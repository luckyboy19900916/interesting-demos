# 借一点火 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [场景与世界](../X-BY-USE.md#场景与世界) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/ember-town/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把建筑按传火路线排列。从上一栋传到下一栋，火种抵达后再点亮目的地，让一次输入带动多处变化。

从 [`main.js#L55`](../../demos/ember-town/main.js#L55) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/ember-town/main.js#L55)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/ember-town/index.html)。

点岩浆取火，给两边的房子送火，再点广场篝火和山坡钟楼，最后把剩下的火还给火山。

## 本仓验证结果

给房子送火后出现逐户传递提示，点篝火后提示路灯跟着亮。钟响才宣告全镇亮起，最后仍可把火还回去。

两个视口均到达结束状态，末句为「晚安，火山小镇。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 234,403 → 188,322 → 204,321 → 191,312 → 195,315 → 193,316 |
| 844 × 390 | 586,208 → 550,138 → 563,136 → 552,131 → 555,128 → 554,134 |

## 复跑检查

```sh
cd demos/ember-town
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在传递途中重复点目的地，检查会不会重复点亮或跳过一栋。再核对远处钟楼在竖屏是否容易辨认。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md)

X 来源与参考　[Ember Forge 昼夜灯光 · @danjan_design](https://x.com/danjan_design/status/2130085195126898774)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
