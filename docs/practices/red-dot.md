# 小红点去哪儿 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [交互动效](../X-BY-USE.md#交互动效) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/red-dot/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

只在等待输入的阶段切换动作，切换后重置计时。让红点在太阳、湖上红路和蝴蝶斑点之间接力转移注意力。

从 [`main.js#L90`](../../demos/red-dot/main.js#L90) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/red-dot/main.js#L90)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/red-dot/index.html)。

从封面的红点开始，依次点天空、红路、岸边的花、太阳和蝴蝶。每次都等下一处提示出现。

## 本仓验证结果

点天空后红点成为太阳，点红路后出现纸船。蝴蝶缺斑点时点太阳才送出红点，最后点蝴蝶进入夜景。

两个视口均到达结束状态，末句为「小红点找到家啦。晚安。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 195,207 → 195,617 → 310,609 → 195,257 → 195,445 |
| 844 × 390 | 609,199 → 447,92 → 447,314 → 695,307 → 447,130 → 676,218 |

## 复跑检查

```sh
cd demos/red-dot
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在翻页和红点转移中分别双击，核对每个动作只前进一步。检查太阳到蝶翼之间是否始终能追踪到红点。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[Astra 代码动效 · @notjazii](https://x.com/notjazii/status/2131490904997515461)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
