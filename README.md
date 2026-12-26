# App 与游戏开发实践库

[app-game-practice](https://github.com/luckyboy19900916/app-game-practice) 收录 App 和游戏开发中的具体做法。选一个开发任务，运行 Demo，按记录做一次操作，再对照源码、验证结果和改进方向，判断哪些做法值得复用。

**[本仓实践与评估](docs/PRACTICE.md)** · [逐项实践](docs/PRACTICE.md#逐项实践) · [下架作品技术复评](docs/PRACTICE.md#下架作品复评) · [X 站外验证与待补](docs/GAPS.md)

54 件作品都有操作与评估记录。43 件可从展厅启动，9 件已下架，2 件仅保留源码或研究入口。模拟输入、逻辑检查和画面对照分别标明范围。相邻行误触、未走完的章节和画面差距也会保留。X 原帖提供参考，站外验证独立统计。展厅和源码可离线查看，访问 X 和 agent-skills 需要联网。

## 从参考到实操

[15 项链接可行性试验](experiments/README.md)覆盖 8 个 App 和 7 个游戏原型。展厅支持按开发方向筛选，从头试或从 114 个动作中选一个接手。原型单列，未计入 54 件作品和 X 站外达标数。

[最新四项的同屏评估](experiments/README.md#interaction-review)记录了画面、运动和操作分别还差在哪里。建议先试[落地前一刻](experiments/index.html?solo#leap)。按 `2` 试试提前 140 毫秒按跳，保持按键时机不变，把下道的缓冲从 100 拖到 160 毫秒，观察哪一道能摘到星。也可对照[上批四项](experiments/README.md#visual-review)的空间选房、角色陪伴、解结和赛车。

| 开发方向 | 从哪个动作接手 | 这次解决了什么 |
| --- | --- | --- |
| App · UI 视觉设计 | [四隅日常](experiments/README.md#mosaic) · [9.67 秒回落](experiments/index.html?mark=9.67#mosaic) | 水量、波面和达成提示同步。两指可以同时改水位、翻图鉴，文件夹锁后不再露出预览 |
| App · 情绪与氛围 | [炉边夜读](experiments/README.md#loft) · [14 秒书桌](experiments/index.html?mark=14#loft) | 点书页开始定时，换到阁楼再暂停。回到客厅时灯光和计时都延续 |
| App · 数据与信息展示 | [会议室时间轴](experiments/README.md#day) · [24.3 秒换房](experiments/index.html?mark=24.3#day) | 预约冲突后保留填单内容。跨刻度的短预约也能从热力图查到 |
| App · 交互动效 | [晚风到岸](experiments/README.md#ticket) · [7.6 秒旋转](experiments/index.html?mark=7.6#ticket) | 收起时价签始终可读，抬起一指可以继续拖动，松手保留旋转 |
| App · 页面与导航 | [沿途叫车](experiments/README.md#trip) · [31.6 秒接驾](experiments/index.html?mark=31.6#trip) | 车尾随弯道转向，靠边时减速，到达和等候共享倒计时 |
| App · 创意交互 | [星印工坊](experiments/README.md#vector) · [37 秒减去前景](experiments/index.html?mark=37#vector) | 两层联合后减去星形。下载并复开 SVG、PNG 检查透明孔 |
| App · 系统与设备能力 | [庭院灯语](experiments/README.md#hearth) · [24.5 秒选房](experiments/index.html?mark=24.5#hearth) | 拖动剖开的住宅，核对绿色选区、房签和设备面板，再试全关与撤销 |
| App · AI 与角色陪伴 | [芽芽远足](experiments/README.md#sprig) · [62.1 秒腾空](experiments/index.html?mark=62.1#sprig) | 换装跨场景保留，改变跳跃时机能影响收星。角色由本地状态驱动 |
| 游戏 · 操作与手感 | [落地前一刻](experiments/README.md#leap) · [6 秒缓存](experiments/index.html?mark=6#leap) | 让两道收到同一次按跳。在下道把缓冲改成 0、100 和 160 毫秒，比较落地结果 |
| 游戏 · 镜头与运镜 | [回潮引路](experiments/README.md#reach) · [16.2 秒取火](experiments/index.html?mark=16.2#reach) | 带火折返，走近才落桥。断口不跳会落水，保留已经点亮的桥灯 |
| 游戏 · 核心玩法 | [引灯深林](experiments/README.md#glade) · [2.4 秒解网](experiments/index.html?mark=2.4#glade) | 先解任一端，另一端仍挂住丝网。双结解开才放行，撤回可重试 |
| 游戏 · 核心玩法 | [熄灯入弯](experiments/README.md#grid) · [38.3 秒座舱](experiments/index.html?mark=38.3#grid) | 在同一群车中切换三个镜头，比较刹车、抢跑和不刹车的后果 |
| 游戏 · 核心玩法 | [琉璃潮汐](experiments/README.md#game) · [30.5 秒连锁](experiments/index.html?mark=30.5#game) | 分裂和加宽提示移到场外，亮圈标出接近挡板的落球 |
| 游戏 · 关卡与成长 | [折光灯港](experiments/README.md#beacon) · [21.13 秒升降台](experiments/index.html?mark=21.13#beacon) | 点亮金旗塔，升起平台。撤销时光路和机关同时回退，八关都可存档重玩 |
| 游戏 · 光影与特效 | [余波街区](experiments/README.md#pulse) · [8.55 秒绿雾](experiments/index.html?mark=8.55#pulse) | 在爆炸后辨认存活目标，用敌机的血量、速度和位移验证四种效果 |

## 从四个实践样板开始

| 开发任务 | 本仓样板 | 先试什么 |
| --- | --- | --- |
| App 开发 · 可中断动画 | [折页观察站](docs/practices/folio-observatory.md) | 三连点，移除再撤销，检查展开状态和焦点 |
| App 开发 · 清单触控 | [星期六去野餐](docs/practices/picnic-list.md) | 点气球，观察上一行是否被误勾 |
| 游戏开发 · 玩法平衡 | [苔桥守望](docs/practices/mossbridge-watch.md) | 首局失败后只换中塔，核对胜局和回放 |
| 游戏开发 · 图层与光影 | [汀岸晚班车](docs/practices/leafstorm-tram.md) | 停在第 4 秒关掉电车，再与原片对照 |

## 按开发方向找作品

| 开发方向 | 先看什么 | 参考入口 |
| --- | --- | --- |
| [App 开发](docs/X-BY-USE.md#app-开发) | 从[唱片小镇](docs/practices/record-town.md)看创作结果写入网址，从[星期六去野餐](docs/practices/picnic-list.md)看清单与反馈 | 9 个方向 · 19 件上架作品 · 130 条 X 参考 · 95 段视频 |
| [游戏开发](docs/X-BY-USE.md#游戏开发) | 从[星光游戏厅](docs/practices/neon-arcade.md)看抓取与重试，从[冰上的灯](docs/practices/ice-lantern.md)看滑行，从[小狗陪我回家](docs/practices/walk-home.md)看互动叙事 | 11 个方向 · 43 件上架作品 · 214 条 X 参考 · 123 段视频 |

[完整 Demo 目录](docs/DEMO-LIST.md) · [近期站外实测与 X 补录](docs/X-AI-CASES.md#2026-12-26-在线实测与补录) · [P0 专项案例](docs/X-AI-CASES.md#2026-12-21-p0-专项检索) · [P1 专项案例](docs/X-AI-CASES.md#2026-12-21-p1-专项检索) · [P2 专项案例](docs/X-AI-CASES.md#2026-12-21-p2-专项检索) · [交互复查与在线体验](docs/X-AI-CASES.md#2026-12-21-交互复查) · [十项在线实测](docs/X-AI-CASES.md#2026-12-21-十项在线实测) · [视频与校验值](docs/REFERENCE-VIDEOS.md) · [X 原帖记录](docs/X-AI-CASES.md) · [灵感来源与许可](DEMO-SOURCES.md) · [规划](docs/PLAN.md) · [交接](docs/HANDOFF.md)

## 快速启动本地展厅

```bash
./serve.sh
# 在浏览器打开终端打印的网址，默认端口为 8788，占用时自动顺延
```

## 展厅里的作品

先选开发方向，再选二级分类和共用标签。例如 `#app/creative` 打开创意交互，`#game/book` 打开互动叙事与绘本。点作品封面或「实践详情」可看实现、实际操作、验证结果和改进方向。展开「查看源码」直接读关键代码，或打开完整文件。「复跑检查与操作记录」保留检查命令和原有记录。

「本仓实践与评估」按实际复评的方向筛选，含下架和仅源码作品的研究记录。「X 站外验证与待补」列出外部案例和缺口。一个作品可跨方向使用。标签只说明可研究的能力，例如《小狐狸，看这里》可研究视线互动，未接入对话模型。

| 作品 | 预览 | 分组 | 技术 | 入口 |
| --- | --- | --- | --- | --- |
| [红叶找春天](./demos/red-leaf-spring/README.md) | <img src="./demos/red-leaf-spring/preview.jpg" width="160" alt="红叶找春天"> | [场景与世界](docs/X-BY-USE.md#场景与世界) · [镜头与运镜](docs/X-BY-USE.md#镜头与运镜) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 纸艺世界来自 Papertrails（MIT） | [启动页面](./demos/red-leaf-spring/index.html) · [实践评估](docs/practices/red-leaf-spring.md) · [说明](./demos/red-leaf-spring/README.md) |
| [独钓寒江雪](./demos/snow-river/README.md) | <img src="./demos/snow-river/preview.jpg" width="160" alt="独钓寒江雪"> | [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @gofelixpy 的作品启发 | [启动页面](./demos/snow-river/index.html) · [实践评估](docs/practices/snow-river.md) · [说明](./demos/snow-river/README.md) |
| [走进秋天](./demos/autumn-walk/README.md) | <img src="./demos/autumn-walk/preview.jpg" width="160" alt="走进秋天"> | [核心玩法](docs/X-BY-USE.md#核心玩法) · [操作与手感](docs/X-BY-USE.md#操作与手感) · [场景与世界](docs/X-BY-USE.md#场景与世界) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @rewind02 的作品启发 | [启动页面](./demos/autumn-walk/index.html) · [实践评估](docs/practices/autumn-walk.md) · [说明](./demos/autumn-walk/README.md) |
| [水琴](./demos/water-koto/README.md) | <img src="./demos/water-koto/preview.jpg" width="160" alt="水琴"> | [创意交互](docs/X-BY-USE.md#创意交互) · [音效与音乐](docs/X-BY-USE.md#音效与音乐) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @KanaWorks_AI 的作品启发 | [启动页面](./demos/water-koto/index.html) · [实践评估](docs/practices/water-koto.md) · [说明](./demos/water-koto/README.md) |
| [唱片小镇](./demos/record-town/README.md) | <img src="./demos/record-town/preview.jpg" width="160" alt="唱片小镇"> | [创意交互](docs/X-BY-USE.md#创意交互) · [完整产品流程](docs/X-BY-USE.md#完整产品流程) · [音效与音乐](docs/X-BY-USE.md#音效与音乐) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @Rainandust 的作品启发 | [启动页面](./demos/record-town/index.html) · [实践评估](docs/practices/record-town.md) · [说明](./demos/record-town/README.md) |
| [雨夜便利店](./demos/rain-store/README.md) | <img src="./demos/rain-store/preview.jpg" width="160" alt="雨夜便利店"> | [核心玩法](docs/X-BY-USE.md#核心玩法) · [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @BilalGreyrat 的作品启发 | [启动页面](./demos/rain-store/index.html) · [实践评估](docs/practices/rain-store.md) · [说明](./demos/rain-store/README.md) |
| [末班地铁](./demos/last-train/README.md) | <img src="./demos/last-train/preview.jpg" width="160" alt="末班地铁"> | [场景与世界](docs/X-BY-USE.md#场景与世界) · [镜头与运镜](docs/X-BY-USE.md#镜头与运镜) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @diegocabezas01 的作品启发 | [启动页面](./demos/last-train/index.html) · [实践评估](docs/practices/last-train.md) · [说明](./demos/last-train/README.md) |
| [星光游戏厅](./demos/neon-arcade/README.md) | <img src="./demos/neon-arcade/preview.jpg" width="160" alt="星光游戏厅"> | [核心玩法](docs/X-BY-USE.md#核心玩法) · [操作与手感](docs/X-BY-USE.md#操作与手感) · [游戏 UI](docs/X-BY-USE.md#游戏-ui) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @teddyaisi 的作品启发 | [启动页面](./demos/neon-arcade/index.html) · [实践评估](docs/practices/neon-arcade.md) · [说明](./demos/neon-arcade/README.md) |
| [月亮船](./demos/moon-boat/README.md) | <img src="./demos/moon-boat/preview.jpg" width="160" alt="月亮船"> | [操作与手感](docs/X-BY-USE.md#操作与手感) · [镜头与运镜](docs/X-BY-USE.md#镜头与运镜) · [音效与音乐](docs/X-BY-USE.md#音效与音乐) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 JungleSilicon 的作品启发 | [启动页面](./demos/moon-boat/index.html) · [实践评估](docs/practices/moon-boat.md) · [说明](./demos/moon-boat/README.md) |
| [冰上的灯](./demos/ice-lantern/README.md) | <img src="./demos/ice-lantern/preview.jpg" width="160" alt="冰上的灯"> | [操作与手感](docs/X-BY-USE.md#操作与手感) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @Ravine_Studios 的作品启发 | [启动页面](./demos/ice-lantern/index.html) · [实践评估](docs/practices/ice-lantern.md) · [说明](./demos/ice-lantern/README.md) |
| [摇一摇](./demos/snow-globe/README.md) | <img src="./demos/snow-globe/preview.jpg" width="160" alt="摇一摇"> | [系统与设备能力](docs/X-BY-USE.md#系统与设备能力) · [创意交互](docs/X-BY-USE.md#创意交互) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @threejs 转发 的作品启发 | [启动页面](./demos/snow-globe/index.html) · [实践评估](docs/practices/snow-globe.md) · [说明](./demos/snow-globe/README.md) |
| [火星游乐场](./demos/mars-playground/README.md) | <img src="./demos/mars-playground/preview.jpg" width="160" alt="火星游乐场"> | [场景与世界](docs/X-BY-USE.md#场景与世界) · [镜头与运镜](docs/X-BY-USE.md#镜头与运镜) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @apekshik 的作品启发 | [启动页面](./demos/mars-playground/index.html) · [实践评估](docs/practices/mars-playground.md) · [说明](./demos/mars-playground/README.md) |
| [小蜗牛的星球](./demos/moss-ball/README.md) | <img src="./demos/moss-ball/preview.jpg" width="160" alt="小蜗牛的星球"> | [场景与世界](docs/X-BY-USE.md#场景与世界) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @cfenghub 的作品启发 | [启动页面](./demos/moss-ball/index.html) · [实践评估](docs/practices/moss-ball.md) · [说明](./demos/moss-ball/README.md) |
| [五桶蜂蜜](./demos/honey-path/README.md) | <img src="./demos/honey-path/preview.jpg" width="160" alt="五桶蜂蜜"> | [核心玩法](docs/X-BY-USE.md#核心玩法) · [关卡与成长](docs/X-BY-USE.md#关卡与成长) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @Zedumoff 的作品启发 | [启动页面](./demos/honey-path/index.html) · [实践评估](docs/practices/honey-path.md) · [说明](./demos/honey-path/README.md) |
| [石头巨人睡着了](./demos/stone-giant/README.md) | <img src="./demos/stone-giant/preview.jpg" width="160" alt="石头巨人睡着了"> | [核心玩法](docs/X-BY-USE.md#核心玩法) · [场景与世界](docs/X-BY-USE.md#场景与世界) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @threejs 展示的作品启发 | [启动页面](./demos/stone-giant/index.html) · [实践评估](docs/practices/stone-giant.md) · [说明](./demos/stone-giant/README.md) |
| [嘘，小王子睡着了](./demos/hush-castle/README.md) | <img src="./demos/hush-castle/preview.jpg" width="160" alt="嘘，小王子睡着了"> | [核心玩法](docs/X-BY-USE.md#核心玩法) · [音效与音乐](docs/X-BY-USE.md#音效与音乐) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @sunset_evm 的微缩塔防启发 | [启动页面](./demos/hush-castle/index.html) · [实践评估](docs/practices/hush-castle.md) · [说明](./demos/hush-castle/README.md) |
| [太阳，等等我](./demos/hippo-run/README.md) | <img src="./demos/hippo-run/preview.jpg" width="160" alt="太阳，等等我"> | [操作与手感](docs/X-BY-USE.md#操作与手感) · [角色与动画](docs/X-BY-USE.md#角色与动画) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @jony_palino 的河马跑步动画启发 | [启动页面](./demos/hippo-run/index.html) · [实践评估](docs/practices/hippo-run.md) · [说明](./demos/hippo-run/README.md) |
| [转一转，江南](./demos/paper-fan/README.md) | <img src="./demos/paper-fan/preview.jpg" width="160" alt="转一转，江南"> | [创意交互](docs/X-BY-USE.md#创意交互) · [交互动效](docs/X-BY-USE.md#交互动效) · [音效与音乐](docs/X-BY-USE.md#音效与音乐) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @Rainandust 的唱片机水乡启发 | [启动页面](./demos/paper-fan/index.html) · [实践评估](docs/practices/paper-fan.md) · [说明](./demos/paper-fan/README.md) |
| [云上的小神社](./demos/cloud-shrine/README.md) | <img src="./demos/cloud-shrine/preview.jpg" width="160" alt="云上的小神社"> | [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @noireservoir 的 Niwa 浮岛启发 | [启动页面](./demos/cloud-shrine/index.html) · [实践评估](docs/practices/cloud-shrine.md) · [说明](./demos/cloud-shrine/README.md) |
| [小猫挤一挤](./demos/cat-nap/README.md) | <img src="./demos/cat-nap/preview.jpg" width="160" alt="小猫挤一挤"> | [核心玩法](docs/X-BY-USE.md#核心玩法) · [操作与手感](docs/X-BY-USE.md#操作与手感) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @IndieGameJoe 的猫咪排座玩法启发 | [启动页面](./demos/cat-nap/index.html) · [实践评估](docs/practices/cat-nap.md) · [说明](./demos/cat-nap/README.md) |
| [等末班车](./demos/last-bus/README.md) | <img src="./demos/last-bus/preview.jpg" width="160" alt="等末班车"> | [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [场景与世界](docs/X-BY-USE.md#场景与世界) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @AnasAbdin 的八色像素画启发 | [启动页面](./demos/last-bus/index.html) · [实践评估](docs/practices/last-bus.md) · [说明](./demos/last-bus/README.md) |
| [借一点火](./demos/ember-town/README.md) | <img src="./demos/ember-town/preview.jpg" width="160" alt="借一点火"> | [光影与特效](docs/X-BY-USE.md#光影与特效) · [场景与世界](docs/X-BY-USE.md#场景与世界) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @danjan_design 的 Ember Forge 小镇启发 | [启动页面](./demos/ember-town/index.html) · [实践评估](docs/practices/ember-town.md) · [说明](./demos/ember-town/README.md) |
| [旧电脑里的小芽](./demos/old-screen/README.md) | <img src="./demos/old-screen/preview.jpg" width="160" alt="旧电脑里的小芽"> | [创意交互](docs/X-BY-USE.md#创意交互) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @eddietree 的复古像素林中场景启发 | [启动页面](./demos/old-screen/index.html) · [实践评估](docs/practices/old-screen.md) · [说明](./demos/old-screen/README.md) |
| [小红鸟和松树](./demos/snow-pine/README.md) | <img src="./demos/snow-pine/preview.jpg" width="160" alt="小红鸟和松树"> | [角色与动画](docs/X-BY-USE.md#角色与动画) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @madebywild 的水彩树启发 | [启动页面](./demos/snow-pine/index.html) · [实践评估](docs/practices/snow-pine.md) · [说明](./demos/snow-pine/README.md) |
| [水洼那边](./demos/puddle-hop/README.md) | <img src="./demos/puddle-hop/preview.jpg" width="160" alt="水洼那边"> | [光影与特效](docs/X-BY-USE.md#光影与特效) · [操作与手感](docs/X-BY-USE.md#操作与手感) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Canvas 像素 · 用 OpenPixel 水洼倒影的 MIT 画法 | [启动页面](./demos/puddle-hop/index.html) · [实践评估](docs/practices/puddle-hop.md) · [说明](./demos/puddle-hop/README.md) |
| [风来了](./demos/pinwheel-wind/README.md) | <img src="./demos/pinwheel-wind/preview.jpg" width="160" alt="风来了"> | [光影与特效](docs/X-BY-USE.md#光影与特效) · [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Canvas 像素 · 受 SpriteCook 风中像素树教程启发 | [启动页面](./demos/pinwheel-wind/index.html) · [实践评估](docs/practices/pinwheel-wind.md) · [说明](./demos/pinwheel-wind/README.md) |
| [鸟妈妈回家](./demos/beech-nest/README.md) | <img src="./demos/beech-nest/preview.jpg" width="160" alt="鸟妈妈回家"> | [场景与世界](docs/X-BY-USE.md#场景与世界) · [音效与音乐](docs/X-BY-USE.md#音效与音乐) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @threejs 分享的榉林作品启发 | [启动页面](./demos/beech-nest/index.html) · [实践评估](docs/practices/beech-nest.md) · [说明](./demos/beech-nest/README.md) |
| [星期六去野餐](./demos/picnic-list/README.md) | <img src="./demos/picnic-list/preview.jpg" width="160" alt="星期六去野餐"> | [UI 视觉设计](docs/X-BY-USE.md#ui-视觉设计) · [数据与信息展示](docs/X-BY-USE.md#数据与信息展示) · [交互动效](docs/X-BY-USE.md#交互动效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | 网页 · 用 Looseleaf 的 MIT 手绘引擎 | [启动页面](./demos/picnic-list/index.html) · [实践评估](docs/practices/picnic-list.md) · [说明](./demos/picnic-list/README.md) |
| [海上的大个子](./demos/sea-giant/README.md) | <img src="./demos/sea-giant/preview.jpg" width="160" alt="海上的大个子"> | [场景与世界](docs/X-BY-USE.md#场景与世界) · [角色与动画](docs/X-BY-USE.md#角色与动画) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @chongdashu 的 Tidebreaker 启发 | [启动页面](./demos/sea-giant/index.html) · [实践评估](docs/practices/sea-giant.md) · [说明](./demos/sea-giant/README.md) |
| [星星隧道](./demos/star-tunnel/README.md) | <img src="./demos/star-tunnel/preview.jpg" width="160" alt="星星隧道"> | [镜头与运镜](docs/X-BY-USE.md#镜头与运镜) · [操作与手感](docs/X-BY-USE.md#操作与手感) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @yugen_matuni 的 Keraunos 启发 | [启动页面](./demos/star-tunnel/index.html) · [实践评估](docs/practices/star-tunnel.md) · [说明](./demos/star-tunnel/README.md) |
| [雪地里长出了翅膀](./demos/snow-angels/README.md) | <img src="./demos/snow-angels/preview.jpg" width="160" alt="雪地里长出了翅膀"> | [角色与动画](docs/X-BY-USE.md#角色与动画) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Canvas 像素 · 受 @dmitri_builds 的雪天使像素动画启发 | [启动页面](./demos/snow-angels/index.html) · [实践评估](docs/practices/snow-angels.md) · [说明](./demos/snow-angels/README.md) |
| [一串会唱歌的果子](./demos/singing-fruit/README.md) | <img src="./demos/singing-fruit/preview.jpg" width="160" alt="一串会唱歌的果子"> | [音效与音乐](docs/X-BY-USE.md#音效与音乐) · [创意交互](docs/X-BY-USE.md#创意交互) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @threejs 转发的红光洞窟启发 | [启动页面](./demos/singing-fruit/index.html) · [实践评估](docs/practices/singing-fruit.md) · [说明](./demos/singing-fruit/README.md) |
| [天上的大鱼](./demos/sky-fish/README.md) | <img src="./demos/sky-fish/preview.jpg" width="160" alt="天上的大鱼"> | [场景与世界](docs/X-BY-USE.md#场景与世界) · [镜头与运镜](docs/X-BY-USE.md#镜头与运镜) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @crtvTeknologist 的浮空城市启发 | [启动页面](./demos/sky-fish/index.html) · [实践评估](docs/practices/sky-fish.md) · [说明](./demos/sky-fish/README.md) |
| [开进花树的电车](./demos/blossom-tram/README.md) | <img src="./demos/blossom-tram/preview.jpg" width="160" alt="开进花树的电车"> | [镜头与运镜](docs/X-BY-USE.md#镜头与运镜) · [场景与世界](docs/X-BY-USE.md#场景与世界) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @pradeepXkapoor 的高斯泼溅小场景启发 | [启动页面](./demos/blossom-tram/index.html) · [实践评估](docs/practices/blossom-tram.md) · [说明](./demos/blossom-tram/README.md) |
| [驮着家的老乌龟](./demos/turtle-house/README.md) | <img src="./demos/turtle-house/preview.jpg" width="160" alt="驮着家的老乌龟"> | [场景与世界](docs/X-BY-USE.md#场景与世界) · [角色与动画](docs/X-BY-USE.md#角色与动画) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Three.js · 受 @pradeepXkapoor 的高斯泼溅小场景启发 | [启动页面](./demos/turtle-house/index.html) · [实践评估](docs/practices/turtle-house.md) · [说明](./demos/turtle-house/README.md) |
| [飞机眨眨眼](./demos/dusk-plane/README.md) | <img src="./demos/dusk-plane/preview.jpg" width="160" alt="飞机眨眨眼"> | [光影与特效](docs/X-BY-USE.md#光影与特效) · [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Canvas 2D · 插画由 OpenAI 图像模型生成 · 受 @threejs 转发的雨后小巷启发 | [启动页面](./demos/dusk-plane/index.html) · [实践评估](docs/practices/dusk-plane.md) · [说明](./demos/dusk-plane/README.md) |
| [圆盘里的小池塘](./demos/deer-pond/README.md) | <img src="./demos/deer-pond/preview.jpg" width="160" alt="圆盘里的小池塘"> | [光影与特效](docs/X-BY-USE.md#光影与特效) · [创意交互](docs/X-BY-USE.md#创意交互) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Canvas 2D · 插画由 OpenAI 图像模型生成 · 受 @pradeepXkapoor 的高斯泼溅小场景启发 | [启动页面](./demos/deer-pond/index.html) · [实践评估](docs/practices/deer-pond.md) · [说明](./demos/deer-pond/README.md) |
| [对面也有一颗心](./demos/cocoa-window/README.md) | <img src="./demos/cocoa-window/preview.jpg" width="160" alt="对面也有一颗心"> | [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [交互动效](docs/X-BY-USE.md#交互动效) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Canvas 2D · 插画由 OpenAI 图像模型生成 · 受 @okno_studio 的雪夜窗景启发 | [启动页面](./demos/cocoa-window/index.html) · [实践评估](docs/practices/cocoa-window.md) · [说明](./demos/cocoa-window/README.md) |
| [小红点去哪儿](./demos/red-dot/README.md) | <img src="./demos/red-dot/preview.jpg" width="160" alt="小红点去哪儿"> | [交互动效](docs/X-BY-USE.md#交互动效) · [角色与动画](docs/X-BY-USE.md#角色与动画) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Canvas 2D · 插画由 OpenAI 图像模型生成 · 受 @notjazii 的动效短片启发 | [启动页面](./demos/red-dot/index.html) · [实践评估](docs/practices/red-dot.md) · [说明](./demos/red-dot/README.md) |
| [小狐狸，看这里](./demos/fox-face/README.md) | <img src="./demos/fox-face/preview.jpg" width="160" alt="小狐狸，看这里"> | [AI 与角色陪伴](docs/X-BY-USE.md#ai-与角色陪伴) · [角色与动画](docs/X-BY-USE.md#角色与动画) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | WebGL 网格变形 · 插画由 OpenAI 图像模型生成 · 参照 Mesh Avatar Studio | [启动页面](./demos/fox-face/index.html) · [实践评估](docs/practices/fox-face.md) · [说明](./demos/fox-face/README.md) |
| [小狗陪我回家](./demos/walk-home/README.md) | <img src="./demos/walk-home/preview.jpg" width="160" alt="小狗陪我回家"> | [角色与动画](docs/X-BY-USE.md#角色与动画) · [互动叙事与绘本](docs/X-BY-USE.md#互动叙事与绘本) | Canvas 2D · 插画由 OpenAI 图像模型生成 · 受 Getting There 启发 | [启动页面](./demos/walk-home/index.html) · [实践评估](docs/practices/walk-home.md) · [说明](./demos/walk-home/README.md) |
| [风中像素林](./demos/wind-pixel-forest/README.md) (`D14`) | <img src="./demos/wind-pixel-forest/preview.jpg" width="160" alt="风中像素林"> | [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [光影与特效](docs/X-BY-USE.md#光影与特效) · [音效与音乐](docs/X-BY-USE.md#音效与音乐) | Canvas 2D 整数像素渲染 · 有向阵风物理 · Web Audio | [启动页面](./demos/wind-pixel-forest/index.html) · [实践评估](docs/practices/wind-pixel-forest.md) · [说明](./demos/wind-pixel-forest/README.md) |
| [候潮 · 岬角观察室](./demos/tide-headland/README.md) (`D08 / D13`) | <img src="./demos/tide-headland/preview.jpg" width="160" alt="候潮 · 岬角观察室"> | [情绪与氛围](docs/X-BY-USE.md#情绪与氛围) · [交互动效](docs/X-BY-USE.md#交互动效) · [音效与音乐](docs/X-BY-USE.md#音效与音乐) | 厚涂三联画混合 · 静谧天气叠加 · Web Audio | [启动页面](./demos/tide-headland/index.html) · [实践评估](docs/practices/tide-headland.md) · [说明](./demos/tide-headland/README.md) |

**只有源码、不进展厅：**[洛杉矶雨夜](docs/practices/rain-in-la.md)（Three.js 复刻 Eddie Lee 的雨夜街景运镜；纹理取自原片，原片不能再分发，要自备合法副本在本地构建）。

**研究中、尚未进入展厅：** [汀岸晚班车 · C 研究版](docs/practices/leafstorm-tram.md) · [离线启动](./demos/leafstorm-tram/index.html)（从静画拆出可动图层，模拟阵风、落叶、电车、水面与环境音；已做桌面/模拟触屏自检，画质与真手机未终验）。

**已下架，代码还在：**[林间一瞥](./demos/woodland-glimpse/README.md)（由《小狐狸，看这里》替换）、[渡影](./demos/duying-puddle/README.md)、[Saltmarsh 纸艺立体书](./demos/saltmarsh-papercraft/README.md)、[苔桥守望](./demos/mossbridge-watch/README.md)、[雾里航路](./demos/fog-harbour/README.md)、[穿谷巡检](./demos/canyon-inspection/README.md)、[窗边的四个座位](./demos/four-window-seats/README.md)、[折页观察站](./demos/folio-observatory/README.md)、[原初点云匣 · 3D Gaussian Splatting](./demos/coastal-cairn-splat/README.md)。

## 维护分类

[本仓评估](practice.mjs)收录四个手写样板和下架复评，并合并[逐项实践数据](practice-cases.mjs)。每件作品要有实现方法、操作、观察、改进方向、源码文件及定位、检查命令和对应的 [agent-skills](https://github.com/luckyboy19900916/agent-skills/tree/main/skills)。只把实际测到的方向放进 `areas`。关联技能供复用时参考。

逐项实践页由数据生成，修改 `practice-cases.mjs` 后重新生成即可。手写样板设 `sample: true`，在 `docs/practices/<目录名>.md` 补充复现实验、版本和技能链接。保留失败样本，只提交有权公开的本仓画面。

上架状态取自 `works`，作品终验按[规划](docs/PLAN.md#目标)执行。本仓复评与 X 站外验证独立。下架作品仍可用于技术研究，复评不改变上架状态。

[分类数据](catalog.mjs)记录方向、共用标签、Demo 状态和帖子关联。新增作品同步更新展厅的 `gallery.js` 与本页，新增视频只在[视频表](docs/REFERENCE-VIDEOS.md)登记帖子、文件名和校验值。按帖子 ID 关联。同一视频的多个来源写在同一行，一帖多段分别保留。站外入口可附实测日期和具体操作。只有同一案例满足整项目标时，才在方向末尾填写其帖子 ID，生成器会把该方向移到已验证案例。三件未确认独立 X 帖的旧作见[最早的 11 个作品](DEMO-SOURCES.md#最早的-11-个作品)。

试验在 [cases.js](experiments/cases.js) 中维护，按原帖 ID 继承分类与标签。运行 `node --test experiments/test.mjs` 检查交互。构建本机目录时，已有匹配录屏的案例会生成同屏复核页，按动作对齐、逐段反馈。原片、录屏与个人反馈留在本机。[复核方式](experiments/README.md#怎么对照)

运行 `node scripts/build-catalog.mjs` 生成逐项实践页、本仓实践索引、Demo 总表、分类索引和站外待补清单。运行 `node scripts/build-catalog.mjs ~/demo-references` 时，脚本还会核对各批次文件和 SHA-256，成功后重建该目录的 `index.html`（X 参考、Demo 目录、本机视频三张可筛选表）及两份 CSV。本机总表可按 P0、P1、P2 筛选。在 Demo 目录可筛选「本仓已复评」或「实践样板」，在 X 参考可筛选「站外有操作实测」或「站外整项已验证」。视频不提交。共用标签包括美术资产、动画制作、AI 制作流程、声音设计、技术实现、工程质量。

## 共享零依赖模块（`shared/`）

- `shared/audio-engine.js`：统一 Web Audio 总线、软限幅、静音与自动解锁。
- `shared/feel-engine.js`：命中顿帧、创伤平方镜头震动、挤压拉伸与 `prefers-reduced-motion` 保护。
- `shared/soundscapes/`：各作品专属程序化拟音与自适应声景。
- 运行共享模块自检：`node shared/verify-shared.mjs`（21/21 断言通过）。

## 自检

不同作品的检查方法见[本仓实践与评估](docs/PRACTICE.md)和各自说明。多数可以用 Node 直接运行，例如 `node demos/red-leaf-spring/verify.mjs`。脚本只验证覆盖到的条件。画面、手感和可理解性还要实际观察。

## 诚实边界与许可说明

- **未证明边界**：自动化实机验收不等同于人类盲测体验；真实物理手机触屏/散热、长时间运行稳定性与系统级读屏（VoiceOver）需后续人工实机体验补充。
- **许可与署名**：本仓库代码与原创资产采用 [MIT License](./LICENSE)，另含 Papertrails（《红叶找春天》）、three.js（MIT）和霞鹜文楷（OFL）。各条目 `README.md` 均明确区分外部灵感来源与本仓原创实现；严禁将未获再分发许可的第三方原版素材或视频提交入库。
