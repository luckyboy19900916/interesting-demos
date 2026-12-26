# 本仓实践与评估

[Demo 总表](DEMO-LIST.md) · [按开发方向查找](X-BY-USE.md) · [X 站外验证与待补](GAPS.md) · [作品验收条件](PLAN.md#目标)

2026-12-26 复评 [8adea54](https://github.com/luckyboy19900916/interesting-demos/tree/8adea54773de037acb1c20aed301ae00415be7b7)。本轮覆盖 11 件作品，含 4 个样板和 9 件下架作品。两组重合 2 件，各计一次。

从要解决的问题进入样板。每个样板给出操作、源码、观察结果和下一次怎么测。下架作品保留研究入口，上架状态不变。

本仓只记录实际测到的动作。模拟触控、逻辑测试、画面对照和真机试玩分开看。站外达标只依据同一 X 案例的操作记录。关联的 agent-skills 提供复用方法，链接不代表调用或验收通过。

## 实践样板

| 方向 | 样板 | 可以学什么 | 实测结果 | 关联技能 |
| --- | --- | --- | --- | --- |
| App 开发 · 交互动效 | [折页观察站](practices/folio-observatory.md) · 已下架 | 连续操作折页时保留弹簧速度，撤销时一起恢复顺序、展开状态和焦点。 | 三连点后展开，滑动只滚动，减少动态效果时直接收尾。移除再撤销后焦点回到原条目。9 项逻辑测试通过。 | [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) · [ui-draft-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/ui-draft-pipeline/SKILL.md) |
| App 开发 · UI 视觉设计 | [星期六去野餐](practices/picnic-list.md) · 展厅 | 用相邻选项做反例，检查引导式清单扩大点击范围后会不会替用户勾错行。 | 390 × 780 下，点气球也会勾上冰淇淋，进度从 2/4 变成 3/4。4 项资源自检均通过。 | [interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) |
| 游戏开发 · 核心玩法 | [苔桥守望](practices/mossbridge-watch.md) · 已下架 | 先模拟每种换塔方案再给败局建议，让玩家只改一个决策就能检验原因。 | 第 3 波失守。只把 2 号弓塔改为雾灯神龛，城门余 2/5，回放一致。170 个可换一塔翻盘的败局均给出有效建议。 | [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) |
| 游戏开发 · 光影与特效 | [汀岸晚班车 · C 研究版](practices/leafstorm-tram.md) · 仅源码 | 固定时间和随机种子，逐层开关电车与树冠，分别判断遮挡补底和画面还原。 | 第 4 秒构图接近原片，店窗透光偏弱，湿路金色反光较碎。视觉验收仍有差距。 | [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) |

## 下架作品复评

按技术用途选择实现。完整作品仍需另做视觉、真机和许可验收。

- [渡影](#duying-puddle) · 光影与特效、操作与手感
- [Saltmarsh 纸艺立体书](#saltmarsh-papercraft) · 场景与世界、镜头与运镜
- [苔桥守望](#mossbridge-watch) · 核心玩法、游戏 UI
- [雾里航路](#fog-harbour) · 核心玩法、操作与手感
- [穿谷巡检](#canyon-inspection) · 操作与手感、镜头与运镜
- [窗边的四个座位](#four-window-seats) · 核心玩法、操作与手感
- [林间一瞥](#woodland-glimpse) · AI 与角色陪伴、角色与动画
- [折页观察站](#folio-observatory) · 交互动效
- [原初点云匣](#coastal-cairn-splat) · 游戏工程、场景与世界

在仓库根目录运行 `./serve.sh`，按作品说明打开页面。以下检查命令在各作品目录内执行。

<a id="duying-puddle"></a>

### 渡影

让水面形状和点按判定共用轮廓，避免换到竖屏时水边出现点不到的区域。

- **几何与状态测试**　60,687 次断言通过，覆盖竖屏比例补偿、边界内外采样及往返切换时的状态延续。
- **再验证**　在真机沿可见水边内外各点一圈，检查着色器边缘和命中区是否贴合。
- **复跑**　`node verify-d01.mjs`
- **入口**　[渡影](../demos/duying-puddle/README.md) · [puddle-geometry.js](../demos/duying-puddle/puddle-geometry.js)
- **关联技能**　[atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md)

<a id="saltmarsh-papercraft"></a>

### Saltmarsh 纸艺立体书

用距离控制纸鹭多处折痕，展开和重新触发设不同阈值，避免来回走动时连续响铃。

- **折叠与镜头逻辑测试**　28 项通过。远近姿态分别为 3° 与 88°，退到 40° 以下再越过 80° 才会再次触发。纸外点击不移动。
- **再验证**　在真实 GPU 上从岸边和近景检查纸片穿插及遮挡，再听折痕声与动作是否同步。
- **复跑**　`node test-logic.mjs`
- **入口**　[Saltmarsh 纸艺立体书](../demos/saltmarsh-papercraft/README.md) · [d07-logic.mjs](../demos/saltmarsh-papercraft/d07-logic.mjs)
- **关联技能**　[atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [game-audio-soundscape](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-audio-soundscape/SKILL.md)

<a id="mossbridge-watch"></a>

### 苔桥守望

先模拟每种换塔方案再给败局建议，让玩家只改一个决策就能检验原因。

- **模拟触控与穷举**　第 3 波失守。只把 2 号弓塔改为雾灯神龛，城门余 2/5，回放一致。170 个可换一塔翻盘的败局均给出有效建议。
- **再验证**　观察首次玩家能否读懂增伤提示并自己选出换法。
- **复跑**　`node solver.mjs`
- **入口**　[苔桥守望](../demos/mossbridge-watch/README.md) · [sim.mjs](../demos/mossbridge-watch/sim.mjs) · [详细样板](practices/mossbridge-watch.md)
- **关联技能**　[game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md)

<a id="fog-harbour"></a>

### 雾里航路

让潮位、检查点和可选航线共同决定下一步，按钮和海图只接受当前可达的目的地。

- **航线与触控逻辑测试**　18 项通过。内湾三段可达，等潮一次可走近路。涨潮闯门会退回已保存的锚点。
- **再验证**　让首次玩家仅看海图预测折返位置，检查提示能否解释失败原因。
- **复跑**　`node test-d02.mjs`
- **入口**　[雾里航路](../demos/fog-harbour/README.md) · [harbour-core.mjs](../demos/fog-harbour/harbour-core.mjs)
- **关联技能**　[game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md)

<a id="canyon-inspection"></a>

### 穿谷巡检

共用透视投影计算环口和命中范围，用同一段输入排查转向时看似穿环却判失败的问题。

- **飞行与投影测试**　13 项通过。无输入时错过第 2 道门并冻结 120 个模拟步。即时转向模式重试，右转 45 步后滑行可通过。
- **再验证**　在同一手机比较两种跟拍模式的误判和纠偏时间，另测触屏延迟。
- **复跑**　`node test-d03.mjs`
- **入口**　[穿谷巡检](../demos/canyon-inspection/README.md) · [flight-sim.mjs](../demos/canyon-inspection/flight-sim.mjs)
- **关联技能**　[game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md)

<a id="four-window-seats"></a>

### 窗边的四个座位

在制作关卡时先证明唯一解，再检查交换、移回候座和撤销是否保留全部角色。

- **排列穷举与撤销测试**　15 项通过。24 种完整排列中只有从左到右空座、苔、沙丘、回声满足全部线索。清空后撤销可恢复解。
- **再验证**　用真机分别拖动与点选，复查边界松手、误拖和撤销的可理解性。
- **复跑**　`node test-d09.mjs`，再运行 `node solver.mjs`
- **入口**　[窗边的四个座位](../demos/four-window-seats/README.md) · [puzzle-core.mjs](../demos/four-window-seats/puzzle-core.mjs)
- **关联技能**　[game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md)

<a id="woodland-glimpse"></a>

### 林间一瞥

让眼睛与喙的位移大于头部边缘，把脚爪固定在树枝上，适合轻量注视反馈。

- **角色网格逻辑测试**　18 项通过。625 个顶点在中性姿态无位移，极限姿态下脚爪保持锚定，测试网格未翻面。
- **再验证**　对照 WebGL 与 Canvas 回退画面。注视反馈未接入语音、对话或记忆。
- **复跑**　`node test-logic.mjs`
- **入口**　[林间一瞥](../demos/woodland-glimpse/README.md) · [d05-logic.mjs](../demos/woodland-glimpse/d05-logic.mjs)
- **关联技能**　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

<a id="folio-observatory"></a>

### 折页观察站

连续操作折页时保留弹簧速度，撤销时一起恢复顺序、展开状态和焦点。

- **模拟触控与逻辑测试**　三连点后展开，滑动只滚动，减少动态效果时直接收尾。移除再撤销后焦点回到原条目。9 项逻辑测试通过。
- **再验证**　在真机上用读屏复查移除提示与焦点顺序。
- **复跑**　`node test-logic.mjs`
- **入口**　[折页观察站](../demos/folio-observatory/README.md) · [d04-logic.mjs](../demos/folio-observatory/d04-logic.mjs) · [详细样板](practices/folio-observatory.md)
- **关联技能**　[screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) · [ui-draft-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/ui-draft-pipeline/SKILL.md)

<a id="coastal-cairn-splat"></a>

### 原初点云匣

用合成点云隔离数据解码与深度排序问题，转动镜头时只更新索引。

- **资产测试与模拟 WebGL**　16,300 个高斯体的资产与排序等 9 项测试通过。另有 3 项模拟查看器测试通过，包含上下文恢复。
- **再验证**　在真机编译着色器，测转动时的排序耗时和显存占用。模拟接口无法验证画质。
- **复跑**　`node tests/splat-core.test.mjs`，再运行 `node --experimental-vm-modules tests/viewer.test.mjs`
- **入口**　[原初点云匣](../demos/coastal-cairn-splat/README.md) · [splat-core.mjs](../demos/coastal-cairn-splat/splat-core.mjs)
- **关联技能**　[web-game-perf-mobile-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/web-game-perf-mobile-opt/SKILL.md)
