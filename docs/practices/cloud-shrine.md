# 云上的小神社 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [情绪与氛围](../X-BY-USE.md#情绪与氛围) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/cloud-shrine/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用同一盏灯的状态协调场景亮度与灯体。将第一盏灯、萤火虫归队和为落单同伴照路串在一起。

从 [`main.js#L53`](../../demos/cloud-shrine/main.js#L53) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/cloud-shrine/main.js#L53)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/cloud-shrine/index.html)。

点亮第一盏灯，点铃铛召回萤火虫。再点虫群和池塘放纸灯，找到云边落单的小光点。

## 本仓验证结果

点铃后出现归队提示，点虫群后字幕描述排成心形。放完纸灯仍需单独响应迷路的萤火虫，随后它落到狐狸鼻尖。

两个视口均到达结束状态，末句为「晚安，云上的小岛。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 150,360 → 195,277 → 212,380 → 201,425 → 134,413 |
| 844 × 390 | 453,217 → 485,158 → 494,232 → 489,264 → 445,254 |

## 复跑检查

```sh
cd demos/cloud-shrine
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在低亮度手机上寻找最后的光点，测量首次发现时间。若容易被其他亮点淹没，调整提示与背景的亮度差。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md)

X 来源与参考　[Niwa 浮岛神社 · @noireservoir](https://x.com/noireservoir/status/2129442682531660010)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
