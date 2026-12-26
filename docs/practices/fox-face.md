# 小狐狸，看这里 · 模拟点按 · 横屏边缘复测

[本仓实践与评估](../PRACTICE.md) · [AI 与角色陪伴](../X-BY-USE.md#ai-与角色陪伴) · [角色与动画](../X-BY-USE.md#角色与动画) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/fox-face/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用局部网格形变表达狐狸的眼神和耳朵反馈，指针位置与故事触发分开处理。角色陪伴依靠预设动作，未接入对话模型。

从 [`main.js#L177`](../../demos/fox-face/main.js#L177) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/fox-face/main.js#L177)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/fox-face/index.html)。

点醒狐狸，点月亮、红浆果、耳朵和萤火虫，最后点狐狸入睡。在 844 × 390 横屏下，月亮步骤另试靠近顶边的 (654, 12)。

## 本仓验证结果

竖屏六个目标都能点到。横屏月亮中心约为 (654, −1.7)，首轮用空格继续。复测改点 (654, 12)，落入 64 px 命中范围，也能全程点按到结尾。

两个视口均到达结束状态，末句为「晚安，小狐狸。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 187,442 → 356,71 → 58,495 → 115,208 → 249,138 → 187,442 |
| 844 × 390 | 446,259 → 654,12 → 122,298 → 399,108 → 605,89 → 446,259 |

## 复跑检查

```sh
cd demos/fox-face
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在真机横屏检查月亮和提示是否被顶边裁掉。若很难发现，把提示移入可见区域。用真机拖动检查视线是否跟手。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[单图到实时面捕角色 · @pengx17](https://x.com/pengx17/status/2127683513046769783)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
