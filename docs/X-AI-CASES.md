# X 案例：AI 方法、互动作品和工具

[按 App 开发和游戏开发查找](X-BY-USE.md) · [按文件查视频](REFERENCE-VIDEOS.md)

本页保留历次 341 条 X 帖的原始记录。[分类索引](X-BY-USE.md)另含[《洛杉矶雨夜》源码说明](../demos/rain-in-la/README.md#来源与素材)中的 3 条来源，共 344 条。

## 2026-12-26 在线实测与补录

[按优先级查看余项](GAPS.md) · [本批视频与校验值](REFERENCE-VIDEOS.md#2026-12-26-交互案例与历史视频补录)

新增 42 个帖子 ID，含 10 条有操作记录的入口、10 条待验证入口、22 条素材或方法。以北京时间 12 月 19 日至 26 日检索的近期公开项目为主，另补历史遗漏。日期为发帖日，模型和分工依作者陈述，未从域名或画面推测。

本轮达标的是创意交互（Picorn）、数据与信息展示（Kobira）、核心玩法（Gatecrash）。验证范围限桌面浏览器，触控用浏览器模拟，断网在独立会话中切换。未在手机上测性能，也未验证素材可再发布。

**复测已有 P2 案例**　[Flappy Modiji 暂停与换难度重开 · Gemini Helium](https://x.com/NitinNotNeutral/status/2134344278264758654) · [在线体验](https://flappy-modiji-v2.vercel.app)。390 × 750 模拟窗口，浏览器设置 240 ms 延迟、每秒下载 160,000 字节。新会话加载后点按起飞，按 P 进入 PAUSED，再断网点 RESUME。游戏继续，落地显示 GAME OVER，点 PLAY AGAIN 回到 GET READY，浏览器仍离线。只测已加载页面，未测冷启动离线、分包策略或存档迁移。

### 操作实测

| 方向 | 发布 | 原帖与入口 | 操作结果或观察范围 |
| --- | --- | --- | --- |
| P0 UI 视觉设计 | 12-25 | [affectUI 智能体组件与主题](https://x.com/Ethanm876/status/2136153179528262021) · [站外入口](https://affectui.com) | 从资源合集进入 affectUI，选择 Dark theme，再切回 Light theme。网页背景从 RGB(18, 18, 19) 变为白色。未测原生动态字号。 |
| P0 交互动效 | 12-24 | [Scrolltide 动效组件预览](https://x.com/himanshubuildss/status/2136074468669948355) · [站外入口](https://scrolltide.co/components) | 进 Components，打开 Noodle Counter。页面地址增加预览锚点，关闭后回到组件列表。预览内容是视频，未把视频中的点餐动作计为实测。 |
| P0 UI 视觉设计 | 12-24 | [SVGL 图标搜索与空状态](https://x.com/aadarshhx8/status/2136059405435294162) · [站外入口](https://svgl.app) | 在 SVGL 查 Playwright，切换星标后复原。输入无匹配字符串后显示 SVG not found。仅在隔离网页内测试，未取用品牌素材。 |
| P0 核心玩法 | 12-26 | [Gatecrash 弹球破砖 · Gemini Helium](https://x.com/python_spaces/status/2136519393626722422) · [站外入口](https://afizs.github.io/ai-space/games/gatecrash) | 偏射丢球后 ATTEMPT 从 01 变 02。另开一局，先居中发射，再向窄口两侧微调挡板和出球时机，清除数跨尝试保留，触发 MULTI-BALL +3。第 5 次尝试显示 RING CLEARED 和 1484 / 1484。点 PLAY AGAIN 回到 0 块、1 球、尝试 01，再次偏射后变 02。失败以丢球结束该次尝试计，未出现独立败局画面。 |
| P0 操作与手感 | 12-25 | [Desi Arcade 街头板球 · Opus 5.6](https://x.com/ParikshitK_/status/2136487817970950423) · [站外入口](https://pkhanna123.github.io/desi-arcade/) | 进入 Gully Six，按空格挥棒时看到 Early，比分到 1/0，漏球后变成 1/1。按 P 出现 Paused 和 Resume。未验证输入参数联调。 |
| P1 创意交互 | 12-24 | [Picorn 触控图层编辑与 PNG 导出](https://x.com/dt_sqr/status/2136122559183622653) · [站外入口](https://picorn.com/vector-editor) | 从 Start editing vectors 选 Continue without an account。浏览器模拟触控新增矩形并拖动底图，先撤销位移，再撤销矩形，重做后图层数从 9 降至 8 又回到 9。点 Download PNG，选 Current 导出一页，解码确认 1080 × 1350，矩形仍在。原帖另演示 SVG 布尔运算，本次没测该路径。 |
| P1 数据与信息展示 | 12-24 | [Basr 现场工单与分组看板](https://x.com/basrofficial/status/2136045444233154764) · [站外入口](https://basr.app/dashboard?demo=1) | 打开阿拉伯语示例看板，在需介入列表点 WO-002 所在行，跳到对应场地的会话页，看到检查单和工单操作。未接单、派单或发消息。 |
| P1 数据与信息展示 | 12-20 | [Kobira 现金流报表与明细](https://x.com/only1phantom_/status/2134343770099298498) · [站外入口](https://kobira.vercel.app) | Try demo 进入本机示例，选 Reports → Custom。12 月 24 至 26 日收入 21,000、支出 2,000、净额 19,000 NGN。点 24 日柱打开 Breakdown，看到 12,000 的未付订单。改为 11 月 3 至 4 日，收支归零，出现无收支提示。全部欠款仍保留，和当期现金流分列。 |
| P2 系统与设备能力 | 12-19 | [TaskPilot 通知与任务入口](https://x.com/ps_commits/status/2134278543979008189) · [站外入口](https://taskpilot-ivory.vercel.app) | 隔离浏览器预设通知权限 denied。选 Demo Member，铃铛显示 No notifications yet。首页待办 Open task 转到 /tasks，成员设置页显示资料锁定。验证了站内入口，未触发系统推送、锁屏或通知深链。 |
| P2 完整产品流程 | 12-19 | [Cuaderno del fiado 离线赊账簿](https://x.com/santizapatadev/status/2134072033814388851) · [站外入口](https://cuaderno-del-fiado.vercel.app) | 断网后用示例建店，首次进入未缓存详情时地址改变但仍显示列表。联网加载示例客户后再次断网，点 Fiar 记入 1,000，余额从 62,000 变 63,000。联网刷新后金额和新增记录仍在。只修改隔离样例，未发送提醒，未测跨账号恢复。 导航复测用 375 × 588 窗口，从首次填写店名进空首页，选 Ver un ejemplo，滚动列表后点客户详情。浏览器返回两次各恢复到 174 和 293 px，应用内 Volver 则把 202 px 重置到顶部。 |

### 入口与未验证环节

| 方向 | 发布 | 原帖与入口 | 操作结果或观察范围 |
| --- | --- | --- | --- |
| P0 交互动效 | 12-25 | [Tap to Park 车位预览 · Opus 5.6](https://x.com/nicoovance/status/2136472649240818016) · [站外入口](https://nico-park.pages.dev) | 作者展示点车位预览、再次点按改变朝向、自动泊车。需另测滑动取消和减少动态效果。 |
| P1 数据与信息展示 | 12-25 | [会议室占用时间轴 · Opus 5.6](https://x.com/leoglisteningx/status/2136326944614727907) · [站外入口](https://app.teable.ai/t/tplFUnI3my3t081at6h) | 视频展示拖动太阳切换房间占用。模板入口停在站点安全验证页，未进应用。 |
| P1 AI 与角色陪伴 | 12-24 | [Yap 智能体语音通知](https://x.com/neethanwu/status/2135856275837878414) · [站外入口](https://neethanwu.com/yap) | 产品页提供给 Mac 智能体添加语音的安装方法。本次只看说明，未安装或验证语音打断。 |
| P1 互动叙事与绘本 | 12-26 | [Megacity 都市侦探 · Opus 5.6](https://x.com/FxLegi57679/status/2136626986797940823) · [站外入口](https://synagy.org/megacity) | 触控环境提示需要电脑或手柄，桌面复测时页面超时。未确认分支、章节和存档。 |
| P1 场景与世界 | 12-26 | [Bonsai Island 三维盆景 · Opus 5.6](https://x.com/AndresA_Dev/status/2136607225519157538) · [站外入口](https://andres-aguilar-dev.github.io/bonsai-island/) | 原帖展示悬浮岛、花树和瀑布，作者称使用 Three.js。未证明横向视差。 |
| P1 镜头与运镜 | 12-26 | [Detour 陆路与水上跟拍 · Opus 5.6](https://x.com/DhyanRajesh23/status/2136568950242803768) · [站外入口](https://detour-game.pages.dev) | 观察开车过渡到水面载具的视点切换，作者提到 Blender 和 Three.js。 |
| P1 光影与特效 | 12-26 | [Mud Wheels 越野天气 · Opus 5.6](https://x.com/mindblown_ai/status/2136566013315747911) · [站外入口](https://mud-wheels.mindblown.ai) | 原帖有泥地、雨雪及闪电。未测同机强度和低端设备帧耗。 |
| P1 镜头与运镜 | 12-20 | [Long Way Home 城市驾驶 · Astra 6.3](https://x.com/ankan_coder/status/2134518261878530411) · [站外入口](https://long-way-home-hooghly.trueoatmeal256.chatgpt.site) | 作者说明使用真实道路数据。可对照高架桥下和街道的跟车视角，遮挡恢复待核。 |
| P1 角色与动画 | 12-20 | [Kirie 单图角色绑定 · Astra 6.3 与 Opus 5.6 等](https://x.com/StudioHeadpats/status/2134383070299947252) · [站外入口](https://francesco149.github.io/kirie/) | 作者将识图和后续绑定归于不同模型。只作制作流程线索，原帖角色未复用。 |
| P2 游戏 UI | 12-25 | [SUNEATER 护盾与激光 · Opus 5.6](https://x.com/MichaelH1203/status/2136326684886643017) · [站外入口](https://suneater.huutran.dev) | 原帖展示飞船战斗、能量盾和月面地图。触控商店与背包未核。 |

### 画面与方法参考

| 方向 | 发布 | 原帖与入口 | 操作结果或观察范围 |
| --- | --- | --- | --- |
| P0 UI 视觉设计 | 12-25 | [开源组件选型清单](https://x.com/wuyi_ai/status/2136383194429640867) | 原帖包括 [Sonner](https://github.com/emilkowalski/sonner)、[cmdk](https://github.com/dip/cmdk) 和 [Input OTP](https://github.com/guilhermerodz/input-otp)，可对照消息、命令面板及验证码输入。未复跑仓库。 |
| P0 UI 视觉设计 | 12-25 | [DesignCode 设计技能目录演示](https://x.com/Kira199601/status/2136215841532166205) | 页面、三维与游戏设计的制作方法索引，未核目录数量和许可。 |
| P0 交互动效 | 12-24 | [深色界面的八种微动状态](https://x.com/guanmo_ai/status/2136067363103473812) | 暗底卡片中的状态图标与活动指示，适合比较亮度、运动幅度和留白。 |
| P0 UI 视觉设计 | 12-24 | [柔和渐变配色组图](https://x.com/guanmo_ai/status/2135919388473913687) | 配色与背景层次参考，图集无视频。 |
| P0 交互动效 | 12-23 | [浅色卡片与进度动效](https://x.com/guanmo_ai/status/2135627967653109920) | 对照卡片排列、数值进度与局部变化。 |
| P1 情绪与氛围 | 12-25 | [秋叶雨巷与地面倒影](https://x.com/reef2022/status/2136149949423259830) | 观察暖叶、灯光与湿地反射的色温关系。 |
| P1 情绪与氛围 | 12-25 | [夜巷双灯与雨幕](https://x.com/reef2022/status/2136149174404120873) | 低照度街巷中两盏灯的明暗和地面反光。 |
| P1 情绪与氛围 | 12-23 | [雨中树下小店](https://x.com/bless1401/status/2135706865266983111) | 对照店内暖光与街面冷色积水。 |
| P1 情绪与氛围 | 12-21 | [林下逆光夜路](https://x.com/natureegloomy/status/2134786557601108302) | 单一亮区配合暗色树影，观察近景边缘的可读性。 |
| P1 情绪与氛围 | 12-20 | [雪夜街灯与暖窗](https://x.com/Blackwhitejk50/status/2134587612631343333) | 比较两种光源与前景落雪层次。 |
| P1 场景与世界 | 12-26 | [海边城市与街角物件 · 英文帖](https://x.com/TurtleBeeSharma/status/2136515691012657409) | 与中文帖媒体 ID 及文件摘要相同，保留第二个出处。 |
| P1 场景与世界 | 12-25 | [海边城市与街角物件](https://x.com/tonysongm1pr/status/2136341891931398524) | 沿海店面、透明挂饰及路牌的近景切换。与同片英文帖共用一个文件，未认定首发归属。 |
| P1 场景与世界 | 12-25 | [像素林地的树干遮挡](https://x.com/okno_studio/status/2136183061767143611) | 暗色前景树干与林内亮区构成纵深，画面不证明可操作视差。 |
| P1 场景与世界 | 12-25 | [月牙拱门与微型建筑](https://x.com/gin1910410/status/2136141357601464814) | 看彩色轮廓和小比例空间，仅凭画面无法判断是否实时三维。 |
| P1 场景与世界 | 12-23 | [铁路站台与城市远景](https://x.com/sasami_lost/status/2135695664965165326) | 栏杆、站棚和远处天际线的分层构图。 |
| P1 场景与世界 | 12-23 | [潮汐与礁石间的像素角色](https://x.com/coinsinkstudio/status/2135457848880721986) | 看浪花前景如何盖过礁石，以及角色与水面亮度的对比。 |
| P1 场景与世界 | 12-22 | [Neighbourless 水中小屋](https://x.com/5tr4n0/status/2135372483356131733) | 前景框景、水中建筑和倒影的空间关系。 |
| P1 光影与特效 | 12-22 | [云隙光与水面小船](https://x.com/wardat_alrooh/status/2135270675132903893) | 大面积暗云下用局部亮区引导视线，未判断渲染方法。 |
| P1 光影与特效 | 12-22 | [蓝色林间光束](https://x.com/pcjusthere/status/2135237394047926506) | 用树影边缘比较入射光和地面亮斑。 |
| P1 光影与特效 | 12-05 | [Three.js 深蓝空间灯光](https://x.com/threejs/status/2128987240076615798) | 局部蓝光、发光物和暗部轮廓的对照。未核源码及可玩版本。 |
| P1 角色与动画 | 12-03 | [横向小猫与尾巴摆动](https://x.com/Jung_Que/status/2128350428756922674) | 看角色移动时尾巴弯曲与拖后幅度，未核绑定实现。 |
| P1 光影与特效 | 11-22 | [环形粒子聚成光树 · Claude](https://x.com/Baby512611/status/2124504743238349055) | 视频中粒子由环形聚成树状，原帖提及 Claude，未注明版本。 |

## 2026-12-24 X 链接查漏

本轮对照主线原有 242 个帖子 ID，补录 60 条（9 条为 12 月 22 日以来发布，51 条为更早遗漏）。补充公开作品与开发方法入口；按帖子 ID 去重，已归档的落叶电车研究原帖不重复。

条目依据公开帖文或来源页面标题；视觉参考、作者声明、方法线索均与已独立实测的可玩版本分开。站外入口为作者提供，未点击测试；未实测、未核授权、未下载本轮视频，不判断制作质量。低信息量与无关条目不计入索引。

### 近期新帖

| 发布日期（北京时间） | 方向 | X 原帖 | 研究价值与证据边界 |
| --- | --- | --- | --- |
| 12-24 | 情绪与氛围 | [像素夜车与雪夜](https://x.com/Vixit_art/status/2135893512923029510) | 像素艺术夜车，适合研究夜间车窗和安静移动的气氛；仅原帖文字及媒体入口。 |
| 12-22 | 创意交互 | [One Square Metre 微缩三维画面 · Astra 6.3](https://x.com/pradeepXkapoor/status/2135257487913910450) · [作者提供的在线入口](https://one-square-metre.lazypers.chatgpt.site) | 作者标明 Three.js 与 Astra 6.3，提供体验和提示词；场景交互尚未实测。 |
| 12-23 | 场景与世界 | [十组独立游戏场景光照和分层配色](https://x.com/noahduck283/status/2135691384392933883) | 作者提供游戏场景参考组，可对照光照、前中后景配色；不视为本项目的可玩 Demo。 |
| 12-23 | 交互动效 | [会动的极简艺术 14](https://x.com/PSYPHM/status/2135661708710437190) | 动态极简艺术参考，适合观察少量元素的动势与留白。 |
| 12-23 | 场景与世界 | [日式动漫场景到 Blender 的制作流程](https://x.com/Saccc_c/status/2135658480812126402) | 作者分享从 Midjourney 参考图到 Blender 的制作提示词，未复跑。 |
| 12-23 | 情绪与氛围 | [诗意梦境视频参考](https://x.com/MannaAGI/status/2135608498960621807) | 帖文称其为诗意梦境视频；具体构图与交互未核。 |
| 12-22 | 情绪与氛围 | [冬至清晨古寺意境](https://x.com/SICTWen/status/2135203106527056038) | 以晨光、高林、古寺为主题；适合场景氛围参考，非交互证明。 |
| 12-22 | 情绪与氛围 | [宁静壁纸视觉参考](https://x.com/Mrwallpaper12/status/2135315178141151257) | 作者描述平静感；媒体内容待复核。 |
| 12-22 | 情绪与氛围 | [春红、寒雨与晚风的诗意画面](https://x.com/timelessosos/status/2135351403891789877) | 以李煜词作作意境参考，非可玩作品或音频证据。 |

### 历史遗漏

| 发布日期（北京时间） | 方向 | X 原帖 | 研究价值与证据边界 |
| --- | --- | --- | --- |
| 12-21 | 情绪与氛围 | [雪夜孤灯](https://x.com/Delbrine_/status/2135038073381499060) | 作者描述雪中小径与孤灯，适合安静夜景的视觉参考。 |
| 12-21 | 互动叙事与绘本 | [意境短片制作尝试](https://x.com/fadeaway2024/status/2134981804453245141) | 作者描述受其他短片启发后尝试生成；原片与制作分工待核。 |
| 12-20 | 场景与世界 | [Deep Orbit 科幻实景 · Astra 6.3](https://x.com/Alex_Vainshtein/status/2134643403908432040) | 作者称借助 GPT 6.3、UE5.9 与 Blender 试验科幻视觉，未验证游戏实际运行。 |
| 12-21 | 情绪与氛围 | [中国古人十大雅事：赏雪](https://x.com/Camille8sh/status/2134854118942404822) | 雪景主题艺术参考，不作为互动或生成模型证据。 |
| 12-21 | UI 视觉设计 | [8K 审美背景合集](https://x.com/Classisco123/status/2134798917271437531) | 帖子提供背景合集线索，素材许可及内容待核。 |
| 12-21 | 交互动效 | [Muse 滚动触发 Shader 网页参考](https://x.com/iskunzhenbai/status/2134902277865705979) | 作者描述借滚动动效参考站改善页面；未验证具体实现与输入中断。 |
| 12-21 | 交互动效 | [会动的简约艺术 12](https://x.com/PSYPHM/status/2134936938071093314) | 与第14条分开留档，考察运动与构图，不认定为独立交互作品。 |
| 12-20 | 角色陪伴 | [Cat Utopia 视觉线索](https://x.com/nierzhu/status/2134540080031379789) | 明确作品名称，具体角色行为和制作方式未确认。 |
| 12-21 | 光影与特效 | [同机位十种光照氛围 · Three.js](https://x.com/BeyondTheBoxCN/status/2134717975403827332) · [作者提供的在线入口](https://blog.lumio.games/lighting/) | 作者称无外部资产，调太阳角度、色温和雾密度；给出免费 MIT 调参入口，许可及实际运行未复验。 |
| 12-21 | 核心玩法 | [Sorrel 破坏蛛网支点](https://x.com/danjan_design/status/2135016187318915499) | 帖文描述不直接攻击蛛网，而破坏支撑点以使其掉落；可研究环境互动与反馈。 |
| 12-21 | 场景与世界 | [像素艺术画面参考](https://x.com/ToronjaGB/status/2135014724320350255) | 帖文标注 pixel art，未核实现方式和交互。 |
| 12-20 | 情绪与氛围 | [雨天氛围参考](https://x.com/varidasoul/status/2134661225632117008) | 仅标题 rainy 及媒体入口，具体画面待看。 |
| 12-21 | 情绪与氛围 | [雨景氛围参考](https://x.com/pcjusthere/status/2134985468471353447) | 帖文标注 rain，具体画面及交互待看。 |
| 12-21 | 情绪与氛围 | [自然景观参考](https://x.com/pcjusthere/status/2134972901564862666) | 帖文标注自然；不能据此认定为游戏或实时渲染。 |
| 12-21 | 互动叙事与绘本 | [星辰坠落之夜](https://x.com/FromUltraViolet/status/2134910731464393186) | 作者标注 AI 动画；可作故事景别与氛围参考，未确认生成方法。 |
| 12-21 | 互动叙事与绘本 | [平常的星期一](https://x.com/FromUltraViolet/status/2134817987773481125) | 作者标注 AI 动画；独立于星辰坠落之夜，未验证镜头流程。 |
| 12-21 | UI 视觉设计 | [九个界面审美辅助工具](https://x.com/Dionisselamii/status/2134793397177123312) | 作者列 ThinkUI、Animatix、Taste Skill、Emil Design Engineering、UI Skills 等；工具未安装、效果未测。 |
| 12-20 | 角色与动画 | [四段作者动画参考](https://x.com/84Aleha/status/2134416205616402874) | 作者展示四段动画并与 AI 作对照；不把它归为 AI 生成作品。 |
| 12-19 | 游戏工程 | [二十个游戏开发参考站](https://x.com/theozguratillay/status/2134227253055684950) | 含 game-icons、Red Blob Games 与 Game UI Database，适合开发资源检索；各站许可分别核查。 |
| 12-07 | 场景与世界 | [圣诞小酒馆室内装饰](https://x.com/RussellXin59311/status/2129888444365062304) | cozy/indie 游戏帖文，适合研究季节布置，未实际操作。 |
| 12-04 | 场景与世界 | [像素制鞋匠店铺](https://x.com/JuiceboxPixel/status/2128783367017734340) | 作者标注制作中，保留为场景参考。 |
| 11-28 | 场景与世界 | [风待崖村落的地形和树木](https://x.com/MIKI_C_STUDIO/status/2126511399253725309) | 作者提到树木调整、Gaea 山脉和 UE5，仍在制作。 |
| 10-25 | 角色与动画 | [Kirke 角色服装与兔子玩偶动画](https://x.com/edge_mode/status/2114291082028847528) | 商业服装/化身动画展示，未下载或取得使用许可。 |
| 10-20 | 角色与动画 | [Live2D 柔软头发动态](https://x.com/star_2290/status/2112377924406190277) | 毛发柔性动态参考，操作与绑定参数未核。 |
| 10-18 | 角色与动画 | [Live2D 小金狼角色绑定](https://x.com/Machi_0330/status/2111789541795479837) | 作者说明自己负责 rigging 与插画分工，不推断制作工具。 |
| 10-19 | 角色与动画 | [Live2D 动态表现工作中](https://x.com/onlinepemomo/status/2112142683754110988) | 帖文标注 Live2D WIP，具体动作未复核。 |
| 10-14 | 核心玩法 | [经营模拟中的天气与昼夜经济](https://x.com/alexcooldev/status/2110352122575274388) | 作者称多种业务与天气时段影响经济，作品尚未完成，未证实实际玩法。 |
| 12-04 | 场景与世界 | [巨树枝条上的城市](https://x.com/hasamaru_studio/status/2128799594037620918) | 树冠城市设置参考，未核实时渲染或生成模型。 |
| 11-16 | 场景与世界 | [Godot 程序化小镇与房屋工具](https://x.com/bman_me/status/2122027753520414965) | 作者称使用程序化建房工具建成像素小镇，工具尚未完善。 |
| 11-10 | 角色与动画 | [Live2D 头像制作仓库线索](https://x.com/taiyop/status/2120091103366156689) | 作者提及公开仓库；具体仓库和授权未核，不复制素材。 |
| 11-09 | 角色与动画 | [Live2D 软裙与蓬松大尾巴](https://x.com/Wokibaba/status/2119751350385033508) | 作者标注绑定，适合作为软体动态参考。 |
| 10-16 | 角色与动画 | [Malfoid 角色面部建模教程](https://x.com/vtuberkaibou/status/2110942919691735446) | 从脸部轮廓和五官建模，观察对称造型流程；未验证教程结果。 |
| 10-15 | 角色与动画 | [Blender 动漫作品集](https://x.com/YorshCP/status/2110485081781666208) | 作者自述在 Blender 制作动漫风格内容，具体流程未知。 |
| 10-07 | 页面与导航 | [移动 App 新手引导表现](https://x.com/BThreeAgency/status/2107861347086270614) | 帖文展示 onboarding，未实测整个入门路径。 |
| 12-09 | 角色与动画 | [单张插画拆层到 Live2D 虚拟形象](https://x.com/sonic0828/status/2130490442617856208) | 来源标题称 Nano Banana 3 拆部件并用 Antigravity 制作动态形象；原帖内容与实际效果待核。 |
| 12-09 | 场景与世界 | [单图到可玩游戏概念 · Nano Banana 3](https://x.com/henrik_gombos/status/2130388006540628048) | 来源标题称单图构建可玩概念，未获得可玩入口。 |
| 12-03 | 场景与世界 | [Codevember Nest 森林原作者帖](https://x.com/akella/status/2128476776074768684) | 现有森林原作的另一来源；作者标题称程序化森林、362KB下载，含秋冬，未复核指标。 |
| 11-22 | 光影与特效 | [Three.js 动态光照与壁纸交互](https://x.com/Dav338876/status/2124434502932205628) | 来源标题称 GPT 6.2 Astra 与 Three.js；实际作品和交互待核。 |
| 11-18 | 场景与世界 | [纯代码深海文明 · GPT-6.2 Sol](https://x.com/HaileyAILabs/status/2123008214195409056) | 来源标题描述深海文明和龟背城市，时耗和模型归属为帖称。 |
| 11-15 | 核心玩法 | [浏览器 3D RPG 制作案例](https://x.com/BeyondTheBoxCN/status/2121906060575297979) | 来源标题称 Opus 5.5 与 Three.js，涉及角色创建和战术战斗；未测试且不代表完成度。 |
| 07-05 | 角色与动画 | [Claude 操作 Live2D 绑定实验](https://x.com/rlaneth/status/2073526051343397281) | 来源标题描述让 Claude Desktop 直接操作 Live2D；结果与工具权限待核。 |
| 09-24 | 角色与动画 | [Seethrough、PSD2Live 与 Cubism 流程](https://x.com/Rag_rindole_/status/2102912406146240955) | 来源标题涉及 Live2D 制作方法及文章参考，未复跑。 |
| 11-10 | 角色与动画 | [Claude 与 GPT 拆层和底画问题](https://x.com/88probs/status/2119860502956478919) | 来源标题描述分离与底画实践，未证实最终绑定效果。 |
| 11-03 | 角色与动画 | [参考图转 ZBrush 灰模提示词](https://x.com/nanyuan0412/status/2117498760049692828) | 来源标题提供灰模渲染视觉方法，不等于生成可用的三维网格。 |
| 10-18 | 场景与世界 | [深圳四十四年三维长街道](https://x.com/maker_jackie/status/2111668923389390980) | 来源标题称 DeepSeek 参与视频与建模；未核实实际工艺。 |
| 10-15 | 场景与世界 | [代码重建故宫太和殿](https://x.com/DDJCXX/status/2110556845182275981) | 来源标题称按工程档案用 Opus 5.5 生成，并提供网页旋转入口；未实测，原资料待核。 |
| 10-12 | 核心玩法 | [Cozy Fishing Game 钓鱼游戏](https://x.com/HelloVyom/status/2109532406663479712) | 来源标题转述 Opus 5.5、Blender MCP、3D AI 和 Unity 6，未确认原作者与成品。 |
| 10-12 | 场景与世界 | [雨夜便利店微缩场景提示词](https://x.com/NFT_Chen/status/2109420193399357665) | 来源标题描述 Opus 5.5 与 Three.js 的自由拖转微缩场景教程；与现有雨夜便利店区分为方法参考。 |
| 10-11 | 情绪与氛围 | [雨夜便利店暖冷对比与雨伞角色](https://x.com/NFT_Chen/status/2109034305968336929) | 来源标题描述雨夜、倒影和步态；未确认原作关系及可玩入口。 |
| 10-12 | 创意交互 | [Anatomy 可交互等距三维机械图解](https://x.com/mylifcc/status/2109585115382993355) | 来源标题介绍技能将抽象原理转为交互图解；未验证仓库、依赖或工作流。 |
| 10-12 | 角色与动画 | [单图生成三维资产并导入游戏](https://x.com/wanxubo/status/2109499642304205287) | 来源标题称将生成模型导入游戏；拓扑、材质和运行质量未知。 |

## 2026-12-24 秋日电车环境物理案例

[汀岸晚班车 C 研究版](../demos/leafstorm-tram/README.md) · [证据与六条原帖](../demos/leafstorm-tram/案例与验收.md)。观看原片并独立复刻静画拆层、行进风压、落叶、湿路、电车、水面与环境声。C 版用原创数字绘画及程序资产，不含原片像素或录音；画质仍有差距，仅源码，未上架。实际参考视频保留在独立对照归档，不把视频提交公开仓。

| 原帖 | 研究用途 |
| --- | --- |
| [静画到黄昏落叶风暴 · 七层实时拆解](https://x.com/BeyondTheBoxCN/status/2135722560029692114) | 观察原作表现，与独立实现核对；未核实原作者全工程。 |
| [干净底画与空间延迟风场](https://x.com/BeyondTheBoxCN/status/2135722700223955387) | 观察原作表现，与独立实现核对；未核实原作者全工程。 |
| [树枝与花篷运动 · 中段演示](https://x.com/BeyondTheBoxCN/status/2135722845875650798) | 观察原作表现，与独立实现核对；未核实原作者全工程。 |
| [三维落叶与岸边沉积](https://x.com/BeyondTheBoxCN/status/2135722948824625416) | 观察原作表现，与独立实现核对；未核实原作者全工程。 |
| [电车遮挡、尾流及湿地反光](https://x.com/BeyondTheBoxCN/status/2135723040721801239) | 观察原作表现，与独立实现核对；未核实原作者全工程。 |
| [波面、浮力、程序声景与无字成片](https://x.com/BeyondTheBoxCN/status/2135723253171708384) | 观察原作表现，与独立实现核对；未核实原作者全工程。 |

## 2026-12-21 十项在线实测

补查上轮未新增案例的 [10 个方向](GAPS.md)，含 App 4 项和游戏 6 项。每项均实际操作作者提供的网页。[本机视频](REFERENCE-VIDEOS.md#2026-12-21-十项实测视频)搜 `-trial-`，录像来自 X 原帖，实测结果单列。日期为 2026 年北京时间。模型与分工按作者说明，未从托管域名推断模型。

| 方向 | 发布 | X 原帖与在线入口 | 桌面实测与待验证项 |
| --- | --- | --- | --- |
| P1 音效与音乐 | 12-20 | [Brain Riot with OIIA 节奏演奏 · 未注明模型](https://x.com/CChang9909/status/2134563546742878481) · [在线体验](https://brain-riot-with-oiia.crystal323.chatgpt.site/) | 选择我來彈，按 D D D F D 后显示 5 / 154 并提示下一键 D。验证了按键与谱面反馈，未验证听感及分层配乐。 |
| P1 关卡与成长 | 11-05 | [10 Seconds to Live 时间循环解谜 · 作者称 AI 制作，未注明版本](https://x.com/0x_mott/status/2118017334598124009) · [在线体验](https://10-seconds-to-live-kennethprintings-5733.vercel.app/) | 进入 21 关中的第一关，移动后按 R 回溯，倒计时重置、回声从 0 变为 1 并进入第二轮。未实测连续三关和存档恢复。 |
| P1 角色与动画 | 12-21 | [MicroDuck 滑板跳跃与空中特技 · Astra 6.3](https://x.com/asub927/status/2134876932911305030) · [在线体验](https://microduck.ribbedglove1024.chatgpt.site/) | 从 Quick play 进入 Turbo Skatepark。推进、跳跃并按 F，看到碰撞提示，随后在 55 米处显示 1/2 特技、650 分。未测战斗受击中断。 |
| P0 UI 视觉设计 | 12-15 | [Nitro UI Kit 主题切换 · 未注明模型](https://x.com/NekenaRayane/status/2132554970406723970) · [在线体验](https://nitro-ui-kit.dev) | 在组件库网站把 Theme 从 System 改为 Dark、Light，再恢复 System，逐次确认选中值。原生动态字号和禁用态仍待联测。 |
| P1 情绪与氛围 | 11-22 | [Pocket World 冬日篝火 · 未注明模型](https://x.com/cipherwrk/status/2124465696025547212) · [在线体验](https://pocket-world1.vercel.app/) | 从夏日晴天下午切换至冬季，选择降雪与篝火机位，确认 Winter、Snow、Bonfire 生效。未测助眠定时、后台恢复或耗电。 |
| P1 AI 与角色陪伴 | 12-21 | [Anderswelt 角色语速与表情 · Astra 6.3 搭建](https://x.com/BenitodiLorenzo/status/2134761108313698448) · [在线体验](https://anderswelt-schamanenfeuer.equallyric132.chatgpt.site/) | 在 Voice & movement 将语速和口型幅度从 100% 调至 95%，关闭呼吸与视线后全部恢复。未开麦，打断、离线文字与记忆管理未验证。 |
| P1 数据与信息展示 | 12-10 | [Arc 基准数据下钻 · Neon 与 Opus 用于实验](https://x.com/gauravisnotme/status/2130748996767699362) · [在线体验](https://gauravjain14.github.io/inference-autoresearch/) | 进入 Benchmarks，筛选 Qwen4 后从 9 项变成 4 项，图表切换至表格，再返回图表打开 Sparse attention 的延迟明细。未验证日期范围与空结果。帖文未说明前端制作模型。 |
| P1 镜头与运镜 | 12-21 | [ÁMBAR 城市与灯船运镜 · GPT-6.3](https://x.com/xyzpixels/status/2134860610647298402) · [在线体验](https://t9t9.github.io/Ambar/?lang=en) | 从 Golden Bridge 的角色视角按 T 进入城市巡游，B 切换灯船，再按 B 返回桥面。未验证障碍物避让。 |
| P1 互动叙事与绘本 | 12-21 | [Last Commit 选章与续读 · Astra 6.3 用于预告片](https://x.com/Shuyang9/status/2134713385057190123) · [在线体验](https://shuyangl.com/last-commit/en/) | 从五章目录选第二章 Signal，按 B 打开剧情消息，刷新后选择 Continue 回到第二章并看到消息提示。尚未对照不同分支的存档。游戏本体制作模型未注明。 |
| P0 操作与手感 | 12-14 | [月蚀东京 突进斩与冷却 · Fable 5.2 初版，Astra 6.3 重制](https://x.com/shimao0114/status/2132393786018038029) · [在线体验](https://eclipse-tokyo-afterglow.funnypenny1.chatgpt.site/) | 从操作指南进入 Quick Start，在东京湾按 E 突进、J 斩击，观察到 E 显示 6.5 秒冷却。未验证输入缓冲、加速度和命中停顿联调。 |

## 2026-12-21 交互复查

复查 [20 个待补方向](GAPS.md)，新增 11 条 X 参考，覆盖 10 个方向。[本机视频](REFERENCE-VIDEOS.md#2026-12-21-交互复查视频)搜 `-review-`，也可用 `P0-review-`、`P1-review-`、`P2-review-` 分开查。日期为北京时间，模型由发帖人标注。在线体验均为作者站外入口，未纳入本仓展厅。

**建议先试**　TreeGen 的创建与撤销、Formula Start 的抢跑重试、Flappy Modiji 的暂停与结算都在桌面浏览器实际操作过。Bone2D 仅确认访客编辑界面，火车场景仅确认载入，多人地图链接来自作者，未联机验证。其余依据帖文和视频抽帧。没有一项覆盖对应清单的全部条件，保留完整验收目标。

| 优先级与方向 | 发布 | X 原帖与体验入口 | 已观察到的操作与限制 |
| --- | --- | --- | --- |
| P0 交互动效 | 12-09 | [动效中途反向输入 · 未注明模型](https://x.com/emilkowalski/status/2130408379206033658) | 对照菜单展开和选项切换中重复输入的响应。可用于检查跳帧与重置，未同时覆盖手势取消和减弱动态效果。 |
| P0 核心玩法 | 12-20 | [Formula Start 起跑与首弯 · Astra 6.3](https://x.com/nitzanwilnai/status/2134471794023391685) · [在线体验](https://nitzan.games/play/formula-start) | 实测第一场抢跑提前 2.32 秒，按 R 重试后等熄灯再起步，车速升至 56 km/h，退出后出现 DNF、重试和回放。未跑出获胜成绩。 |
| P0 页面与导航 | 12-17 | [Onda 选址叫车到车辆抵达 · Opus 5.5](https://x.com/flowwitkingsley/status/2133331321695146208) | 作者用 SwiftUI 和 SceneKit 制作。录像可跟随选址、下单、车辆接近和抵达，未见首次引导与返回原滚动位置。 |
| P1 光影与特效 | 12-18 | [Sundown 航行天气与昼夜变化 · Astra 6.3](https://x.com/itsfazley/status/2133952219859070995) | 同一艘船从落日航行到阴雨和夜间，画面可见设置面板。未测天气强度与低端设备帧耗。 |
| P1 创意交互 | 12-16 | [TreeGen Studio 场景编辑器 · Astra 6.3 与 Fable 5.2](https://x.com/SamGCoder/status/2132991409074704815) · [在线体验](https://samg-coder.github.io/ProcThreeTree/?view=scene) | 桌面实测创建相机、撤销、重做，对象数 1 → 2 → 1 → 2。导出 ZIP 通过完整性检查，含 scene.glb、带 Camera 的 scene.json 和网页入口。仍缺触屏实测。 |
| P1 场景与世界 | 12-20 | [Trestle & Timber 季节与时段 · Astra 6.3](https://x.com/thejsnode/status/2134398098067640321) · [在线体验](https://trestle-and-timber.angelrod.workers.dev/) | 录像展示雪地铁路。实测进入 Alder Creek，看到白昼、黄昏、夜间和十二月控件。切换超时，未确认变化与帧耗。 |
| P2 完整产品流程 | 12-08 | [Bone2D 访客编辑与保存入口 · 未注明模型](https://x.com/liuliangsir/status/2130003840040898798) · [在线体验](https://bone2d.cloud/demo) | 实测公开演示载入骨骼动画项目，明确提示访客改动不保存并提供注册入口。作者称支持云保存和版本管理，未注册或验证登录恢复。 |
| P2 游戏 UI | 12-20 | [Flappy Modiji 暂停与换难度重开 · Gemini Helium](https://x.com/NitinNotNeutral/status/2134344278264758654) · [在线体验](https://flappy-modiji-v2.vercel.app) | 实测 Easy 模式起飞、P 暂停、恢复、失败结算，改选 Normal 后再玩回到准备页。可对照奖牌、管道和金币统计。未覆盖背包与商店。 |
| P2 游戏 UI | 12-20 | [Mechanized Wonder 菜单与设置 · 未注明模型](https://x.com/lycaFenrir/status/2134667656225784302) | 录像展示主菜单、设置与驾驶舱。作者提及暂停、本地化和手柄支持，未实测手柄与触控切换。 |
| P2 游戏工程 | 12-16 | [多人地图部署与在线对局 · Astra 6.3](https://x.com/ctnicholasdev/status/2133212898059301289) · [在线体验](https://lblcks.io/FdRosUC) | 录像展示地图上多方行动，作者提供在线入口。未测试双端同步、弱网断线与重连。 |
| P2 系统与设备能力 | 12-16 | [三维住宅平面图接入 HomeKit · Opus 5.5](https://x.com/philfreo/status/2133066072471351784) | 录像展示外景转入分房视图和点选房间。作者说明可控制灯与风扇，未连接真实设备或验证拒绝授权。 |

## 2026-12-21 P2 专项检索

按 [P2 清单](GAPS.md)检索 X 视频，App 开发新增 6 帖，游戏开发新增 8 帖。[14 段视频](REFERENCE-VIDEOS.md#2026-12-21-p2-专项视频)均可在本机播放页搜 `P2-` 找到。下表按用途排列，日期为 2026 年北京时间。

优先查找 Opus 5.5、Fable 5.2、Astra 6.1 和 [Gemini Helium](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/)。模型分工依据帖文，AirTap 展示模型操作手机，Focuster 展示重做后的版本。本轮未找到明确使用 Astra 6.1 且符合 P2 的新演示。涉及 Astra 6.3 的对照按原版本列出。另有 6 条未注明模型，按实际功能收录。

**App 开发**　先看锁屏查词，再看登录校验和 Stripe 取消订阅。仍缺通知权限被拒后的替代入口，以及同一应用从注册、授权、保存到重新登录恢复的连续演示。

**游戏开发**　可对照塔防的建造与结算、法术背包的拖放，再看存档终端和掌机档案选择。仍缺触屏技能冷却、暂停恢复与商店的连续操作，以及弱网分包、存档迁移和真机帧耗实测。

| 方向 | 发布 | 原帖与模型 | 观察点与待验证项 |
| --- | --- | --- | --- |
| 系统与设备能力 | 12-19 | [HanziPeek 锁屏查词 · 未注明模型](https://x.com/graceglabs/status/2134212505207795926) | 锁屏时钟下显示词语，点按后展示拼音和释义。可对照小组件到详情页的路径，未展示通知权限被拒。 |
| 系统与设备能力 | 12-20 | [Aivi 睡眠组件与实时活动 · 未注明模型](https://x.com/getaivi/status/2134661595879907331) | 从描述生成睡眠组件，比较不同尺寸、链接分享和灵动岛的显示。兼容多种助手，未说明本次使用的模型。 |
| 系统与设备能力 | 12-18 | [AirTap 双屏壁纸设置 · Fable 5.2 与 Astra 6.3 操作对照](https://x.com/onAirTap/status/2133611591086096822) | 两种模型通过 AirTap 操作 iPhone，对比选图、锁屏预览和主屏确认。模型是操作者，未说明开发工具所用模型。 |
| 完整产品流程 | 12-15 | [Stripe 订阅报告与取消 · Opus 5.5 与 GPT-6.2 Sol](https://x.com/EnvolDev/status/2132614109124599902) | 上下对照结账、下载 CSV、取消订阅和权限检查。作者报告 Opus 通过十项检查，Sol 停在结账。未独立复测支付服务。 |
| 完整产品流程 | 12-16 | [Focuster 日历接入与首条任务 · Astra 6.3 重做，Opus 5.5 参与前版](https://x.com/hexsprite/status/2133201227987259823) | 观察引导如何从日历选择过渡到添加任务和当天计划。按作者说明，录像展示重做版。未验证重新登录后的恢复。 |
| 完整产品流程 | 11-23 | [Expo 登录校验与个人资料 · 未注明模型](https://x.com/PythoSalaf/status/2124621167063634104) | 并排展示表单、资料页与开发工具。作者说明有会话存储和路由保护，未验证跨设备恢复。 |
| 游戏 UI | 12-11 | [塔防建造、升级与结算 · Opus 5.5](https://x.com/artificialgent/status/2131159677245517849) | 点位弹出建造选项并显示射程圈，升级后进入星级结算，可再次开局。未确认触屏命中区域。 |
| 游戏 UI | 12-19 | [四款 Claude 塔防布局对照 · 含 Opus 5.5 和 Fable 5.2](https://x.com/Web3Sadiia/status/2134270157358825792) | 同一提示词四屏并列，比较资源栏、布防地块和操作区占屏比例。短片不足以判断触控手感。 |
| 游戏 UI | 12-14 | [塔防与生存游戏的状态栏 · Fable 5.2 与 Astra 6.3](https://x.com/AdamHoltererer/status/2132161766297640992) | 上下两版对比地图边缘的建造栏与战斗信息，观察底栏如何避开角色活动区。未验证冷却逻辑。 |
| 游戏 UI | 11-27 | [法术背包拖放排序 · 未注明模型](https://x.com/StormIsleProduc/status/2126239667955851311) | 对照拖放前后法术图标所在格位。演示为鼠标操作，触控长按与拖出取消待测。 |
| 游戏工程 | 12-19 | [HELIOS STATION 浏览器实景运行 · Gemini Helium](https://x.com/ai_for_success/status/2133966732952043903) | 观察 Three.js 第一人称移动与室内外切换。作者称浏览器可达 60 FPS，录屏不能代替真机帧耗采样。 |
| 游戏工程 | 12-16 | [Ridge of Fate 从轨道到地面 · Opus 5.5 与 Astra 6.3](https://x.com/Korivash/status/2133067365868827095) | 作者称 PC 浏览器版从轨道降落无需加载画面。可对照转换过程，未提供弱网请求记录或资源分包数据。 |
| 游戏工程 | 12-15 | [THE IRONY 场景内存档终端 · 未注明模型](https://x.com/IRONY_the_game/status/2132554396475203629) | 从场景切到终端反馈后返回游戏，观察存档提示如何结束。未见跨版本读档。 |
| 游戏工程 | 12-19 | [Steam Deck 云存档测试中的档案选择 · 未注明模型](https://x.com/ReSpin_Game/status/2134242893443338592) | 作者复述测试云存档时玩家在档案页无法开局的经历。原帖标有 AI 生成，仅作设备兼容性问题示例，未证明同步成功。 |

## 2026-12-21 P1 专项检索

按 [P1 清单](GAPS.md)的 4 个 App 方向和 7 个游戏方向检索 X 视频，新增 18 帖、[19 段本机视频](REFERENCE-VIDEOS.md#2026-12-21-p1-专项视频)。在播放页搜 `P1-` 查看本批。日期为 2026 年北京时间，16 帖发布于 12 月 16–21 日。视觉小说和同提示词对照分别回溯至 12 月 4 日和 11 月 27 日。

模型归属依据发帖人说明，视频抽帧用于核对展示内容。Gemini 选用 [Google 12 月 18 日发布的 Helium](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/)，Claude 选用 [Opus 5.5 和 Fable 5.2](https://www.anthropic.com/news/expanding-safeguards-ai-research)。[OpenAI 的版本说明](https://openai.com/index/introducing-gpt-6-2-astra-sol/)未确认「Astra 6.1」这一名称，仅在《山海经》对照中保留作者标注。

| 方向 | 发布 | 原帖与模型 | 观察点与待验证项 |
| --- | --- | --- | --- |
| 创意交互 | 12-21 | [glb2pixel 模型转像素精灵 · Fable 5.2](https://x.com/pinariisko/status/2134703166939689217) | 作者用 Claude Code 制作转换工具，展示像素场景，称可输出 Godot 4 场景。未验证触控撤销与重做。 |
| 创意交互 | 12-19 | [通过 MCP 剪辑时间线 · Opus 5.5](https://x.com/eback_4u/status/2134266848669786131) | 观察 DaVinci Resolve 中素材预览和时间线变化。未展示触控编辑的历史记录。 |
| 情绪与氛围 | 12-19 | [海上落日动态画布 · Gemini Helium](https://x.com/itsfazley/status/2134212148830310867) | 看夕阳、海面与船影的相对移动。作者称使用六层 Canvas，未测持续耗电。 |
| 情绪与氛围 | 12-19 | [京都阁楼的暖光与环境声 · Gemini Helium](https://x.com/davit__yan/status/2133989492792983679) | 看壁炉、纸灯与室内光线的配合。作者提到 Web Audio，定时淡出与后台恢复待测。 |
| AI 与角色陪伴 | 12-16 | [Rive 虚拟宠物与自驾冒险 · Opus 5.5](https://x.com/ani1port/status/2133212770598588467) | 作者用 Opus 和 Rive CLI 做初版，后续结合 AnimaScript。看宠物在不同场景中的反馈，未展示语音记忆。 |
| 数据与信息展示 | 12-20 | [多伦多步行绕路地图 · Gemini Helium](https://x.com/mwjoffe/status/2134348302170616318) | 作者用 Neon 调度 Helium 对照行人数据与 OpenStreetMap。看全城与街区视图切换，未验证日期筛选。 |
| 数据与信息展示 | 12-20 | [Gaia DR4 本地泡空间图 · Gemini Helium](https://x.com/khavas/status/2134491388515635494) | 观察旋转视角下点云与标记的层次，未见统计空状态。 |
| 角色与动画 | 12-21 | [冰雪女王从画稿到攻击动作 · Opus 5.5](https://x.com/Solenxp/status/2134765657346478096) | 作者结合 Blender 和 Tripo 制作，观察衣摆与冰晶随攻击展开的时序。未测受击中断。 |
| 角色与动画 | 12-20 | [士兵绑定与走跑并排对照 · Fable 5.2](https://x.com/MrTacticalX/status/2134370526185312338) | 同一提示词下对比有无辅助工具的步态、摆臂和脚底接触。未覆盖跳跃落地。 |
| 场景与世界 | 12-20 | [Marina Land 落日驾车 · Gemini Helium](https://x.com/AnmolPain22790/status/2134621163116786149) | 看沿街建筑、车流和地平线在转弯时的相对位移。横向探索仍需可玩样例。 |
| 场景与世界 | 11-27 | [山海经同提示词场景对照 · Astra 6.1（帖称，未核实）与 Opus 5.5](https://x.com/blmario669/status/2126124715924431185) | 按作者标注，第二段为 Astra，第三段为 Opus。对比红日逆光下的异兽轮廓、前景遮挡与镜头距离。仅收这两段。 |
| 光影与特效 | 12-21 | [四种元素爆炸与血条反馈 · Gemini Helium](https://x.com/AureliusBuilds/status/2134729930458148959) | 对比同一俯视场地中爆炸的颜色、扩散和血条掉格。天气切换与低端设备帧耗待测。 |
| 镜头与运镜 | 12-21 | [VESPER SHATTERPOINT 太空追逐 · Fable 5.2](https://x.com/JasonMichalas/status/2134743029273813162) | 重点看片尾空战，比较加速与转向时飞船在画面中的位置。未验证遮挡避让。 |
| 关卡与成长 | 12-21 | [Dockside at Dawn 码头谜题扩关 · Gemini Helium](https://x.com/chongdashu/status/2134692979327787337) | 作者用 Antigravity 的 /swarm 扩展谜题与关卡。对照布局和路线变化，预告片无法确认存档。 |
| 关卡与成长 | 12-20 | [俯视地牢房间推进 · Gemini Helium](https://x.com/MAsizhi/status/2134568477331701889) | 对比不同房间的通道、敌人和配色。未见失败回退和奖励解锁的完整流程。 |
| 互动叙事与绘本 | 12-04 | [像素视觉小说的对白与换景 · Fable 5.2](https://x.com/cryptowluha/status/2128612954425942030) | 看对白框如何与背景切换衔接。作者提到 Pinterest，素材授权、分支和断点续读均未核实。 |
| 音效与音乐 | 12-20 | [圣诞雪景球音乐盒 · Gemini Helium](https://x.com/devloperhs/status/2134358495701143691) | 对照旋转、降雪与钟声节奏，作者称使用 Web Audio 合成。未展示多状态配乐切换。 |
| 音效与音乐 | 12-17 | [OpenPiano 钢琴演奏 · Opus 5.5](https://x.com/juanbeniteza/status/2133568659427590447) | 作者称模型编写并演奏 112 个音符，手部和运镜由 OpenPiano 呈现。可对照音符与按键时序。 |

## 2026-12-21 P0 专项检索

从 X 视频搜索筛出 18 条新帖，覆盖 [5 项 P0](GAPS.md)。筛选时对照帖文和视频抽帧，按主要用途归类。[本机文件表](REFERENCE-VIDEOS.md#2026-12-21-p0-专项视频)可按帖子 ID 核对。在本机播放页搜 `P0-` 可只看本批。

**App 开发**　先看 SwiftUI 同屏外观、动态字号和禁用按钮三条，再把 Mockup Studio 引导与列表返回对照。导航分别来自原生界面与网页，仍需同一应用从首次打开到详情返回的连续实测。交互案例还缺快速连点、手势取消和减弱动效在同一控件中的组合测试。

**游戏开发**　射击重开、机关过关和多解谜题分别说明重置、胜利和策略变化。三条手感视频分别展示缓存、速度和命中停顿，尚缺同一操作中三个参数都能调节的对照。没有据此增加上架作品。

| 方向 | 原帖 | 看什么与证据边界 |
| --- | --- | --- |
| UI 视觉设计 | [SwiftUI 同屏深浅色预览](https://x.com/tobi462/status/1514746690146021383) | 同一设置页在左右两种外观下并排显示，切换尺寸和语言后可检查行高、对比度与截断。 |
| UI 视觉设计 | [Xcode 环境覆盖与原生界面检查](https://x.com/twostraws/status/1334190845398974464) | 观察模拟器内同一页面的文字尺寸和外观变化，对比正文换行与底部控件位置。 |
| UI 视觉设计 | [动态字号滑杆与标签重排](https://x.com/SwapnanilDhol/status/1434072129524277251) | 拖动辅助功能面板的字号滑杆，观察标签的占位变化。仅为布局预览。 |
| UI 视觉设计 | [禁用按钮重新启用时的标题异常](https://x.com/lickability/status/1968725793313325181) | 对比 UIKit 和 SwiftUI 弹窗。输入内容后确认按钮变蓝，检查文字是否仍可读。这是缺陷示例。 |
| 页面与导航 | [Mockup Studio 从引导进入首页](https://x.com/redizeuz/status/2110770212039479513) | 从分步介绍进入模板首页，观察主按钮位置及首页如何接续引导中的样例。 |
| 页面与导航 | [专辑网格与详情缩放返回](https://x.com/1998design/status/1952065168135082069) | 从不同封面进入详情再收回到网格，检查返回时能否认出刚才选中的封面。 |
| 页面与导航 | [大图切换后定位到当前缩略图](https://x.com/artur_bien/status/2075701234887950383) | 点开照片后横滑换图，再关闭大图。对照当前照片与下层网格，检查是否还停留在最初点击的位置。 |
| 页面与导航 | [浏览器返回时恢复列表位置](https://x.com/aliszu/status/2095286608689803303) | 滚动浏览应用截图、进入详情再返回。作者还提及保留分类和搜索条件，录屏未分别验证每种组合。 |
| 交互动效 | [径向菜单中途反向展开](https://x.com/alcu1n/status/2095489462331420699) | 移动菜单锚点后开合子项，观察边缘避让和展开方向。可反向操作为作者说明，未做连点压测。 |
| 交互动效 | [底部面板展开中接手拖转](https://x.com/philipcdavis/status/1516445200213716996) | 点按后继续用手势改变面板位置和角度，观察从自动动画切换到手指控制时的连续性。 |
| 交互动效 | [收件箱分类条连续切换](https://x.com/SebJVidal/status/1856615484004729054) | 关注快速来回切换时选中项的宽度、图标和相邻项目如何收拢。这是邮件界面设计演示。 |
| 交互动效 | [减少动态效果下的加载反馈](https://x.com/adamwathan/status/1466531705209167880) | 浏览器模拟减少动态效果偏好，对照加载按钮的图标和文字反馈。仅作网页实现参考。 |
| 核心玩法 | [街机射击从失败到重开](https://x.com/KT_9_10/status/2047225445624787067) | 敌阵推进后出现 Game Over 和重试提示，随后敌阵恢复。逐项核对玩家位置、敌人和弹幕是否重置。 |
| 核心玩法 | [机关关卡多次试错与过关结算](https://x.com/mimosan02/status/2059295776141177211) | 同一关反复调整路径，片尾出现结算。作者标明 16 倍速，适合观察重试顺序，不能据此判断真实反应时间。 |
| 核心玩法 | [Rhell 同一机关的多种解法](https://x.com/SlugGlove/status/1936876164334678282) | 对照房间中的触发板、机关与施法选择，观察改变解题手段时通关条件如何保持一致。 |
| 操作与手感 | [跳跃缓冲的提前输入窗口](https://x.com/DanielZambrini/status/2133641863370559870) | 上下两路对比提前按跳。示例中缓存 100 毫秒，早 80 毫秒可触发，早 140 毫秒会过期。数值来自片中标注。 |
| 操作与手感 | [移动加减速与水平速度读数](https://x.com/RandomDude_SDu/status/1387083552718614529) | 对照方向键按住和松开时的水平速度值，观察起步、滑行减速和反向移动。 |
| 操作与手感 | [第三击有无命中停顿对照](https://x.com/ShadedGames/status/1288847248412073984) | 观察同一连招第三击的冻结和恢复时点。按作者标注，左侧与上方为无停顿版本。 |

## 2026-12-21 增量复查

复查 X 历史页的书签和喜欢，回溯至与 12 月 14 日归档重叠的部分。精选 41 条公开作品、视觉参考和制作方法，另补录 18 条已存视频的来源。本次增量复查结束时按帖子 ID 去重共 162 条。可从 Changing Seasons 和 AllWeatherJS 开始，对照同一场景如何通过配色、光照和降水切换季节。以下名称用于检索，账号指发帖人，工具效果和素材许可未独立验证。

[视频文件与校验值](REFERENCE-VIDEOS.md#2026-12-21-参考视频)按文件计数。像素四季和铅笔村落各有两个帖子指向同一段视频，每组只存一份。AllWeatherJS 仅核实 10 秒演示，其他附件未确认。仅链接表示本批未存视频。

| 案例或观察点 | 发帖账号 | 本机对照 |
| --- | --- | ---: |
| [Silverveil Rise](https://x.com/TimpersHD/status/2134761097886322789) | @TimpersHD | 1 段 |
| [暖光俯视场景](https://x.com/Howaboua/status/2134753528682066344) | @Howaboua | 1 段 |
| [廊灯自动点亮](https://x.com/danjan_design/status/2134706898624553308) | @danjan_design | 1 段 |
| [Agent 技能清单](https://x.com/Ethanm876/status/2134670175542915301) | @Ethanm876 | 1 段 |
| [像素四季（转帖）](https://x.com/Untethered_X/status/2134621413566726337) | @Untethered_X | 1 段 |
| [Scrolltide 网页提示词](https://x.com/amananimates/status/2134502817381667026) | @amananimates | 1 段 |
| [下雪的日子](https://x.com/poti1990/status/2134584383629877630) | @poti1990 | 仅链接 |
| [六个设计参考站](https://x.com/amananimates/status/2134659833383342471) | @amananimates | 1 段 |
| [日暮候车](https://x.com/animel7316/status/2134294504811413957) | @animel7316 | 仅链接 |
| [按钮、卡片与加载动效组件](https://x.com/maarcoofdezz/status/2134624283674677252) | @maarcoofdezz | 1 段 |
| [八个 UI 库](https://x.com/aymenpursue/status/2134604759067922504) | @aymenpursue | 1 段 |
| [App 界面转场](https://x.com/heyyashd/status/2134552519028380153) | @heyyashd | 1 段 |
| [八个文字动效库](https://x.com/awe0_io/status/2134542691224727647) | @awe0_io | 1 段 |
| [Astra 与 3D AI Studio 美术指导](https://x.com/NotInYourFeed/status/2134495254732484918) | @NotInYourFeed | 1 段 |
| [Changing Seasons 像素四季](https://x.com/xikhar/status/2134340421425995878) | @xikhar | 1 段 |
| [用首屏模板名称描述新手引导](https://x.com/UT_Codex/status/2129755874763980985) | @UT_Codex | 2 段 |
| [设计师资源目录](https://x.com/maarcoofdezz/status/2134103539345441095) | @maarcoofdezz | 1 段 |
| [App 微交互参考库](https://x.com/serhanbaydi/status/2133928907711582608) | @serhanbaydi | 1 段 |
| [Muse 网页风格参考](https://x.com/dariosolenne/status/2134290350441173488) | @dariosolenne | 1 段 |
| [有声 UI 迭代](https://x.com/guanmo_ai/status/2134139157538644035) | @guanmo_ai | 1 段 |
| [蓝调站台场景](https://x.com/indg_VR/status/2134271306002731511) | @indg_VR | 1 段 |
| [Babylon.js 体积雾](https://x.com/deltakosh/status/2134011727012614211) | @deltakosh | 1 段 |
| [CottageCore 环境氛围](https://x.com/deltakosh/status/2134091982553362532) | @deltakosh | 1 段 |
| [Blender 霓虹城市动画](https://x.com/DM_Arts_/status/2134143294183809382) | @DM_Arts_ | 1 段 |
| [加油站配乐短片](https://x.com/84Aleha/status/2133982672468783225) | @84Aleha | 2 段 |
| [铅笔线稿村落](https://x.com/Untethered_X/status/2134072028403736933) | @Untethered_X | 1 段 |
| [Three.js 天气系统 AllWeatherJS](https://x.com/BeyondTheBoxCN/status/2133728960865607732) | @BeyondTheBoxCN | 1 段 |
| [动效组件与提示词](https://x.com/dariosolenne/status/2133575016956772547) | @dariosolenne | 1 段 |
| [雨中孤站](https://x.com/cfenghub/status/2133879697905775048) | @cfenghub | 1 段 |
| [羊群风暴事件](https://x.com/artem_sini39436/status/2133647301402898731) | @artem_sini39436 | 1 段 |
| [网页转 Mac 动态壁纸](https://x.com/op7418/status/2133430276089110748) | @op7418 | 2 段 |
| [雪景短片](https://x.com/Blackwhitejk50/status/2133212497817505979) | @Blackwhitejk50 | 1 段 |
| [像素小岛雷雨](https://x.com/littlelilis/status/2133279478034162102) | @littlelilis | 1 段 |
| [像素独立游戏开发](https://x.com/0zkBrewer/status/2132916964871864355) | @0zkBrewer | 1 段 |
| [夜间巡游](https://x.com/kala_ys/status/2132949140401483928) | @kala_ys | 1 段 |
| [错过末班车](https://x.com/Vixit_art/status/2132861549119500406) | @Vixit_art | 1 段 |
| [冬日神社](https://x.com/noireservoir/status/2132936754164605038) | @noireservoir | 1 段 |
| [Rainforest 雨林网页](https://x.com/threejs/status/2132688524872921504) | @threejs | 1 段 |
| [Great Wave 编辑器主题](https://x.com/rodydavis/status/2134475423778320607) | @rodydavis | 仅链接 |
| [游戏视觉风格检索词](https://x.com/katsedi10/status/2134129095378375140) | @katsedi10 | 仅链接 |
| [独立游戏光照与分层配色](https://x.com/noahduck283/status/2134247995185254813) | @noahduck283 | 仅链接 |

### 从视频档补录的出处

| 参考 | 视频帖 |
| --- | --- |
| Getting There 绘本 | [@Rubzem](https://x.com/Rubzem/status/2127489547328233732) |
| 像素风 3D 点云 | [@JungleSilicon](https://x.com/JungleSilicon/status/2123198696867373386) |
| 字符画湖畔四季 | [@0xrinx](https://x.com/0xrinx/status/2130774970662006792) |
| 复古像素林中场景 | [@eddietree](https://x.com/eddietree/status/2123920955353538711) |
| 雨夜城市与地铁剖面 | [@diegocabezas01](https://x.com/diegocabezas01/status/2129638501801144751) |
| 1Cat 产品动效 | [@summerZzzTvT](https://x.com/summerZzzTvT/status/2131518065456353403) |
| Astra 代码动效 | [@notjazii](https://x.com/notjazii/status/2131490904997515461) |
| 高斯泼溅四组样片 | [@pradeepXkapoor](https://x.com/pradeepXkapoor/status/2132203912140562936) |
| Canvas 像素片段 | [@dmitri_builds](https://x.com/dmitri_builds/status/2132137216394838165) |
| 窗前热可可 | [@okno_studio](https://x.com/okno_studio/status/2132098641103831457) |
| 水墨龙 | [@j4kcdq](https://x.com/j4kcdq/status/2131519395314925694) |
| Three.js 霓虹东京 | [@crtvTeknologist](https://x.com/crtvTeknologist/status/2131518975896932835) |
| Pelagia 四季 | [@FerretOutAi](https://x.com/FerretOutAi/status/2131673191697531071) |
| 像素雨巷 | [@BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2131336473244803182) |
| Three.js 展示 A | [@threejs](https://x.com/threejs/status/2131765727652950151) |
| Three.js 展示 B | [@threejs](https://x.com/threejs/status/2132083257214980548) |
| Three.js 展示 C | [@threejs](https://x.com/threejs/status/2131325591328854525) |
| Your Move Chief | [@apekshik](https://x.com/apekshik/status/2131059364152868938) |

## 2026-12-10 复查记录

复查日期：2026-12-10。重新翻到 X「历史」页的书签、喜欢两栏不再出现新帖，筛出 **81 条**可入库的公开案例或线索，其中 **65 条**在下方旧档没有。当日合并后覆盖 **95 条去重 X 帖**；数量指帖子，不是作品数量。不含删帖、不可访问帖子或历史页不展示的活动。

**证据口径**：本轮表格为历史页实见；模型、工序和作者关系按原帖自述或转述标明，未做独立复验。只展示公开帖子与可复用观察，不存账户信息、互动记录、素材或截图。旧档的部分帖子只保留链接，不保证当前可打开。

**接收规则**：独立可玩、能对照、许可清楚的作品才考虑进 `app-game-practice`；能复跑、能解释何时不用的方法才考虑进 `agent-skills`；工具先验证实际收益，不随索引安装。[交接与放行标准](HANDOFF.md) · [展厅来源对应表](../DEMO-SOURCES.md)

## 12 月 10 日优先看三个

- **作品质量怎么比**：[雨夜东京四模型同题](https://x.com/teddyaisi/status/2130089981582700990)。参考它的同题设计，补上同一镜头和输入，比较整段而非挑一张最好看的图。
- **互动绘本怎么做厚**：[Getting There](https://x.com/8x8x8_x/status/2129486005183074763)。优先复用每章靠一个动作推进同一故事，而不是每页都加一种手势。
- **角色制作怎么拆**：[单图到实时面捕](https://x.com/pengx17/status/2127683513046769783)。先把拆层、补画、绑定与口型各做一项可检查的样本，再决定是否写入技能。


## Demo 与产品案例 · 25 条

| 案例与原帖 | 可复用点 | 证据与边界 |
| --- | --- | --- |
| [独钓寒江雪](https://x.com/gofelixpy/status/2130158232320799173) | 天气、远景与触水反馈围绕一个安静的主场景 | 作者称 Gemini Neon＋Antigravity、Three.js WebGPU/TSL |
| [Nocturne 氛围小镇](https://x.com/Rainandust/status/2128675595089494463) | 用灯光和构图讲清纸艺小镇的层次 | 作者称 Astra＋Three.js |
| [许愿式三维动效](https://x.com/Rainandust/status/2128695691161784381) | 用两三轮实录迭代动效流畅度 | 作者称 Astra；与 Nocturne 是否同案未核 |
| [雨夜东京街机四模型实验](https://x.com/teddyaisi/status/2130089981582700990) | 固定场景描述、程序化 3DGS 和 Bayer 抖动做同题比较 | 作者列出四模型；没有独立跑分 |
| [Getting There 互动绘本游戏](https://x.com/8x8x8_x/status/2129486005183074763) | 以小孩与狗归家主线串起差异化章节 | 转述 Rubzem；称 Fable 辅助美术、音效与音乐 |
| [水琴](https://x.com/KanaWorks_AI/status/2111461426657423588) | 同一次交互把光点、涟漪、音高系在一起 | 作者称 Claude Opus＋Three.js |
| [可步行油画](https://x.com/rewind02/status/2121575140307706285) | 让笔触成为场景结构，而非全屏滤镜 | 作者给出 Fable＋Three.js/WebGPU 工序 |
| [油画三维世界昼夜变换](https://x.com/rewind02/status/2122298720955830563) | 让昼夜状态改变画面叙事而不牺牲笔触结构 | 作者称 Opus＋Three.js |
| [像素风 3D Gaussian Splatting](https://x.com/BeyondTheBoxCN/status/2123340518125916209) | 先定轮廓和色阶，再验证三维移动时的像素质感 | 转述 JungleSilicon 的 Astra 实验 |
| [2.5D 横向探索场景](https://x.com/thomas_guilcher/status/2123191800701870122) | 先给前、中、背景分层，再做探索取景 | 作者称 Astra＋ImageGen |
| [单文件程序化微缩塔防](https://x.com/BeyondTheBoxCN/status/2122947921708822860) | 场景、玩法、声景共享同一简洁的游戏节奏 | 转述 Gemini＋Three.js＋Web Audio；无独立验证 |
| [单图到实时面捕角色](https://x.com/pengx17/status/2127683513046769783) | 分层、补画、绑定、物理、口型分别验收 | 作者称 AI 补画，WebGL 实时面捕 |
| [河马跑步循环三模型对照](https://x.com/jony_palino/status/2110456897077702969) | 固定动作主题，拆看表情、水花和构图 | 帖子展示 Gemini、Claude 和 GPT 三种结果 |
| [Nari 动漫 AI 笔友](https://x.com/Nari_NariYume/status/2119816036216180953) | 低负担开场：先写脑中最响的念头 | 项目帖自称 AI Anime Penpal；未体验 |
| [Papertrails 纸艺世界](https://x.com/xikhar/status/2122682962647122403) | 让走近、纸件弹起和路径延伸形成连续发现 | 帖子正文直接称 Papertrails、Fable＋Opus；与旧档标题冲突时，以正文证实该帖确实讨论 Papertrails，不据此称独立首发 |
| [雨夜便利店](https://x.com/BilalGreyrat/status/2124884777501172045) | 以雨声、室内灯光与窗外冷色塑造天气体验 | 作者称 GLM 生成；未独立运行 |
| [Fable 游戏制作案例](https://x.com/BilalGreyrat/status/2122022106653147253) | 适合作为短周期原型线索，术语与项目身份待补 | 帖子称 Fable；耗时为原帖说法 |
| [Keraunos 作者工序说明](https://x.com/yugen_matuni/status/2120121332700705203) | 先定机体和渲染／交互模型，再复用生成流程 | 作者列 Opus、Sol、DeepSeek、Tripo；此帖是幕后不等同首发 |
| [雨夜城市与地铁剖面](https://x.com/diegocabezas01/status/2129638502782636141) | 同屏展示街道与地下层，方便逐条检查构图与照明 | 帖正文提供生成提示词；模型、可玩性未确认 |
| [LLM 辅助 Blender 短片](https://x.com/UFO2002616/status/2124830780878905371) | 区分 AI 辅助、Blender 渲染和人工审美判断 | 帖子转述 Gemini/Claude 辅助；不是纯自动制作证明 |
| [概念图到角色网格](https://x.com/Dstudio_ai/status/2112652857086550266) | 概念图生成后再成模，保留手调表情作为质检阶段 | 作者称 Midjourney、Tripo、きゃらくる及人工修改 |
| [自有立绘转化三维角色](https://x.com/kazuph/status/2110954601541427268) | 使用授权输入，独立审查拓扑与正侧背还原 | 作者自述使用 Kyarakuru；非源码核验 |
| [单张立绘实时交互](https://x.com/jiangjiangling/status/2114997818989683123) | 把眨眼、转头及触碰回应拆开验证 | 转述实机实时驱动；AI 模型未明确 |
| [从视频场景到 Blender 厨房资产](https://x.com/tetumemo/status/2109631632676364299) | 使用输入图限定轮廓，分件检查生成资产 | 作者称 Dot＋Blender；不采用额度或成本结论 |
| [Dot 资产制作跟帖](https://x.com/tetumemo/status/2110892901224034696) | 作为同作者资产工作流补充，不计成新项目 | 简短展示断言；工序以同作者厨房帖为准 |

## 技能与制作工序 · 28 条

| 案例与原帖 | 可复用点 | 证据与边界 |
| --- | --- | --- |
| [像素资产解耦光照](https://x.com/s21walker/status/2128837225509199957) | 把烘死的静态光从角色资源分离，移动时按方向重新打光 | 转述 AI 像素生成技能，未验仓 |
| [成熟组件先于 AI 生成](https://x.com/bookiroad1/status/2125990721954185710) | 把物理、导航等仓库连同验证文档交给代理接入 | 帖子给 Claude Code/Codex 接库方法 |
| [游戏开发 Skills 候选目录](https://x.com/awe0_io/status/2125406446187843953) | 按引擎、系统、资产和工作流评估是否有可复用指令 | 第三方 CURATION 线索；不使用热度作质量证明 |
| [AnyMachine 机械模型分件](https://x.com/ClaudeCode_love/status/2123396119745212693) | 多角度参考→零件图→逐件脚本装配→验比例与交界 | 转述 @apekshik，称 Claude Code/Fable＋Blender |
| [Blender 技能目录](https://x.com/lxfater/status/2122940385227833478) | 把建模、雕刻、重拓扑与拆分拆成可检查的单项 | 转述，目录能力/许可待查 |
| [石巨人绑定与动作](https://x.com/BeyondTheBoxCN/status/2122268440790483249) | 先校验自动骨架、权重以及关键动作，再谈可用 | 转述 Tripo＋Gemini＋Blender Python |
| [衣服独立绑定](https://x.com/ClaudeCode_love/status/2121385622325903666) | 衣服、蝴蝶结等次级运动不可只跟随整体身体 | 转述 @rewind02 的 Claude＋Blender 流程 |
| [角色拓扑与绑定校验](https://x.com/baku_lab/status/2112121327847154080) | 用表情形态键、手指、姿态变形作为定项验收 | 作者称 Astra＋Tripo＋Blender |
| [Tripo 分件重做](https://x.com/hos_giken/status/2110143552357388620) | 只重做不合格部件，组装后统一阴影和纹理色阶 | 作者称用 Tripo 几何、Astra 协调纹理 |
| [Claude 编排 Blender 工序](https://x.com/rewind02/status/2109661035036635291) | 代理应编排、验证和返工，几何由合适程序工具执行 | 原帖提供 Opus/Blender 工作流；不依帖自动安装 |
| [Pixelmon 素材风格统一](https://x.com/BeyondTheBoxCN/status/2119792618431238536) | 同提示结构、尺寸、色阶和导出去批量检验素材 | 转述本地 ComfyUI 项目 |
| [Claude Animated Shorts](https://x.com/TiagerBao/status/2117256780413800734) | 拆分分镜、配音和程序化渲染，逐段验收 | 转述 Claude Code＋Three.js/Remotion |
| [Kinetics 动效参考库](https://x.com/PayneL_AI/status/2119817811598209467) | 先找可运行实例，再措辞给代码代理，不用抽象“丝滑” | 转述有 AI 提示词的前端参考库 |
| [具名页面过渡](https://x.com/awe0_io/status/2117588383421943860) | 描述淡化、滑入等实际轨迹与前后元素关系 | 帖子提供适用于 AI 的交互提示方法 |
| [单图表演生成评测循环](https://x.com/sabopura/status/2119628392706560019) | 固定输入，生成→测量→修正，保留失败样本 | 作者明确自律迭代中断；只能算试验 |
| [Still2Rig PSD 分层](https://x.com/shinshin86/status/2120449715754213783) | 检查嘴部遮挡、边缘修补、分层质量 | 作者称试用 Codex；嘴部还需修 |
| [Live2D 动作切换与回放](https://x.com/shinshin86/status/2118850836533252154) | 分别验预录、循环和摄像头采集动作的切换 | 作者称可由 Claude Code/Codex 接入 |
| [现代 Web 技能指导](https://x.com/don_tech1/status/2121060480714469728) | 把现代浏览器功能和适用边界收敛为技能卡 | 转述 Modern Web Guidance，不承诺帖称通过率 |
| [Tidebreaker 分阶段做游戏](https://x.com/chongdashu/status/2109452512160039063) | 概念→3D/2D 素材→声景→实现，每步独立验收 | 作者提供 Images、Tripo、音效和 Opus 清单 |
| [先生成视觉基准再开发](https://x.com/NullXroor/status/2122066892084982224) | 先批准参照图和关键帧，再约束代码实现 | 作者观点，非实证 |
| [OhMyGame 一体化流程](https://x.com/fhwofjow51260/status/2127737290533576728) | 核实策划、美术、实现、试玩和缺陷反馈各自产物 | 转述开源工具，未验证自动修复能力 |
| [Papercraft 工具与新样例](https://x.com/xikhar/status/2127262118605185472) | 把纸片层次、铰链、受力图纳入技能验收 | 作者给技能入口，未自动安装 |
| [单图动态角色工具套件](https://x.com/shinshin86/status/2122281474301030886) | 将眨眼、嘴形、头发分开建立质量门槛 | 作者发布 OSS 汇总；不假定每个工具都调用模型 |
| [视频 AI 工作流仓库汇总](https://x.com/jiangjiangling/status/2113279014479475035) | 先跑最小示例，再决定参考提示词、模板或渲染工程 | 二手目录，源码及许可逐项待核 |
| [旅行照片改造提示词](https://x.com/Callmeeasya/status/2129468288346587483) | 保留授权原图，比较提示前后的内容一致性 | 作者指为提示词案例，模型和完整提示待核 |
| [生成式设计工具链](https://x.com/777iiikk/status/2129573620091650229) | 评估界面、动效、图像、视频的交接结果，而非只比工具数量 | 作者称 Gemini 与 Antigravity；官方性与数目不采信 |
| [AI 三维网页教程](https://x.com/himanshubuildss/status/2108441862935814546) | 候选：最小网站、交互入口和资源可移植性 | 教程帖自称 AI；正文与源码待核 |
| [数字人口播与 Renoise 路线](https://x.com/berryxia/status/2114580519312855465) | 分别检查口型、语音和音频编排的可交换接口 | 可见帖提供两个链接，未体验或安装 |

## 协作工作流 · 7 条

| 案例与原帖 | 可复用点 | 证据与边界 |
| --- | --- | --- |
| [手机指令分派开发代理](https://x.com/showheyohtaki/status/2117086292022309161) | 将输入收集、任务分工和复核分开，不采信模型排名 | 作者称 Grok Bot、Claude Code 和 Codex 联动 |
| [多代理协调架构比较](https://x.com/snwiki238337/status/2111339705774317898) | 比较中央调度与分布式协调的可恢复性，先起小规模试验 | 设计观点，不是可复现对照 |
| [共享代理会话接手](https://x.com/cognition/status/2117306524632822255) | 交接保留当前目标、已试失败和未决 PR | 项目官方帖介绍多人接手；未实测 |
| [并行自检与浏览器子代理](https://x.com/chasen_liao/status/2116033995825889683) | 按任务难度拆分，另派验证者，注明只读根因范围 | 第三方 Antigravity 实践，命令适用性待核 |
| [真实仓库缺陷任务比较](https://x.com/PawelHuryn/status/2110009814067577229) | 用同一组保留的历史缺陷、统一验证标准；不照搬绝对排名 | 作者自述两仓比较，未复验 |
| [桌面代理远程开发](https://x.com/antigravity/status/2123476398601908551) | 将本地控制和服务器工作区权限分开诊断 | 项目官方帖发布 SSH 特性；非连接结果 |
| [跨腕端辅助交互](https://x.com/Muse/status/2119919277692383330) | 手表只承载短时态与轻操作，复杂任务留给主端 | 项目帖称支持 Apple Watch/Wear OS；未体验 |

## 视觉与技术参考（不计为已证实 AI 作品） · 21 条

| 案例与原帖 | 可复用点 | 证据与边界 |
| --- | --- | --- |
| [字符画湖畔四季](https://x.com/cfenghub/status/2130936812181033426) | 先辨清四季，再微调帧率与天气密度 | 帖子只证明描述 Python 字符画；AI 工序未证实 |
| [流畅交互视频参考](https://x.com/guanmo_ai/status/2130566869258010817) | 先拆手势、形变与收尾关键帧 | 帖未证明模型与工序 |
| [微交互动效合集](https://x.com/guanmo_ai/status/2125922208421978615) | 用 Tab、Toast、Skeleton 与 Swipe 的真实状态验样式 | 参考资料；AI 参与未证实 |
| [Wild 水彩树](https://x.com/madebywild/status/2128447734046765060) | 从点、笔触到湿色逐层复建画面 | 作者原帖和在线作品；AI 参与未证实 |
| [Niwa 浮岛神社](https://x.com/noireservoir/status/2129442682531660010) | 同机位验证昼夜、路径层级和声景 | 作者展示雕塑与昼夜；AI 参与未证实 |
| [OpenPixel 早期像素玩法合集](https://x.com/MarkMFFF/status/2122266409896218956) | 可跑小样、源代码与说明配套 | 作者项目帖；不能当作《渡影》独立发布证据 |
| [OpenPixel 扩充像素玩法合集](https://x.com/MarkMFFF/status/2124556012913099211) | 跟随作者开源迭代，按单项目查看授权 | 作者项目帖；不能当作《渡影》独立发布证据 |
| [像素树整像素风动画](https://x.com/vikingmute/status/2121584360247988409) | 树干静止，树冠分区进行整数像素位移 | 转述 SpriteCook 教程；不证明使用生成 AI |
| [Looseleaf 纸感 UI 组件](https://x.com/ricouii/status/2117169896379551936) | 把纸感边缘、文字层和交互状态并行校样 | 转述开源库；AI 参与未证实 |
| [Godot HD-2D 模板](https://x.com/aiiii498/status/2124521578214101049) | 在 2D 人物与 3D 景深之间保持轮廓清晰 | 转述模板；AI 参与未证实 |
| [Flutter Games 开源骨架](https://x.com/songsong/status/2122874850184405428) | 先验证基本玩法可运行，再替换美术规则 | 公开工具依赖；AI 参与未证实 |
| [Live2D JSON 运动工具](https://x.com/dextune/status/2119173045797708268) | 动作以轻量 JSON 复用，保留手工编辑能力 | 项目演示；模型未写明 |
| [LivLiv 浏览器虚拟主播](https://x.com/DDJCXX/status/2118931450812568006) | 分别验证转头、眨眼、摄像头与声音口型 | 转述实时播放器；生成 AI 未证实 |
| [单图到 Live2D 制作套件](https://x.com/lnkiai/status/2119019264824979666) | 比较生成多张与单张输入要求及装配质量 | 作者预告图像生成与装配；具体模型和速度未核 |
| [猫咪排座玩法参考](https://x.com/IndieGameJoe/status/2127512249484931541) | 座位约束本身决定可玩性，不只靠猫咪外观 | 玩法帖与 Catomino 关联待比对；AI 未证实 |
| [倒影视觉线索](https://x.com/pcjusthere/status/2129818035032920437) | 抽查倒影角色与真实空间的对应 | 标题极短，不能确认交互或 AI |
| [八色像素氛围参考](https://x.com/AnasAbdin/status/2128938591954882827) | 减少颜色，用留白和休止建立层次 | 原作者标记八色像素画；非 AI 证据 |
| [Ember Forge 昼夜灯光](https://x.com/danjan_design/status/2130085195126898774) | 日落时以灯火逐盏打开建立记忆点 | 作者引擎片段；AI 未证实 |
| [复古像素 3D 林中场景](https://x.com/BeyondTheBoxCN/status/2124155890752442681) | 废旧物件、人物、光斑建立同一故事 | 转述场景；引擎及 AI 未证实 |
| [低多边形素材库线索](https://x.com/zuohai/status/2127721588741320727) | 评估统一风格与逐项许可，未核不要入仓 | 第三方素材线索；AI 不明确 |
| [卡片离场设计](https://x.com/Kubai087/status/2119831380276523207) | 动效包括邻项重排和整体影响，非单卡特效 | 帖子称 Vibe 产品建议；模型不明 |

## 旧档附录 · X-28 与六条后续线索

保留旧档的 34 条案例记录及上游入口；其中部分帖子在上面的本轮表格也出现，不重复计入去重总数。
### AI 与创作方法（含非 AI 辅助参考）

| 编号 | 案例 | 公开来源 | 可借鉴点与边界 |
| --- | --- | --- | --- |
| S01 | Papercraft | [上游 1](https://github.com/xikhar/papercraft) · [X / @xikhar](https://x.com/xikhar/status/2122682962647122403) | 纸片层次与铰链，推荐作现有纸艺案例参考；不是 AI 制作证据。 |
| S02 | Blender Agent Skills | [上游 1](https://github.com/EL4CTEO/blender-skills) | AI 辅助 Blender 的候选方法；优先验证轴、动作范围及穿插，不整套安装。 |
| S03 | AnyMachine | [上游 1](https://github.com/apekshik/anymachine/blob/main/PIPELINE.md) | 制作流程参考；先用实际关节资产验证 Blender 导出至网页后的动作；不推断 AI 参与。 |
| S04 | Awesome Gamedev Agent Skills | [上游 1](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | 面向游戏的 Agent 技能索引；按引擎与阶段选用，不等同项目已采纳。 |
| S05 | Modern Web Guidance | [上游 1](https://developer.chrome.com/docs/modern-web-guidance) · [上游 2](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) | 网页与减弱动效参考；技术文档并非 AI 制作案例。 |
| S06 | Claude Animated Shorts | [上游 1](https://github.com/mromidev/claude-animated-shorts) | Claude 短片工作流；值得拆分镜、动作节拍和成片验收，不以仓库名称推断每帧由何模型生产。 |
| S07 | Claude Skills 67 选 | [X / @ClaudeCode_love](https://x.com/ClaudeCode_love/status/2045082723027751079) | Claude Skill 发现索引；单项看来源、权限、许可证和可复跑证据。 |
| S08 | 三模型协作 | [X / @Khazix0918](https://x.com/Khazix0918/status/2124680457623425334) · [X / @momoai_daily](https://x.com/momoai_daily/status/2124713634920296744) | 多模型协作的经验帖；只收录为流程假设，不把帖中经验视为实测结论。 |

### 互动作品及视觉参考（不预设用过 AI）

| 编号 | 案例 | 公开来源 | 可借鉴点与边界 |
| --- | --- | --- | --- |
| D01 | OpenPixel 水洼倒影 | [上游 1](https://ma1902056219-coder.github.io/openpixel/works/puddle-worlds/) · [上游 2](https://github.com/ma1902056219-coder/openpixel/tree/main/works/puddle-worlds) | 对应本仓渡影；比较倒影引导、入水与返程；未确认独立 X 发布帖。 |
| D02 | Tidebreaker | [上游 1](https://tidebreaker.vercel.app/) · [X / @chongdashu](https://x.com/chongdashu/status/2109452512160039063) | 对应雾里航路；本仓潮汐通路不是原作机制。 |
| D03 | Keraunos | [上游 1](https://keraunos.yugen-matsuni.chatgpt.site/) · [X / @yugen_matuni](https://x.com/yugen_matuni/status/2120109639803265059) | 对应穿谷巡检；重点看首次转向及地标识别。 |
| D04 | Kinetics | [上游 1](https://kinetics.colorion.co/) · [X / @lxfater](https://x.com/lxfater/status/2122615741568733237) · [X / @KanaWorks_AI](https://x.com/KanaWorks_AI/status/2111461426657423588) · [X / @guanmo_ai](https://x.com/guanmo_ai/status/2125922208421978615) · [X / @Kubai087](https://x.com/Kubai087/status/2119831380276523207) | 折页观察站的交互参考；未确认 X 发布帖。 |
| D05 | Mesh Avatar Studio | [上游 1](https://shinshin86.github.io/mesh-avatar-studio/play/) · [上游 2](https://github.com/shinshin86/mesh-avatar-studio) | 林间一瞥的变形与视线参考；不使用原角色。 |
| D06 | Looseleaf | [上游 1](https://kevintngo.github.io/looseleaf/) · [上游 2](https://github.com/kevintngo/looseleaf) · [X / @lxfater](https://x.com/lxfater/status/2122615741568733237) · [X / @KanaWorks_AI](https://x.com/KanaWorks_AI/status/2111461426657423588) · [X / @guanmo_ai](https://x.com/guanmo_ai/status/2125922208421978615) · [X / @Kubai087](https://x.com/Kubai087/status/2119831380276523207) | 折页观察站的纸面参考；未确认 X 发布帖。 |
| D07 | Papertrails | [X / @xikhar](https://x.com/xikhar/status/2122682962647122403) · [上游 2](https://github.com/xikhar/papercraft) · [上游 3](https://xikhar.github.io/papertrails/) · [上游 4](https://github.com/xikhar/papertrails/tree/5a284f71164ea3bd54ee788553e21f7f21a1b7b7) | 对应 Saltmarsh；原帖正文讨论 Papertrails、Fable 与 Opus；未核实是否为首发。 |
| D08 | 程序化水粉／油画世界 | [X / @rewind02](https://x.com/rewind02/status/2122298720955830563) · [X / @rewind02](https://x.com/rewind02/status/2121216070375612527) · [X / @NegativeVibrat1](https://x.com/NegativeVibrat1/status/2126838376523309238) · [X / @elyradream](https://x.com/elyradream/status/2126498813661913532) · [X / @purelivn](https://x.com/purelivn/status/2126321608860037351) · [X / @BilalGreyrat](https://x.com/BilalGreyrat/status/2124884777501172045) | 候潮的厚涂参考；关注远近层次，不凭画风断定 AI。 |
| D09 | Catomino | [上游 1](https://store.steampowered.com/app/4303380/) | 窗边的四个座位参考；借鉴约束，不复用原画。 |
| D10 | 单 HTML 中土风塔防 | [X / @sunset_evm](https://x.com/sunset_evm/status/2122338014529503368) · [X / @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2122947921708822860) | 苔桥守望参考；单文件是工程形式，不能证明由 AI 做出。 |
| D11 | HD-2D Godot 模板 | [上游 1](https://github.com/Meowa-AI/HD2D-template-meowa) · 原演示页 `game.meowa.ai/hd2d/` 于 2026-12-26 返回 404，保留源码入口 | Godot 参考模板；不新增为本仓展厅条目。 |
| D12 | 像素 Splat 与 2.5D | [X / @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2123340518125916209) · [X / @thomas_guilcher](https://x.com/thomas_guilcher/status/2123191800701870122) · [X / @suemaruuuuuuX](https://x.com/suemaruuuuuuX/status/2124144043366244744) | 原初点云匣相关参考；点云、像素与 2.5D 不等同实现机制。 |
| D13 | 安静天气和环境动效 | [X / @NegativeVibrat1](https://x.com/NegativeVibrat1/status/2126838376523309238) · [X / @elyradream](https://x.com/elyradream/status/2126498813661913532) · [X / @purelivn](https://x.com/purelivn/status/2126321608860037351) · [X / @BilalGreyrat](https://x.com/BilalGreyrat/status/2124884777501172045) · [X / @rewind02](https://x.com/rewind02/status/2122298720955830563) · [X / @rewind02](https://x.com/rewind02/status/2121216070375612527) | 候潮的天气与氛围参考；按帖核对工具，不作模型推断。 |
| D14 | 像素树的风 | [上游 1](https://www.spritecook.ai/blog/pixel-art-trees-wind-animation) · [X / @vikingmute](https://x.com/vikingmute/status/2121584360247988409) · [X / @asynkimo](https://x.com/asynkimo/status/2121230694860890582) | 风中像素林参考；观察有方向的起风、传播和停风。 |
| D15 | 可互动小场景和 UI | [X / @lxfater](https://x.com/lxfater/status/2122615741568733237) · [X / @KanaWorks_AI](https://x.com/KanaWorks_AI/status/2111461426657423588) · [X / @guanmo_ai](https://x.com/guanmo_ai/status/2125922208421978615) · [X / @Kubai087](https://x.com/Kubai087/status/2119831380276523207) | 折页观察站的微交互参考；按原帖核对是否明确涉及 AI。 |

### 工具待评估

| 编号 | 案例 | 公开来源 | 可借鉴点与边界 |
| --- | --- | --- | --- |
| T01 | Polyfork | [上游 1](https://polyfork.dev/asset/pop-top-camper-van-62a322) | 资产工具候选；查看器对照需另检许可、体积和真实端表现。 |
| T02 | OhMyGame | [上游 1](https://github.com/WhiteTowerAI/ohmygame) · [上游 2](https://ohmygame.ai/docs/) · [上游 3](https://ohmygame.ai/community/) | AI 游戏工具候选；可看首方文档，不据此推断具体产物品质。 |
| T03 | 角色动作工具 | [上游 1](https://github.com/shinshin86/still2rig-psd) · [上游 2](https://github.com/shinshin86/live2d-add-motion-sample-web-ui) · [上游 3](https://github.com/shinshin86/mesh-avatar-studio) | 角色绑定与网页运动的候选工具；逐工具核实用途和许可。 |
| T04 | Flutter Games | [上游 1](https://github.com/flutter/games) · [上游 2](https://flutter.dev/games) | Flutter 游戏生态参考，不是 AI 工具采购或安装建议。 |
| T05 | Pixelmon | [X / @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2119792618431238536) · [上游 2](https://github.com/grymmjack/pixelmon) | 像素工具候选；转述与源码分开，未核实 AI 产物或本仓采用。 |

### 后续 X 线索

| 编号 | 案例 | 公开来源 | 可借鉴点与边界 |
| --- | --- | --- | --- |
| R01 | 榉林 | [X / @threejs](https://x.com/threejs/status/2128478520854896650) · [上游 2](https://akella.github.io/codevember-2026/24/) | 作者演示与原版网页；AI 使用未核实。 |
| R02 | 雪松 | [X / @madebywild](https://x.com/madebywild/status/2128447734046765060) · [上游 2](https://tree.by.wild.builders/) | 水彩树步骤可观察；未找到官方公开源码。 |
| R03 | 小镇 | [X / @Rainandust](https://x.com/Rainandust/status/2128675595089494463) | 以演示视频做对照，不把其他作品的源码当成小镇。 |
| R04 | Niwa | [X / @noireservoir](https://x.com/noireservoir/status/2129442682531660010) | 昼夜和多机位对照；原帖不是已确认的可玩版。 |
| R05 | 独钓寒江雪 | [X / @gofelixpy](https://x.com/gofelixpy/status/2130158232320799173) | 复现队列；公开源码和真机证据待核。 |
| R06 | 早期复刻参考 | [X / @loktar00](https://x.com/loktar00/status/2126862208097567084) | 聊天中提供的原帖；作品身份和 AI 方法待核，不进入 16 个 Demo 的计数。 |


## 2026-12-11 复查：新增或补齐视频参考

以下仅为作品或制作线索；未确认源码许可或完整工具链的不列入可复用 Skills。[视频索引和校验值](REFERENCE-VIDEOS.md#2026-12-11补齐-9-段参考视频)。

| 案例 | 观察与用途 |
| --- | --- |
| [太空游乐场微缩景](https://x.com/apekshik/status/2131066913824309623) | 微缩景与光影；未确认可玩版或源码。 |
| [The North Shore 雪地滑行](https://x.com/Ravine_Studios/status/2131075722253050226) | 滑行轨迹、留痕与雪景；公开展示片，不当作可玩版。 |
| [林中机械遗迹](https://x.com/threejs/status/2131163819645026652) | Three.js 展示帖；作者与可玩入口另核。 |
| [雨后枫叶苔球](https://x.com/cfenghub/status/2130965244034023885) | 可参考叶片脱落、阻尼和再生；制作过程为发帖者自述。 |
| [林径厚涂场景](https://x.com/Zedumoff/status/2130302833106784451) | 林径与松树层次的视觉参考；不作为同款交互证明。 |
| [人像星点光效](https://x.com/threejs/status/2130589511877075097) | Three.js 展示帖；发光材质与人像光效参考，作者另核。 |
| [雪景水晶球](https://x.com/threejs/status/2130242796368077168) | Three.js 展示帖；玻璃与微缩环境光参考，作者另核。 |
| [《银翼杀手 2049》雪中台阶](https://x.com/apekshik/status/2129654356014239902) | 发帖者注明电影主题；仅画面参考，不复用影视资产。 |
