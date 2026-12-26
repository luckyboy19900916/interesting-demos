# 五桶蜂蜜 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [核心玩法](../X-BY-USE.md#核心玩法) · [关卡与成长](../X-BY-USE.md#关卡与成长) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/honey-path/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

围绕五只桶逐步改变操作。先找静止目标，再停住滚桶和摇树，最后按已经收集的桶逐一计数。

从 [`main.js#L70`](../../demos/honey-path/main.js#L70) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/honey-path/main.js#L70)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/honey-path/index.html)。

点小熊让桶滚散，依次寻找路边和草丛的线索。连续点滚桶和树，最后按提示把桶逐个堆起来。

## 本仓验证结果

停滚桶和摇树各用了三次点按。堆叠阶段收到五次输入后才提示「五桶蜂蜜，一桶也不少」，五位朋友一起分享。

两个视口均到达结束状态，末句为「五个好朋友，一起吃蜂蜜。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 149,518 → 296,560 → 70,470 → 294,441 → 43,407 → 34,406 → 82,410 → 82,283 → 82,296 → 82,308 → 324,546 → 117,522 → 260,496 → 155,487 → 203,500 |
| 844 × 390 | 389,281 → 492,308 → 341,245 → 489,224 → 320,204 → 314,204 → 346,206 → 345,90 → 346,99 → 346,108 → 515,297 → 367,279 → 468,260 → 394,253 → 428,263 |

## 复跑检查

```sh
cd demos/honey-path
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

对已收回的桶重复点按，检查计数是否重复增加。比较滚动速度不同的情况下提示是否跟得上目标。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md)

X 来源与参考　[林径厚涂场景 · @Zedumoff](https://x.com/Zedumoff/status/2130302833106784451)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
