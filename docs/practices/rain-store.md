# 雨夜便利店 · 按键模拟 · 错选重试

[本仓实践与评估](../PRACTICE.md) · [核心玩法](../X-BY-USE.md#核心玩法) · [互动叙事与绘本](../X-BY-USE.md#互动叙事与绘本) · [作品说明与许可](../../demos/rain-store/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用顾客当前想要的物品约束选择。选错时保留订单，答对才交货。最后将挑选商品改成连续点亮招牌。

从 [`main.js#L67`](../../demos/rain-store/main.js#L67) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/rain-store/main.js#L67)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/rain-store/index.html)。

小熊要包子时先按 4，再按 1。后面三位依次按 2、3、4。等小鸭出现，按提示分三次敲空格。

## 本仓验证结果

第一次只得到「不是这个哦，再看看」。换成包子后小熊才吃上，接着能服务另外三位，招牌亮起后小鸭等到妈妈。

## 复跑检查

```sh
cd demos/rain-store
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

在反馈期间连续选两次，检查下一位客人是否误收上一次输入。比较错选和正确交货的提示时长。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md)

X 来源与参考　[雨夜便利店 · @BilalGreyrat](https://x.com/BilalGreyrat/status/2124884777501172045)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
