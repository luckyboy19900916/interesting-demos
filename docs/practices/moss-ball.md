# 小蜗牛的星球 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [场景与世界](../X-BY-USE.md#场景与世界) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/moss-ball/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

沿球面路线保存行走进度，把蘑菇生长、雨停和春天发芽放在不同停靠点。每段移动都从上次结束的位置出发。

从 [`main.js#L59`](../../demos/moss-ball/main.js#L59) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/moss-ball/main.js#L59)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/moss-ball/index.html)。

点蜗牛出发，按提示推一推。下雨时连续点蘑菇三次，跟随光点，点叶子和小枫树回家。

## 本仓验证结果

蘑菇阶段依次出现长大和再大一点的提示。走过雨天和落叶段落后出现「绕了一整圈，回到家啦」，最后提示走过的路开花。

两个视口均到达结束状态，末句为「慢慢走，也能走一整圈。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 175,429 → 255,401 → 230,466 → 236,466 → 241,466 → 246,460 → 203,418 → 187,398 → 167,370 → 250,459 → 230,397 → 259,471 → 314,263 → 277,314 → 213,309 → 206,309 |
| 844 × 390 | 382,193 → 445,189 → 427,216 → 431,216 → 434,217 → 437,217 → 409,201 → 398,187 → 385,169 → 440,228 → 426,176 → 444,224 → 505,100 → 463,133 → 434,133 → 430,133 |

## 复跑检查

```sh
cd demos/moss-ball
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在回到起点前旋转屏幕，检查首尾相接时蜗牛是否跳位，旧叶子和新芽能否保持各自状态。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[雨后枫叶苔球 · @cfenghub](https://x.com/cfenghub/status/2130965244034023885)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
