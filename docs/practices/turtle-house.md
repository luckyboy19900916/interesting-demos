# 驮着家的老乌龟 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [场景与世界](../X-BY-USE.md#场景与世界) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/turtle-house/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

在门、树冠、灯笼等附属物上分别取交互点。用远近景切换交代房屋细节和乌龟去往池塘的路线。

从 [`main.js#L286`](../../demos/turtle-house/main.js#L286) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/turtle-house/main.js#L286)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/turtle-house/index.html)。

点醒乌龟，敲圆门，摇屋顶红叶树。点池塘让乌龟走过去，黄昏点灯笼，再向小老鼠道晚安。

## 本仓验证结果

树叶先落入池塘，乌龟到岸后提示叶子变成小船。移动后仍能响应房前灯笼和小老鼠，最后小老鼠回屋，乌龟闭上眼睛。

两个视口均到达结束状态，末句为「驮着家的老乌龟，晚安。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 117,487 → 296,473 → 232,152 → 113,605 → 200,401 → 288,466 |
| 844 × 390 | 374,270 → 519,250 → 461,67 → 381,318 → 434,207 → 491,242 |

## 复跑检查

```sh
cd demos/turtle-house
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

行走前后分别记录门和灯笼相对龟壳的位置。检查俯仰和横竖屏切换时热区是否仍贴着模型。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[高斯泼溅四组样片 · @pradeepXkapoor](https://x.com/pradeepXkapoor/status/2132203912140562936)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
