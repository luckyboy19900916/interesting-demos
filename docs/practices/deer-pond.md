# 圆盘里的小池塘 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [创意交互](../X-BY-USE.md#创意交互) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/deer-pond/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

只在剧情就绪时取得当前目标，把画面内坐标按视口的偏移和缩放换成触点。叶子落水前后对应不同目标。

从 [`main.js#L56`](../../demos/deer-pond/main.js#L56) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/deer-pond/main.js#L56)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/deer-pond/index.html)。

跟随提示点水面、雾里的光、圆盘边的叶子。等叶子变成小船再点船，最后点小鹿。

## 本仓验证结果

落水前点的是圆盘边的叶子，落水后需要点池心的小船。随后出现小鱼推船和小鹿低头，最后提示水里冒泡。

两个视口均到达结束状态，末句为「明天早上，再来玩。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 270,349 → 131,429 → 295,272 → 85,333 → 154,446 → 214,385 |
| 844 × 390 | 618,113 → 438,197 → 670,77 → 349,117 → 468,214 → 545,151 |

## 复跑检查

```sh
cd demos/deer-pond
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在叶子飘动时调整窗口大小，复测新旧两处触点。对照圆盘边缘和中心，检查缩放后是否有固定偏移。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[高斯泼溅四组样片 · @pradeepXkapoor](https://x.com/pradeepXkapoor/status/2132203912140562936)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
