# 苔桥守望 · 一条败局建议能否让玩家翻盘？

[本仓实践与评估](../PRACTICE.md) · [游戏开发 / 核心玩法](../X-BY-USE.md#核心玩法) · [游戏 UI](../X-BY-USE.md#游戏-ui) · [作品说明与许可](../../demos/mossbridge-watch/README.md)

**本仓实测翻盘，重放结果一致。** 第一局第 3 波失守，照结算页的建议只换一座塔，第二局守住城门，剩余耐久正好等于建议中的 2/5。作品已下架，建议保留它作为验证数值与战后反馈的例子。

2026-12-26 · `8adea54` · Chrome 模拟触控 390 × 844 · 4 倍速 · Node.js v25.9.0。

## 怎么复现

从仓库根目录运行 `./serve.sh`，打开 [demos/mossbridge-watch/](../../demos/mossbridge-watch/index.html)，可在地址后加 `?speed=4`。表中编号从 1 开始，对应源码的 0、1、2 号位置。每次选塔后关闭建造面板。

| 操作 | 1 西林崖台 | 2 苔湾石墩 | 3 断桥北岬 | 实测结果 |
| --- | --- | --- | --- | --- |
| 首次布防并开战 | 苔弓哨塔 | 苔弓哨塔 | 城门重弩 | 第 3 波失守，结算页建议只换中间一座塔 |
| 点「保留布防，只换一座塔再试」再开战 | 保持 | 雾灯神龛 | 保持 | 击退 19/21，城门余 2/5 |
| 点「确定性重放」 | 保持 | 保持 | 保持 | 再次击退 19/21，城门余 2/5，出现「确定性回放校验一致」 |

| 第一次失败时给出的建议 | 只换中塔后的重放结果 |
| --- | --- |
| <img src="images/mossbridge-loss.jpg" alt="第 3 波失守，建议在苔湾石墩改筑雾灯神龛，预计耐久 2/5" width="270"> | <img src="images/mossbridge-replay.jpg" alt="险胜，雾印 43 次，回放一致" width="270"> |

## 从一局扩展到所有合法布防

[sim.mjs](../../demos/mossbridge-watch/sim.mjs) 的 `analyzeDefeat` 在预算内尝试换塔、移位及换种类后移位。先用 `runDeterministic` 模拟，优先推荐原地换塔的胜局。[main.js](../../demos/mossbridge-watch/main.js) 以固定步长推进同一套战斗逻辑。雾灯神龛在本局施加 43 次雾印，界面显示直接伤害 781、额外增伤 812，玩家可以看到辅助塔的贡献。

在仓库根目录运行 `node demos/mossbridge-watch/solver.mjs`。[求解器](../../demos/mossbridge-watch/solver.mjs) 的 24 项检查通过。

- 270 个三塔组合中有 40 个超预算。230 个合法组合有 55 胜、175 负，包含 5 个城门无损的胜局。
- 175 个败局中，170 个可以只改一塔翻盘。这 170 个全部给出了经模拟可胜的建议，未发现错误承诺。其余 5 个无法靠一次调整获胜。
- 55/230 表示获胜布防在组合中的占比。玩家会学习、重试和偏好某些塔型，真实玩家胜率仍未知。

## 下次怎么评

让首次玩家独立打完首局，记录他能否解释哪里漏防、怎样选择下一座塔，以及是否愿意再玩。若建议一出现就照抄，另测只提示漏防原因的版本。

用 [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) 检查布防分布与数值，用 [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) 设计独立试玩。[X 微缩塔防参考](https://x.com/BeyondTheBoxCN/status/2122947921708822860) 与本仓的两局实测分开记录。
