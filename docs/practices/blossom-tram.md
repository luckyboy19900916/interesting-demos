# 开进花树的电车 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [镜头与运镜](../X-BY-USE.md#镜头与运镜) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/blossom-tram/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

以车灯和狐狸身体的世界坐标作为交互目标。黄昏后分段点亮车窗，再切近景让玩家最后一次触摸狐狸。

从 [`main.js#L242`](../../demos/blossom-tram/main.js#L242) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/blossom-tram/main.js#L242)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/blossom-tram/index.html)。

响铃、摇花树，点醒狐狸后点小溪。等太阳落下再点车灯，按新位置点狐狸说晚安。

## 本仓验证结果

摇树后狐狸醒来，点溪流后提示小鱼跃起。等到点灯后才出现车窗逐格亮起的字幕，近景下最后一次点按结束故事。

两个视口均到达结束状态，末句为「晚安。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 203,386 → 237,266 → 132,303 → 236,462 → 232,401 → 186,428 |
| 844 × 390 | 472,145 → 497,67 → 411,107 → 483,200 → 492,159 → 436,188 |

## 复跑检查

```sh
cd demos/blossom-tram
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

比较切近景前后同一只狐狸的屏幕坐标，检查镜头尚未停稳时点击会不会落空。用录屏核对车窗点亮顺序。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[高斯泼溅四组样片 · @pradeepXkapoor](https://x.com/pradeepXkapoor/status/2132203912140562936)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
