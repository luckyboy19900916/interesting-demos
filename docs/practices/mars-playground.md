# 火星游乐场 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/mars-playground/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

让秋千摆动与剧情推进分别更新。小伙伴的登场由推空秋千、滑梯起跳和坐上木马等动作串起来。

从 [`main.js#L34`](../../demos/mars-playground/main.js#L34) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/mars-playground/main.js#L34)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/mars-playground/index.html)。

唤醒角色后按提示推空秋千三次。点豆豆试滑梯，送出长椅上的小熊，再点木马和爱心灯。

## 本仓验证结果

空秋千和滑梯各等了三次点按。接着能送小熊、邀请朋友骑木马，最后字幕把三项设施汇到同一个场景。

两个视口均到达结束状态，末句为「现在，谁都不是一个人啦。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 196,349 → 156,442 → 156,445 → 162,394 → 155,424 → 121,454 → 121,453 → 121,453 → 198,314 → 371,534 → 184,425 → 312,289 |
| 844 × 390 | 423,172 → 392,246 → 392,249 → 396,208 → 391,231 → 363,255 → 363,255 → 363,254 → 424,146 → 570,328 → 414,232 → 528,103 |

## 复跑检查

```sh
cd demos/mars-playground
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在秋千回摆的两端连续点，观察有没有重复上座。录下人物离座和触地帧，核对脚底与座面的接触。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md)

X 来源与参考　[太空游乐场微缩景 · @apekshik](https://x.com/apekshik/status/2131066913824309623)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
