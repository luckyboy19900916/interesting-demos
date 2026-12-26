# 转一转，江南 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [创意交互](../X-BY-USE.md#创意交互) · [交互动效](../X-BY-USE.md#交互动效) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/paper-fan/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

每次上发条都从当前角度继续增加，分段控制船的行程。桥洞处另等一次低头操作，再放行去外婆家。

从 [`main.js#L73`](../../demos/paper-fan/main.js#L73) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/paper-fan/main.js#L73)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/paper-fan/index.html)。

先按光圈拧三次发条，再转八音盒，点路灯后继续。过桥时点阿宝低头，摘梅花、敲门，最后点屏风。

## 本仓验证结果

第三次上发条后出现行船提示。桥前提示低头，响应后才说「钻过去啦」。敲门送花后能从屏风唤出月亮。

两个视口均到达结束状态，末句为「晚安，江南。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 329,549 → 328,549 → 329,549 → 196,630 → 249,419 → 198,630 → 243,476 → 375,292 → 336,479 → 165,57 |
| 844 × 390 | 631,325 → 631,325 → 631,325 → 611,319 → 615,203 → 612,319 → 623,235 → 698,133 → 675,237 → 475,9 |

## 复跑检查

```sh
cd demos/paper-fan
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

用快速连点和等每次回弹结束两种节奏上发条，检查角度累积和计数能否一致。再测触屏旋转手势。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[许愿式三维动效 · @Rainandust](https://x.com/Rainandust/status/2128695691161784381)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
