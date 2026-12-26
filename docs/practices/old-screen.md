# 旧电脑里的小芽 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [创意交互](../X-BY-USE.md#创意交互) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/old-screen/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把水壶倾斜、出水和生长分段安排。屏幕外每次浇灌都推动屏幕里的小芽，开花另由绿色按钮触发。

从 [`main.js#L54`](../../demos/old-screen/main.js#L54) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/old-screen/main.js#L54)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/old-screen/index.html)。

先点旧电脑，再按顺序点两块空地和机顶青苔。观察小芽长高后点绿按钮，最后点蝴蝶。

## 本仓验证结果

第三次浇水后字幕仍说没有开花。按绿按钮后才提示屏内外一起开花，蝴蝶飞出后可以继续到结尾。

两个视口均到达结束状态，末句为「明天，再来浇水吧。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 192,341 → 183,405 → 247,381 → 125,267 → 198,367 → 111,292 |
| 844 × 390 | 566,247 → 557,294 → 610,273 → 511,177 → 571,265 → 495,192 |

## 复跑检查

```sh
cd demos/old-screen
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

比较屏内和屏外生长反馈的先后。让首次用户在没有光圈时选择下一步，观察能否发现绿色按钮。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-art-2d-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-art-2d-pipeline/SKILL.md)

X 来源与参考　[复古像素林中场景 · @eddietree](https://x.com/eddietree/status/2123920955353538711) · [复古像素 3D 林中场景 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2124155890752442681)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
