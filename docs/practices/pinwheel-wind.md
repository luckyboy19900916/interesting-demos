# 风来了 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [情绪与氛围](../X-BY-USE.md#情绪与氛围) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/pinwheel-wind/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

按位置和对象分配风力。剧情把找风的目标从树木移到风车和花朵，最后逐步收住风势。

从 [`main.js#L306`](../../demos/pinwheel-wind/main.js#L306) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/pinwheel-wind/main.js#L306)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/pinwheel-wind/index.html)。

点风车，依次问橡树、松树和白桦树。再举高风车，点花朵，最后摸小刺猬。

## 本仓验证结果

前两棵树之后仍要找风，点白桦树后才提示「风来了」。举高风车后字幕描述加速，入夜转慢，小刺猬睡着。

两个视口均到达结束状态，末句为「晚安，风。明天再来玩。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 207,542 → 103,308 → 337,485 → 285,241 → 181,597 → 264,550 → 181,597 |
| 844 × 390 | 431,311 → 347,121 → 537,265 → 495,66 → 410,355 → 478,317 → 410,355 |

## 复跑检查

```sh
cd demos/pinwheel-wind
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

录下同一阵风经过树冠、风车和花瓣的相对时刻。复核停风后是否仍有过快的叶片运动。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md)

X 来源与参考　[像素树整像素风动画 · @vikingmute](https://x.com/vikingmute/status/2121584360247988409)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
