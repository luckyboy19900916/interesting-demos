# 水洼那边 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [操作与手感](../X-BY-USE.md#操作与手感) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/puddle-hop/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

把蹲下、腾空、溅水和穿过水面连成一次跳跃。切换街道后重新定位角色与水洼，返回时再走一次穿越。

从 [`main.js#L293`](../../demos/puddle-hop/main.js#L293) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/puddle-hop/main.js#L293)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/puddle-hop/index.html)。

点水洼和倒影中的女孩，点小雨衣跳过去。和鲸鱼互动，放天灯，再点水洼跳回来。

## 本仓验证结果

第一次过水后字幕变为没有雨的灯笼街。放完天灯能再次响应水洼，返回时明确提示雨停，灯笼仍亮着。

两个视口均到达结束状态，末句为「晚安，水洼那边。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 223,668 → 180,597 → 175,516 → 186,153 → 210,494 → 223,668 |
| 844 × 390 | 444,324 → 410,269 → 406,206 → 415,64 → 434,189 → 444,324 |

## 复跑检查

```sh
cd demos/puddle-hop
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

沿水面边缘内外各点一次，比较来回两侧的命中范围。逐帧检查穿越瞬间是否短暂出现两个角色。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md)

X 来源与参考　[OpenPixel 早期像素玩法合集 · @MarkMFFF](https://x.com/MarkMFFF/status/2122266409896218956)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
