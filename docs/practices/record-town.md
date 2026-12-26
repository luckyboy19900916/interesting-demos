# 唱片小镇 · 点按模拟 · 地址写入

[本仓实践与评估](../PRACTICE.md) · [创意交互](../X-BY-USE.md#创意交互) · [完整产品流程](../X-BY-USE.md#完整产品流程) · [作品说明与许可](../../demos/record-town/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 展厅。Node.js 25.9.0 与 jsdom 模拟输入，视口 390 × 780 和 844 × 390。按步推进时间，读取状态或字幕。未验证实际绘制、声音、帧率和真机手感。

## 实现方法

用两圈格位保存房屋楼层，把 32 位和 16 位数字串拼成地址片段。建造和加层后原地更新网址，便于分享创作。

从 [`main.js#L52`](../../demos/record-town/main.js#L52) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/record-town/main.js#L52)

## 实际操作

在仓库根目录运行 `./serve.sh`，从本地展厅打开[作品页面](../../demos/record-town/index.html)。

从无地址片段的页面开始。竖屏在唱片空格约 (93, 444) 点两次，每次都比较网址中小数点前后的数字。

## 本仓验证结果

第一圈第 25 位从 0 变 3 再变 4，第二圈未动。两次网址片段都等于当时的布局编码。只验证了写入。

## 复跑检查

```sh
cd demos/record-town
node verify.mjs
```

4 项自检通过，覆盖资源引用、外部请求、字体和许可。交互观察另行记录。

## 改进方向

把复制的地址放进全新浏览器上下文，再核对两圈及播放顺序。另测截断的地址能否安全恢复初始布局。

关联 agent-skills　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md)

X 来源与参考　[Nocturne 氛围小镇 · @Rainandust](https://x.com/Rainandust/status/2128675595089494463)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
