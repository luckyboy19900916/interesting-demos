# 小红鸟和松树 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [角色与动画](../X-BY-USE.md#角色与动画) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/snow-pine/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用摇树强度同时控制树的晃动和从不同枝层撒出的雪粒。落雪、红鸟挂果和树顶装饰分阶段触发。

从 [`main.js#L111`](../../demos/snow-pine/main.js#L111) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/snow-pine/main.js#L111)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/snow-pine/index.html)。

点松树抖雪，点树枝挂果，再点脚印找兔子。把星星放上树顶，最后按引导转动小树。

## 本仓验证结果

先得到「雪抖掉啦」，再出现衔果子和挂果提示。点击脚印后小兔加入，星星和转树完成后提示雪停。

两个视口均到达结束状态，末句为「晚安，小松树。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 195,335 → 196,337 → 68,545 → 195,61 → 195,375 |
| 844 × 390 | 590,208 → 585,208 → 519,351 → 580,28 → 590,234 |

## 复跑检查

```sh
cd demos/snow-pine
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在抖雪未结束时连点树枝，检查挂果位置是否跟着枝条移动。用慢放检查红鸟放下果子的那一帧。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md)

X 来源与参考　[Wild 水彩树 · @madebywild](https://x.com/madebywild/status/2128447734046765060)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
