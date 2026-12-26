# 鸟妈妈回家 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [场景与世界](../X-BY-USE.md#场景与世界) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/beech-nest/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用雏鸟编号定位每次喂食目标，让归巢、依次喂食和展翅遮盖共用一组鸟巢位置。

从 [`main.js#L344`](../../demos/beech-nest/main.js#L344) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/beech-nest/main.js#L344)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/beech-nest/index.html)。

点鸟窝和太阳，点飞来的鸟妈妈，按光圈逐个喂三只雏鸟，天黑后再点妈妈。

## 本仓验证结果

鸟妈妈带回三条虫。喂食连续出现三次「啊呜」，最后一次后才提示大家吃饱。天黑时可以继续到盖翅膀的段落。

两个视口均到达结束状态，末句为「萤火虫亮起来了。晚安，小鸟。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 247,515 → 285,352 → 299,409 → 226,508 → 244,501 → 263,504 → 206,499 |
| 844 × 390 | 463,235 → 494,109 → 504,155 → 447,229 → 460,224 → 475,226 → 432,223 |

## 复跑检查

```sh
cd demos/beech-nest
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

先点另一只雏鸟，再反复点已喂过的那只。检查选择顺序是否真能由玩家决定，以及喙和食物有无错位。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md)

X 来源与参考　[榉林 · @threejs](https://x.com/threejs/status/2128478520854896650)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
