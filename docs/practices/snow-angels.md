# 雪地里长出了翅膀 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [角色与动画](../X-BY-USE.md#角色与动画) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/snow-angels/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用重复的划雪进度同步手脚摆幅，起身阶段另行切换姿态，让玩家先参与动作再发现雪地上的图案。

从 [`main.js#L174`](../../demos/snow-angels/main.js#L174) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/snow-angels/main.js#L174)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/snow-angels/index.html)。

先后点红红和蓝蓝划雪，点路灯照亮雪地，点两人中间拉手站起，最后点雪人。

## 本仓验证结果

两个角色各等到一次输入才开始划雪。开灯后仍需拉手，起身后才提示出现两对翅膀，点雪人后结束。

两个视口均到达结束状态，末句为「晚安，雪地里的两个小天使。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 101,421 → 267,456 → 210,188 → 191,447 → 53,237 |
| 844 × 390 | 342,226 → 480,255 → 433,33 → 417,248 → 302,73 |

## 复跑检查

```sh
cd demos/snow-angels
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

让人物停在手臂摆到最高和最低的位置，对照雪痕边界。重新检查起身后两对翅膀是否容易看清。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md)

X 来源与参考　[Canvas 像素片段 · @dmitri_builds](https://x.com/dmitri_builds/status/2132137216394838165)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
