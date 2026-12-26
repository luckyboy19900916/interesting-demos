# 等末班车 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [情绪与氛围](../X-BY-USE.md#情绪与氛围) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/last-bus/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

每次跳跃都从角色当前位置过渡到下一落点，按落点留脚印。把等车时的互动和重逢后的共同移动分开。

从 [`main.js#L59`](../../demos/last-bus/main.js#L59) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/last-bus/main.js#L59)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/last-bus/index.html)。

点灯笼取暖，点雪花。看到车灯后举灯，等门开再点妈妈，最后点小路回家。

## 本仓验证结果

举灯后先出现停车、开门，再出现妈妈。拥抱后还能触发回家段，末尾先后提到大脚印和小脚印。

两个视口均到达结束状态，末句为「晚安。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 246,430 → 179,348 → 238,466 → 160,376 → 27,536 |
| 844 × 390 | 457,224 → 414,163 → 499,235 → 399,184 → 313,301 |

## 复跑检查

```sh
cd demos/last-bus
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在车灯刚出现时提前点灯笼，检查是否需要重复操作。核对两串脚印起点是否分别贴合落脚位置。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md)

X 来源与参考　[八色像素氛围参考 · @AnasAbdin](https://x.com/AnasAbdin/status/2128938591954882827)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
