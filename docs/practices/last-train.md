# 末班地铁 · 按键模拟 · 错票重选

[本仓实践与评估](../PRACTICE.md) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/last-train/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把进站、售票、刷票和乘车串成分段旅程。选票时等待正确答案，让错误目的地的反馈留在售票处。

从 [`main.js#L51`](../../demos/last-train/main.js#L51) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/last-train/main.js#L51)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/last-train/index.html)。

按空格进入地铁，在售票机上先按 1 再按 3。按提示用空格刷票、坐扶梯、重复叫醒乘客、开门上车。

## 本仓验证结果

第一次提示「那是青蛙池塘」，没有出票。改选戴眼镜的外婆后才出现出票提示，叫醒乘客后抵达外婆家。

## 复跑检查

```sh
cd demos/last-train
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在售票机缩近时直接点相邻图案。对比横竖屏热区，检查镜头移动时错票能否原地重选。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[雨夜城市与地铁剖面 · @diegocabezas01](https://x.com/diegocabezas01/status/2129638501801144751) · [雨夜城市与地铁剖面 · @diegocabezas01](https://x.com/diegocabezas01/status/2129638502782636141)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
