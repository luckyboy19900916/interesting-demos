# 月亮船 · 按键模拟 · 分段航行

[本仓实践与评估](../PRACTICE.md) · [操作与手感](../X-BY-USE.md#操作与手感) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/moon-boat/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

让船沿航道参数前进，每个航段有独立终点。抵达后暂停自由驾驶，等当前岛上的事件完成再开航。

从 [`main.js#L51`](../../demos/moon-boat/main.js#L51) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/moon-boat/main.js#L51)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/moon-boat/index.html)。

提示上船时按空格。航行时反复按 ↑，靠岸后改用空格点灯和放星星，直到小巫师同行。

## 本仓验证结果

在自由航行阶段共发出 55 次前进输入，最终航道参数 s 为 2.6。点灯和开星门的步骤没有被连续前进跳过，小巫师上船。

## 复跑检查

```sh
cd demos/moon-boat
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在靠岸前持续按住前进，换成拖动河水再试。检查航段切换时旧的指向会不会推动下一段。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md)

X 来源与参考　[像素风 3D 点云 · @JungleSilicon](https://x.com/JungleSilicon/status/2123198696867373386) · [像素风 3D Gaussian Splatting · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2123340518125916209)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
