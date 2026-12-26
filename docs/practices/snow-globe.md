# 摇一摇 · 按键模拟 · 四季切换

[本仓实践与评估](../PRACTICE.md) · [创意交互](../X-BY-USE.md#创意交互) · [系统与设备能力](../X-BY-USE.md#系统与设备能力) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/snow-globe/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

将摇动累积为能量，达到阈值再切换季节。键盘提供替代入口，播种、浇水和收获仍各自等待确认。

从 [`main.js#L50`](../../demos/snow-globe/main.js#L50) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/snow-globe/main.js#L50)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/snow-globe/index.html)。

看到摇动提示后交替按 ← 和 →。出现种子等目标时暂停摇动，用空格确认。一直走到冬天再次堆起雪人。

## 本仓验证结果

本轮共发送 64 次方向键，四季轮换后再次出现雪人。验证的是键盘替代操作，未测手机运动传感器和权限。

## 复跑检查

```sh
cd demos/snow-globe
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

用手机比较允许和拒绝动作权限两种情况。检查小幅晃动能否积累，以及拒绝后能否看懂替代手势。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[雪景水晶球 · @threejs](https://x.com/threejs/status/2130242796368077168)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
