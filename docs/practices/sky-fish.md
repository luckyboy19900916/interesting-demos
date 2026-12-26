# 天上的大鱼 · 模拟点按至结尾

[本仓实践与评估](../PRACTICE.md) · [场景与世界](../X-BY-USE.md#场景与世界) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/sky-fish/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用同一个接近进度控制大鱼游向目标和退回原位。把塔、窗户和云层设为不同距离的故事目标。

从 [`main.js#L310`](../../demos/sky-fish/main.js#L310) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/sky-fish/main.js#L310)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/sky-fish/index.html)。

点大鱼、铁塔和亮着的窗，再点鱼接小米。点云朵升空，飞过小城后点窗户回家。

## 本仓验证结果

点塔后找到小米，第二次点鱼才让她上鱼背。云层输入后进入绕城段，最后能从窗户回到家中。

两个视口均到达结束状态，末句为「晚安，小米。晚安，大鱼。」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。

| 视口 | 输入顺序 |
| --- | --- |
| 390 × 780 | 151,243 → 258,305 → 170,485 → 229,685 → 242,158 → 170,487 |
| 844 × 390 | 384,91 → 470,142 → 400,251 → 423,303 → 614,142 → 400,251 |

## 复跑检查

```sh
cd demos/sky-fish
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在接近窗台和离开窗台时分别暂停，检查人物与鱼背是否错位。复测变换屏幕方向后的窗户热区。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[Three.js 霓虹东京 · @crtvTeknologist](https://x.com/crtvTeknologist/status/2131518975896932835)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
