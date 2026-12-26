# 汀岸晚班车 · 关掉电车后，街道还完整吗？

[本仓实践与评估](../PRACTICE.md) · [游戏开发 / 光影与特效](../X-BY-USE.md#光影与特效) · [场景与世界](../X-BY-USE.md#场景与世界) · [作品说明](../../demos/leafstorm-tram/README.md) · [创作与许可边界](../../demos/leafstorm-tram/案例与验收.md)

**图层可独立检查，画面还原仍有差距。** 这份 C 研究版只存源码和原创素材。用它学习如何保留遮挡物背后的底画，以及怎样分别判断工程正确性和美术效果。

2026-12-26 · `8adea54` · 本轮核对归档文件，并以第 4 秒同帧对照原片。未做真机帧耗、发热或扬声器听感评估。

## 怎么复现

1. 在仓库根目录运行 `./serve.sh`，打开 [demos/leafstorm-tram/](../../demos/leafstorm-tram/index.html)。保留种子 1984、风力 78%、黄昏浓度 100%。暂停后进入「动手调风」，把时间轴移到 4.00 秒。
2. 每次只关一层。关「刚体电车」时检查轨道和车身后面的街面，关「树冠花篷」时检查树干与窗墙，关「落叶车流」时检查水面。每次点「全部开启」再测下一层。
3. 取本机 12 秒无字原片的第 4 秒，对照下方预览。可在[视频校验表](../REFERENCE-VIDEOS.md)搜索 `2135723253171708384`。界面「昼暮对照」左侧展示本仓自己的白天底稿，不能用来替代原片。

![本仓研究版第 4 秒，右侧电车经过店面，湿石路延伸到湖边](../../demos/leafstorm-tram/preview.jpg)

## 证据分开看

| 检查 | 结果 | 能支持什么判断 |
| --- | --- | --- |
| 本轮归档校验 | 在 `demos/leafstorm-tram` 运行 `shasum -a 256 -c SHA256SUMS.txt`，85 个文件一致 | 本轮对照的代码和素材与归档相符 |
| 原有[分层实验](../../demos/leafstorm-tram/qa/ablation/report.json)与[验收记录](../../demos/leafstorm-tram/qa/final/acceptance.json) | 同种子回到同一时刻画面摘要一致，分别关闭七组图层均有像素变化 | 可以重复检查单层影响。像素变化量不能衡量原作还原度 |
| 本轮同帧观察 | 电车位置、街道走向和构图接近。原片店窗更通透，湿路的金色反光更连贯。本仓窗光偏弱，路面暖色较碎 | 优先修光源和反射关系。单帧无法证明整段运动或声音达到原作水平 |

## 哪段实现值得复用

[app.js](../../demos/leafstorm-tram/app.js) 的 `seek` 和 `setLayer` 让复查时只改变一个变量。[tram-c.js](../../demos/leafstorm-tram/tram-c.js) 与 [motion.js](../../demos/leafstorm-tram/motion.js) 分别处理车体绘制与运动轨迹。先画空街、完整水面和固定树干，再叠加车、叶、船。移动对象后，原来被它挡住的区域仍有画面可用。

## 下次怎么评

先检查窗光改动是否让湿路反射方向更清楚，再按车头进入、遮挡最强、车尾离开三个时刻比较。固定机位的分层方法不适合自由绕到建筑背后。低端设备上的天气强度与帧耗对照仍待实测。

用 [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) 梳理氛围和动作节奏，用 [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) 固定对照时刻。[原作拆解](https://x.com/BeyondTheBoxCN/status/2135722560029692114) 与 [12 秒片段来源](https://x.com/BeyondTheBoxCN/status/2135723253171708384) 供查阅，原片和原片截图均留在本机。
