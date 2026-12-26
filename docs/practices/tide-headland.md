# 候潮 · 岬角观察室 · 按键模拟与潮位测试

[本仓实践与评估](../PRACTICE.md) · [情绪与氛围](../X-BY-USE.md#情绪与氛围) · [交互动效](../X-BY-USE.md#交互动效) · [作品说明与许可](../../demos/tide-headland/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

分开保存潮位和静止开关。进入静止时归零动画时钟，退出时恢复播放并重新确定帧间隔。

从 [`main.js#L253`](../../demos/tide-headland/main.js#L253) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/tide-headland/main.js#L253)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/tide-headland/index.html)。

先后按 2、3 切潮位。按 F 静止，再按 F 恢复，最后按 1 和 R 回到起点。

## 本仓验证结果

潮位依次为 50、100。第一次 F 后仍为 100，播放关闭，第二次恢复播放且潮位未变。1 和 R 后均为 0。

## 复跑检查

```sh
cd demos/tide-headland
node test-logic.mjs
```

7 项逻辑测试通过，含潮位、构图、冻结与重置。

## 改进方向

在两次 F 之间切换到后台再返回，比较恢复首帧与正常帧的水面位移。另查 Canvas 回退时海平线是否稳定。

关联 agent-skills　[atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[雨夜便利店 · @BilalGreyrat](https://x.com/BilalGreyrat/status/2124884777501172045) · [油画航海与昼夜变化 · @rewind02](https://x.com/rewind02/status/2122298720955830563) · [程序化水粉／油画世界 · @rewind02](https://x.com/rewind02/status/2121216070375612527) · [程序化水粉／油画世界 · @NegativeVibrat1](https://x.com/NegativeVibrat1/status/2126838376523309238) · [程序化水粉／油画世界 · @elyradream](https://x.com/elyradream/status/2126498813661913532) · [程序化水粉／油画世界 · @purelivn](https://x.com/purelivn/status/2126321608860037351)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
