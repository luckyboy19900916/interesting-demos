# 小猫挤一挤 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [核心玩法](../X-BY-USE.md#核心玩法) · [操作与手感](../X-BY-USE.md#操作与手感) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/cat-nap/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

点按既可以靠近引导中心，也能落在待摆放猫咪的网格轮廓内。全部入位后按顺序挪动整组猫咪。

从 [`main.js#L137`](../../demos/cat-nap/main.js#L137) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/cat-nap/main.js#L137)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/cat-nap/index.html)。

按提示给五只猫找位置，最后一格放小橘猫。等阳光移开后点猫群一起挪动，再摸摸它们。

## 本仓验证结果

五个位置依次确认后才出现头晒不到太阳的提示。整体移动一次后得到「又都晒到太阳啦」。这条路径只测了引导点。

两个视口均到达结束状态，末句为「午安。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 200,495 → 206,501 → 195,488 → 139,480 → 262,485 → 205,328 → 205,328 |
| 844 × 390 | 529,296 → 534,300 → 524,289 → 477,282 → 580,287 → 528,157 → 528,157 |

## 复跑检查

```sh
cd demos/cat-nap
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

分别点击轮廓凸角、旁边空格和已占用格，比较命中结果。检查新手能否区分自动排位和自由拖放。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md)

X 来源与参考　[猫咪排座玩法参考 · @IndieGameJoe](https://x.com/IndieGameJoe/status/2127512249484931541)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
