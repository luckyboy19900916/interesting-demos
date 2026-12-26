import { topics, works, posts, tracks, skills } from './catalog.mjs';
import { reviews, reviewDate, reviewPath, skillUrl } from './practice.mjs';

const DEMOS = [
  {
    "slug": "red-leaf-spring",
    "code": "X01",
    "title": "红叶找春天",
    "subtitle": "会自己站起来的纸书",
    "stack": "Three.js · 纸艺世界来自 Papertrails（MIT）",
    "summary": "一片红叶想找春天。点一点屏幕，跟着它走过秋天的村子、点亮夜里的路灯、在雪丛里找朋友，最后看它长成一棵大树。",
    "controls": "点哪里走哪里，也可以按住拖着走 · 方向键 / WASD · M 键静音",
    "metrics": "模拟手机（390×844）与桌面（1280×800）完整走完四章，没有报错；真手机还没试。",
    "testCmd": "node demos/red-leaf-spring/verify.mjs",
    "href": "./demos/red-leaf-spring/index.html",
    "readme": "./demos/red-leaf-spring/README.md",
    "thumb": "./demos/red-leaf-spring/preview.jpg"
  },
  {
    "slug": "snow-river",
    "code": "X05",
    "title": "独钓寒江雪",
    "subtitle": "小熊猫钓上来一个塞子",
    "stack": "Three.js · 受 @gofelixpy 的作品启发，程序自写",
    "summary": "雪夜的江上，小熊猫在船头钓鱼。它钓上来的是江底的塞子——江水流光，螃蟹爬出来，蚌壳里藏着珍珠。",
    "controls": "点红浮标拔塞子 · 点水面起涟漪 · 拖动转着看 · M 键静音",
    "metrics": "模拟手机（390×780）上点、拖走通，没有报错；真手机还没试。",
    "testCmd": "node demos/snow-river/verify.mjs",
    "href": "./demos/snow-river/index.html",
    "readme": "./demos/snow-river/README.md",
    "thumb": "./demos/snow-river/preview.jpg"
  },
  {
    "slug": "autumn-walk",
    "code": "X06",
    "title": "走进秋天",
    "subtitle": "帮秋天找回颜色",
    "stack": "Three.js · 受 @rewind02 的可步行油画启发，程序自写",
    "summary": "秋天的颜色丢了，林子只剩铅笔灰。找到红狐狸、黄小鸭、绿青蛙，颜色就一圈圈染回来。",
    "controls": "按住屏幕往前走，左右拐弯 · 方向键 / WASD · M 键静音",
    "metrics": "模拟手机（390×780）上按住屏幕走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/autumn-walk/verify.mjs",
    "href": "./demos/autumn-walk/index.html",
    "readme": "./demos/autumn-walk/README.md",
    "thumb": "./demos/autumn-walk/preview.jpg"
  },
  {
    "slug": "water-koto",
    "code": "X03",
    "title": "水琴",
    "subtitle": "点点水面，哄月亮睡觉",
    "stack": "Three.js · 受 @KanaWorks_AI 的水琴启发，程序自写",
    "summary": "月亮睡不着。点点水面，涟漪荡过去叫醒荷花，六朵荷花一起唱《茉莉花》，月亮打个哈欠，盖上云被子睡着了。",
    "controls": "点水面叫醒荷花、弹出音符，手指划过是一串音 · 1–6 键 · M 键静音",
    "metrics": "模拟手机（390×780）上走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/water-koto/verify.mjs",
    "href": "./demos/water-koto/index.html",
    "readme": "./demos/water-koto/README.md",
    "thumb": "./demos/water-koto/preview.jpg"
  },
  {
    "slug": "record-town",
    "code": "X07",
    "title": "唱片小镇",
    "subtitle": "种几座房子，写一首歌",
    "stack": "Three.js · 受 @Rainandust 的 Nocturne 启发，程序自写",
    "summary": "唱片上站着一圈小房子，转到唱针底下就唱一个音，楼越高音越高。把空地盖满，就是自己写的一首歌，还能连小镇一起送给朋友。",
    "controls": "点空地盖房子，点房子加高一层 · 拖动拨唱片 · M 键静音",
    "metrics": "模拟手机（390×780）上试过盖房、加高、拨唱片和送给朋友，没有报错；真手机还没试。",
    "testCmd": "node demos/record-town/verify.mjs",
    "href": "./demos/record-town/index.html",
    "readme": "./demos/record-town/README.md",
    "thumb": "./demos/record-town/preview.jpg"
  },
  {
    "slug": "rain-store",
    "code": "X08",
    "title": "雨夜便利店",
    "subtitle": "下雨了，小动物来躲雨",
    "stack": "Three.js · 受 @BilalGreyrat 的便利店启发，程序自写",
    "summary": "雨夜里，小动物一个个来便利店躲雨，孩子看图给它们递上热包子、热牛奶。最后把招牌点亮，帮小鸭子等来妈妈，雨停了，天亮了，出彩虹了。",
    "controls": "点卡片递吃的，点招牌点亮它 · 拖动转着看 · M 键静音",
    "metrics": "模拟手机（390×780）上走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/rain-store/verify.mjs",
    "href": "./demos/rain-store/index.html",
    "readme": "./demos/rain-store/README.md",
    "thumb": "./demos/rain-store/preview.jpg"
  },
  {
    "slug": "last-train",
    "code": "X09",
    "title": "末班地铁",
    "subtitle": "送小兔子去外婆家",
    "stack": "Three.js · 受 @diegocabezas01 的城市剖面启发，程序自写",
    "summary": "把城市切开来看：陪小兔子坐扶梯、买票、叫醒打瞌睡的小老鼠，赶上末班车。地铁从山里钻出来，沿着孩子点亮的星星飞上天，去月亮旁边的外婆家。",
    "controls": "跟着光圈点 · 拖动转着看 · M 键静音",
    "metrics": "模拟手机（390×780）上走完全程两遍，没有报错；真手机还没试。",
    "testCmd": "node demos/last-train/verify.mjs",
    "href": "./demos/last-train/index.html",
    "readme": "./demos/last-train/README.md",
    "thumb": "./demos/last-train/preview.jpg"
  },
  {
    "slug": "neon-arcade",
    "code": "X10",
    "title": "星光游戏厅",
    "subtitle": "抓个娃娃，送给淋雨的小动物",
    "stack": "Three.js · 受 @teddyaisi 的雨夜东京街机启发，程序自写",
    "summary": "下雨的夜里，街角的游戏厅还亮着。淋湿的小动物跑来躲雨，孩子亲手开抓娃娃机，抓出它们想要的娃娃。最后纸箱里的小猫想要的，是一个家。",
    "controls": "点娃娃对准 · 按“抓”放下爪子 · M 键静音",
    "metrics": "模拟手机竖屏和横屏各走完两遍，没有报错；真手机还没试。",
    "testCmd": "node demos/neon-arcade/verify.mjs",
    "href": "./demos/neon-arcade/index.html",
    "readme": "./demos/neon-arcade/README.md",
    "thumb": "./demos/neon-arcade/preview.jpg"
  },
  {
    "slug": "moon-boat",
    "code": "X11",
    "title": "月亮船",
    "subtitle": "送月亮回天上",
    "stack": "Three.js · 受 JungleSilicon 的像素点云启发，程序自写",
    "summary": "月亮打瞌睡掉进了星河，变成一条小船。孩子用手指带着小巫师划船，一路点灯、叫醒小动物，河上的光点连起来是一首《小星星》，最后穿过星门，月亮回家。",
    "controls": "按住前面的河水 · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/moon-boat/verify.mjs",
    "href": "./demos/moon-boat/index.html",
    "readme": "./demos/moon-boat/README.md",
    "thumb": "./demos/moon-boat/preview.jpg"
  },
  {
    "slug": "ice-lantern",
    "code": "X12",
    "title": "冰上的灯",
    "subtitle": "送小雁去找妈妈",
    "stack": "Three.js · 受 @Ravine_Studios 的 The North Shore 启发，程序自写",
    "summary": "大雁南飞，一只小雁掉了队。孩子用手指带着小女孩滑冰，绕一圈叫醒一个朋友：冰底下的鱼、冻住的星星、雪堆里的小狐狸；最后在冰上画一颗最大的心，雁妈妈看见了。",
    "controls": "按住冰面滑过去 · 按在圈里会自己绕 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/ice-lantern/verify.mjs",
    "href": "./demos/ice-lantern/index.html",
    "readme": "./demos/ice-lantern/README.md",
    "thumb": "./demos/ice-lantern/preview.jpg"
  },
  {
    "slug": "snow-globe",
    "code": "X13",
    "title": "摇一摇",
    "subtitle": "水晶球里的四季",
    "stack": "Three.js · 受 @threejs 转发的雪景水晶球启发，程序自写",
    "summary": "水晶球里住着小兔子和它的雪人。摇一次换一个季节：春天雪人化了，孩子帮小兔子把胡萝卜鼻子种下去，夏天浇水，秋天拔萝卜，再摇回冬天，雪人又回来了。",
    "controls": "左右摇（手机可以真的晃） · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/snow-globe/verify.mjs",
    "href": "./demos/snow-globe/index.html",
    "readme": "./demos/snow-globe/README.md",
    "thumb": "./demos/snow-globe/preview.jpg"
  },
  {
    "slug": "mars-playground",
    "code": "X14",
    "title": "火星游乐场",
    "subtitle": "谁来陪我玩",
    "stack": "Three.js · 受 @apekshik 的太空游乐场启发，程序自写",
    "summary": "小宇航员一个人在火星上荡秋千。孩子推推空秋千、挖开沙堆、送出小熊，把三个躲着的外星小朋友一个个请出来一起玩。",
    "controls": "跟着光圈点 · 拖着转 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/mars-playground/verify.mjs",
    "href": "./demos/mars-playground/index.html",
    "readme": "./demos/mars-playground/README.md",
    "thumb": "./demos/mars-playground/preview.jpg"
  },
  {
    "slug": "moss-ball",
    "code": "X15",
    "title": "小蜗牛的星球",
    "subtitle": "走一圈，要一个秋天",
    "stack": "Three.js · 受 @cfenghub 的枫叶苔球启发，程序自写",
    "summary": "一颗吊着的苔藓球，是小蜗牛的整个世界。它慢慢走了一圈，遇见瓢虫、大雨和萤火虫；冬天过去，走过的路都开了花。",
    "controls": "跟着光圈点 · 拖着转 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/moss-ball/verify.mjs",
    "href": "./demos/moss-ball/index.html",
    "readme": "./demos/moss-ball/README.md",
    "thumb": "./demos/moss-ball/preview.jpg"
  },
  {
    "slug": "honey-path",
    "code": "X16",
    "title": "五桶蜂蜜",
    "subtitle": "从一数到五",
    "stack": "Three.js · 受 @Zedumoff 的厚涂森林启发，程序自写",
    "summary": "小熊一跳，五桶蜂蜜全滚进了松林。孩子帮它一桶一桶找回来，每找到一桶就多一个朋友，最后从一数到五。",
    "controls": "跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/honey-path/verify.mjs",
    "href": "./demos/honey-path/index.html",
    "readme": "./demos/honey-path/README.md",
    "thumb": "./demos/honey-path/preview.jpg"
  },
  {
    "slug": "stone-giant",
    "code": "X17",
    "title": "石头巨人睡着了",
    "subtitle": "谁来给它上发条",
    "stack": "Three.js · 受 @threejs 展示的作品启发，程序自写",
    "summary": "密林里睡着一个石头巨人，脑门里的大钟停了。孩子找回三个躲起来的小齿轮，上好发条，巨人睁开眼，从画框里伸手送出一朵花。",
    "controls": "找齿轮 · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/stone-giant/verify.mjs",
    "href": "./demos/stone-giant/index.html",
    "readme": "./demos/stone-giant/README.md",
    "thumb": "./demos/stone-giant/preview.jpg"
  },
  {
    "slug": "hush-castle",
    "code": "X18",
    "title": "嘘，小王子睡着了",
    "subtitle": "别让小怪兽吵醒他",
    "stack": "Three.js · 受 @sunset_evm 的微缩塔防启发，程序自写",
    "summary": "月光下的小山谷，一支吵闹的小怪兽乐队走向城堡。孩子在路边摆上会唱摇篮曲的小塔，把它们一个个哄睡，盖好被子，再帮小王子关灯。",
    "controls": "点圆圈放小塔 · 盖被子 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/hush-castle/verify.mjs",
    "href": "./demos/hush-castle/index.html",
    "readme": "./demos/hush-castle/README.md",
    "thumb": "./demos/hush-castle/preview.jpg"
  },
  {
    "slug": "hippo-run",
    "code": "X19",
    "title": "太阳，等等我",
    "subtitle": "小河马追着跑",
    "stack": "Three.js · 受 @jony_palino 的河马跑步动画启发，程序自写",
    "summary": "太阳要下山了，小河马还没跟它说晚安。它踩着水追过红树林，捎上小鸭子和小青蛙，跑到海边，正好赶上太阳眨眼说“明天见”。",
    "controls": "点小河马跳 · 点朋友带上 · 点三下冲刺 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/hippo-run/verify.mjs",
    "href": "./demos/hippo-run/index.html",
    "readme": "./demos/hippo-run/README.md",
    "thumb": "./demos/hippo-run/preview.jpg"
  },
  {
    "slug": "paper-fan",
    "code": "X20",
    "title": "转一转，江南",
    "subtitle": "指尖一拨，小镇就醒",
    "stack": "Three.js · 受 @Rainandust 的唱片机水乡启发，程序自写",
    "summary": "八音盒上立着折扇和江南水乡。拧三下发条，它唱起《茉莉花》；转一转盒子，小船上的阿宝就往前划，点亮路灯、钻过石桥、摘一枝梅花，去敲外婆家的门。",
    "controls": "点钥匙拧发条 · 往左拨转盒子 · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/paper-fan/verify.mjs",
    "href": "./demos/paper-fan/index.html",
    "readme": "./demos/paper-fan/README.md",
    "thumb": "./demos/paper-fan/preview.jpg"
  },
  {
    "slug": "cloud-shrine",
    "code": "X21",
    "title": "云上的小神社",
    "subtitle": "小狐狸在等萤火虫回家",
    "stack": "Three.js · 受 @noireservoir 的 Niwa 浮岛启发，程序自写",
    "summary": "云海上漂着一座像素小岛。太阳下山，帮小狐狸点亮石灯笼；天黑了摇响神社的铃铛，萤火虫就从云里飞回池塘，排成一颗心；再给迷路的那只照个路，它落在小狐狸的鼻子上。",
    "controls": "跟着光圈点 · 手指左右拖转岛 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/cloud-shrine/verify.mjs",
    "href": "./demos/cloud-shrine/index.html",
    "readme": "./demos/cloud-shrine/README.md",
    "thumb": "./demos/cloud-shrine/preview.jpg"
  },
  {
    "slug": "cat-nap",
    "code": "X22",
    "title": "小猫挤一挤",
    "subtitle": "谁都想睡在太阳底下",
    "stack": "Three.js · 受 @IndieGameJoe 分享的猫咪排座玩法启发，程序自写",
    "summary": "天窗漏下一块方方的太阳，五只形状不同的猫都想挤进去睡午觉。帮它们一只一只躺进发光的格子里，正好挤满；太阳挪走了，大家一起跟着挪一挪，打着呼噜睡着了。",
    "controls": "点猫或把猫拖进发光的格子 · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，点和拖都试过，没有报错；真手机还没试。",
    "testCmd": "node demos/cat-nap/verify.mjs",
    "href": "./demos/cat-nap/index.html",
    "readme": "./demos/cat-nap/README.md",
    "thumb": "./demos/cat-nap/preview.jpg"
  },
  {
    "slug": "last-bus",
    "code": "X23",
    "title": "等末班车",
    "subtitle": "小兔在雪里等妈妈回家",
    "stack": "Three.js · 受 @AnasAbdin 的八色像素画启发，程序自写",
    "summary": "雪夜的公交站，只用八种颜色画成。小兔提着灯笼等末班车：点亮灯笼、接住雪花，举起灯笼让司机看见。车开走了，妈妈就站在那里；两个一起踩着雪回家，留下一大一小两串脚印。",
    "controls": "跟着光圈点 · 手指左右拖转画面 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/last-bus/verify.mjs",
    "href": "./demos/last-bus/index.html",
    "readme": "./demos/last-bus/README.md",
    "thumb": "./demos/last-bus/preview.jpg"
  },
  {
    "slug": "ember-town",
    "code": "X24",
    "title": "借一点火",
    "subtitle": "小火龙给每家送火种",
    "stack": "Three.js · 受 @danjan_design 的 Ember Forge 小镇启发，程序自写",
    "summary": "火山脚下的像素小镇，岩浆河从房子中间流过。太阳下山了，家家的火都熄了，小火龙提着灯笼去岩浆河借一点火，一家一家送过去；钟楼一响，全镇的窗户都亮了。最后，她把剩下的一点火还给小岛上的火盆。",
    "controls": "跟着光圈点 · 手指左右拖转画面 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/ember-town/verify.mjs",
    "href": "./demos/ember-town/index.html",
    "readme": "./demos/ember-town/README.md",
    "thumb": "./demos/ember-town/preview.jpg"
  },
  {
    "slug": "old-screen",
    "code": "X25",
    "title": "旧电脑里的小芽",
    "subtitle": "浇浇水，小芽就长高",
    "stack": "Three.js · 受 @eddietree 的复古像素林中场景启发，程序自写",
    "summary": "草丛里躺着一台长了青苔的旧电脑，屏幕里有一盆小芽。小雨给电脑旁的空地浇水，地上长出花，屏幕里的小芽也跟着长高；按一下绿按钮，屏幕里出了太阳，里里外外的花一起开，还飞出一只小蝴蝶。",
    "controls": "跟着光圈点 · 手指左右拖转画面 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/old-screen/verify.mjs",
    "href": "./demos/old-screen/index.html",
    "readme": "./demos/old-screen/README.md",
    "thumb": "./demos/old-screen/preview.jpg"
  },
  {
    "slug": "snow-pine",
    "code": "X26",
    "title": "小红鸟和松树",
    "subtitle": "下雪天，小松树来了客人",
    "stack": "Three.js · 受 @madebywild 的水彩树启发，程序自写",
    "summary": "纸上的蓝色水彩画：雪地里一棵孤单的小松树。小红鸟飞来做客，帮它抖掉雪、挂上红果子；小兔子顺着脚印来了；树顶放上星星，转一转，小松树就唱起《平安夜》。",
    "controls": "跟着光圈点 · 手指左右拖转树 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/snow-pine/verify.mjs",
    "href": "./demos/snow-pine/index.html",
    "readme": "./demos/snow-pine/README.md",
    "thumb": "./demos/snow-pine/preview.jpg"
  },
  {
    "slug": "puddle-hop",
    "code": "X27",
    "title": "水洼那边",
    "subtitle": "跳进水洼，去灯笼街玩",
    "stack": "Canvas 像素 · 用 OpenPixel 水洼倒影的 MIT 画法",
    "summary": "下雨的夜里，穿黄雨衣的小女孩在水洼里看见另一条街：挂满灯笼，天上游着鲸鱼，还有个女孩在招手。跳进去，画面整个翻过来；两个人听鲸鱼唱歌、放一盏天灯，再跳回家，雨已经停了。",
    "controls": "跟着光圈点 · 点水洼泛波纹 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/puddle-hop/verify.mjs",
    "href": "./demos/puddle-hop/index.html",
    "readme": "./demos/puddle-hop/README.md",
    "thumb": "./demos/puddle-hop/preview.jpg"
  },
  {
    "slug": "pinwheel-wind",
    "code": "X28",
    "title": "风来了",
    "subtitle": "小刺猬举着风车等风",
    "stack": "Canvas 像素 · 受 SpriteCook 风中像素树教程启发，画面程序自画",
    "summary": "今天一点风也没有，小刺猬的风车不转。吹口气、问问大橡树和松树，再点远处的白桦，风就顺着小路吹过来：树冠一簇一簇地摇，风车呼呼转，八音盒跟着转速唱《蓝色多瑙河》。天黑了，小刺猬缩成小球睡着。",
    "controls": "跟着光圈点 · 点哪棵树它就摇 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/pinwheel-wind/verify.mjs",
    "href": "./demos/pinwheel-wind/index.html",
    "readme": "./demos/pinwheel-wind/README.md",
    "thumb": "./demos/pinwheel-wind/preview.jpg"
  },
  {
    "slug": "beech-nest",
    "code": "X29",
    "title": "鸟妈妈回家",
    "subtitle": "阳光里，小鸟在等妈妈",
    "stack": "Three.js · 受 @threejs 分享的榉林作品启发，程序自写",
    "summary": "躺在榉树林里往上看，光柱穿过树叶。三只小鸟在窝里等妈妈：点鸟窝叫妈妈，点太阳请云让开，光里飞来的鸟妈妈转着圈回家，一只一只喂饱小鸟；天黑了，她张开翅膀盖住小鸟，萤火虫亮起来。",
    "controls": "跟着光圈点 · 点小鸟会叽叽叫 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/beech-nest/verify.mjs",
    "href": "./demos/beech-nest/index.html",
    "readme": "./demos/beech-nest/README.md",
    "thumb": "./demos/beech-nest/preview.jpg"
  },
  {
    "slug": "picnic-list",
    "code": "X30",
    "title": "星期六去野餐",
    "subtitle": "小兔把要带的东西一样样打勾",
    "stack": "网页 · 用 Looseleaf 的 MIT 手绘引擎（Kevin Ngo）",
    "summary": "星期五晚上，小兔在手绘本子上计划野餐：给冰淇淋和气球打勾，从贴纸里请来两个朋友，请雨明天别来，点月亮睡觉。星期六点“出发！”，整页本子飞走，野餐垫铺满桌面，大家一起吃东西、放气球。",
    "controls": "跟着光圈点 · 点小动物会叫 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/picnic-list/verify.mjs",
    "href": "./demos/picnic-list/index.html",
    "readme": "./demos/picnic-list/README.md",
    "thumb": "./demos/picnic-list/preview.jpg"
  },
  {
    "slug": "sea-giant",
    "code": "X31",
    "title": "海上的大个子",
    "subtitle": "下雨的夜里，去点亮他的心",
    "stack": "Three.js · 受 @chongdashu 的 Tidebreaker 启发，程序自写",
    "summary": "暴风雨把海上大个子心里的光浇灭了。提着灯的小孩跳过一根根木桩，把灯里的光分给他；大个子醒来，把小孩托到胸前，用心里的光给迷路的小船照路。乌云散开，月亮出来，他睡着了，心里的光一直亮着。",
    "controls": "跟着光圈点 · 左右拖一点转着看 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/sea-giant/verify.mjs",
    "href": "./demos/sea-giant/index.html",
    "readme": "./demos/sea-giant/README.md",
    "thumb": "./demos/sea-giant/preview.jpg"
  },
  {
    "slug": "star-tunnel",
    "code": "X32",
    "title": "星星隧道",
    "subtitle": "小熊开着飞船，穿过大圆环回家",
    "stack": "Three.js · 受 @yugen_matuni 的 Keraunos 启发，程序自写",
    "summary": "小熊在太空站玩了一整天，开着白色小飞船穿过一圈圈绿色大圆环回家。路上请圆门像花一样打开，收好三颗星星糖，带上一个迷路的小机器人，再打开大灯，把坏了灯的一段隧道一圈圈照亮。出了隧道，小行星上的小房子就是家，妈妈从窗户里探出头来。",
    "controls": "跟着光圈点 · 左右拖一点转着看 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/star-tunnel/verify.mjs",
    "href": "./demos/star-tunnel/index.html",
    "readme": "./demos/star-tunnel/README.md",
    "thumb": "./demos/star-tunnel/preview.jpg"
  },
  {
    "slug": "snow-angels",
    "code": "X33",
    "title": "雪地里长出了翅膀",
    "subtitle": "两个小伙伴，在路灯下的雪地里",
    "stack": "Canvas 像素 · 受 @dmitri_builds 的雪天使像素动画启发，程序自写",
    "summary": "下雪的晚上，红红和蓝蓝躺在路灯下金黄的雪地里。帮她们一个一个划雪天使，再点亮路灯，让落下来的雪变成金色。两个人拉着手站起来，回头一看，雪地上留下了两对翅膀；旁边的雪人也挥挥树枝手。",
    "controls": "跟着光圈点 · 点小伙伴和雪人会动一动 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/snow-angels/verify.mjs",
    "href": "./demos/snow-angels/index.html",
    "readme": "./demos/snow-angels/README.md",
    "thumb": "./demos/snow-angels/preview.jpg"
  },
  {
    "slug": "singing-fruit",
    "code": "X34",
    "title": "一串会唱歌的果子",
    "subtitle": "洞里的水面上，谁在唱歌",
    "stack": "Three.js · 受 @threejs 转发的红光洞窟启发，改成不吓人的果子，程序自写",
    "summary": "山洞里的水面上，垂着一串睡着的大果子。小小的豆豆在水里喊一声，帮它一颗一颗叫醒大果子，每醒一颗，歌里就多一个声部。点点水面，歌声传到山洞深处，远处的果子也亮了。最后细茎垂下来，把豆豆接回果串上它的位置：一串果子，一个也不少。",
    "controls": "跟着光圈点 · 点果子和豆豆会动一动 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/singing-fruit/verify.mjs",
    "href": "./demos/singing-fruit/index.html",
    "readme": "./demos/singing-fruit/README.md",
    "thumb": "./demos/singing-fruit/preview.jpg"
  },
  {
    "slug": "sky-fish",
    "code": "X35",
    "title": "天上的大鱼",
    "subtitle": "谁还没有睡着呀",
    "stack": "Three.js · 受 @crtvTeknologist 的浮空城市小场景启发，程序自写",
    "summary": "夜里，一座小城浮在半空。灯一盏一盏关了，天上游来一条会发光的大鱼，它在找还没睡着的小朋友。帮它点亮铁塔，找到还亮着的窗：是小米。小米坐上大鱼，绕着小城飞一大圈，尾巴撒下星星；最后大鱼送她回家睡觉。",
    "controls": "跟着光圈点 · 点大鱼、铁塔、小塔会动一动 · 手指拖动转小城 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/sky-fish/verify.mjs",
    "href": "./demos/sky-fish/index.html",
    "readme": "./demos/sky-fish/README.md",
    "thumb": "./demos/sky-fish/preview.jpg"
  },
  {
    "slug": "blossom-tram",
    "code": "X36",
    "title": "开进花树的电车",
    "subtitle": "车顶上睡着一只小狐狸",
    "stack": "Three.js · 受 @pradeepXkapoor 的高斯泼溅小场景启发，程序自写",
    "summary": "很久以前，一辆红色小电车开上山停在这里，旁边长出一棵大花树，整座小山浮在半空。摇摇铃铛、摇摇花树，花瓣落在车顶小狐狸的鼻子上，它打个喷嚏醒了。带它去看小溪流下水阶、小鱼跳出水面；天黑了打开车灯，车窗一格一格亮起来，小狐狸在亮窗下睡着了。",
    "controls": "跟着光圈点 · 点小狐狸、铃铛、花树会动一动 · 手指拖动转小山 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/blossom-tram/verify.mjs",
    "href": "./demos/blossom-tram/index.html",
    "readme": "./demos/blossom-tram/README.md",
    "thumb": "./demos/blossom-tram/preview.jpg"
  },
  {
    "slug": "turtle-house",
    "code": "X37",
    "title": "驮着家的老乌龟",
    "subtitle": "背上有一扇圆圆的木门",
    "stack": "Three.js · 受 @pradeepXkapoor 的高斯泼溅小场景启发，程序自写",
    "summary": "竹林边趴着一只很老很老的乌龟，背上驮着一座红色小房子，房顶长出一棵红叶树。叫醒它，敲敲壳上的圆木门，小老鼠探出头来说早上好；摇落红叶，叶子在池塘里变成小船；天黑了点亮灯笼，跟小老鼠说晚安。",
    "controls": "跟着光圈点 · 点老乌龟会眨眼 · 手指拖动转小岛 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/turtle-house/verify.mjs",
    "href": "./demos/turtle-house/index.html",
    "readme": "./demos/turtle-house/README.md",
    "thumb": "./demos/turtle-house/preview.jpg"
  },
  {
    "slug": "dusk-plane",
    "code": "X38",
    "title": "飞机眨眨眼",
    "subtitle": "雨停了，小桃在巷口等爸爸",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 @threejs 转发的雨后小巷启发",
    "summary": "雨刚停的傍晚，穿黄雨衣的小桃在巷口等爸爸下班。点亮路灯，跳进水洼，叫醒墙头的小猫；天上飞过一架飞机，小桃挥手，飞机眨眨灯；巷子尽头亮起一盏小灯，是爸爸骑车回来了。",
    "controls": "跟着光圈点 · 点水洼、小桃、小猫都有反应 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/dusk-plane/verify.mjs",
    "href": "./demos/dusk-plane/index.html",
    "readme": "./demos/dusk-plane/README.md",
    "thumb": "./demos/dusk-plane/preview.jpg"
  },
  {
    "slug": "deer-pond",
    "code": "X39",
    "title": "圆盘里的小池塘",
    "subtitle": "小鹿每天清早都来这里",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 @pradeepXkapoor 的高斯泼溅小场景启发",
    "summary": "清早的松树林起了雾，高高的大圆盘接了一夜雨，变成小池塘。小鹿来找两条小鱼，一红一橙。踩踩水，叫出小鱼，点亮雾里的太阳，把叶子放进池塘，小鱼合力把叶子小船推到小鹿鼻尖，小鹿低头碰碰它们。",
    "controls": "跟着光圈点 · 点水面会起波纹 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/deer-pond/verify.mjs",
    "href": "./demos/deer-pond/index.html",
    "readme": "./demos/deer-pond/README.md",
    "thumb": "./demos/deer-pond/preview.jpg"
  },
  {
    "slug": "cocoa-window",
    "code": "X40",
    "title": "对面也有一颗心",
    "subtitle": "小熊和一扇亮着的窗",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 @okno_studio 的雪夜窗景启发",
    "summary": "雪落了一整晚，小熊守着一杯热可可，望着对面唯一亮着的小窗。热气爬上玻璃，小熊在雾上画出一颗心；街灯亮了，小兔从对面的窗探出身子招手。小熊敲敲玻璃，小兔也敲了两下，大心里多了一颗小黄心。",
    "controls": "跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/cocoa-window/verify.mjs",
    "href": "./demos/cocoa-window/index.html",
    "readme": "./demos/cocoa-window/README.md",
    "thumb": "./demos/cocoa-window/preview.jpg"
  },
  {
    "slug": "red-dot",
    "code": "X41",
    "title": "小红点去哪儿",
    "subtitle": "它想找个地方住下来",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 @notjazii 的动效短片启发",
    "summary": "米白纸上住着一个小红点，它想找个地方安家。点一点，纸翻开，后面藏着雪山和湖；小红点飞上天变成太阳，纸船顺着红光漂来，花里飞出一只蝴蝶，翅膀上刚好少了一个点。太阳把小红点送过去，小红点找到家啦。",
    "controls": "跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/red-dot/verify.mjs",
    "href": "./demos/red-dot/index.html",
    "readme": "./demos/red-dot/README.md",
    "thumb": "./demos/red-dot/preview.jpg"
  },
  {
    "slug": "fox-face",
    "code": "X42",
    "title": "小狐狸，看这里",
    "subtitle": "点一点，叫醒它",
    "stack": "WebGL 网格变形 · 插画由 OpenAI 图像模型按文字生成 · 参照 Mesh Avatar Studio 的做法",
    "summary": "天快黑了，小狐狸坐在树桩上打瞌睡。叫醒它，它的眼睛跟着你的手指转；月亮出来了它抬头看，喂它一颗红浆果，挠挠耳朵，看萤火虫绕着它转圈圈，最后打个大哈欠睡着了。一张插画铺在网格上，眨眼、转头、抖耳朵都是实时变形。",
    "controls": "跟着光圈点 · 手指移动它会跟着看 · 点它的脸会眨眼 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/fox-face/verify.mjs",
    "href": "./demos/fox-face/index.html",
    "readme": "./demos/fox-face/README.md",
    "thumb": "./demos/fox-face/preview.jpg"
  },
  {
    "slug": "walk-home",
    "code": "X43",
    "title": "小狗陪我回家",
    "subtitle": "外婆家到我家，一路走回去",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 Getting There 互动绘本启发",
    "summary": "傍晚，小禾和小狗豆包从外婆家走回家。豆包带路穿过竹林，踩着三块踏石过小溪，吹散山坡上的蒲公英，走到村口敲敲门，妈妈张开手臂迎出来。四章四幅整页插画，每章一个动作。",
    "controls": "跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/walk-home/verify.mjs",
    "href": "./demos/walk-home/index.html",
    "readme": "./demos/walk-home/README.md",
    "thumb": "./demos/walk-home/preview.jpg"
  },
  {
    "slug": "wind-pixel-forest",
    "code": "D14",
    "title": "风中像素林",
    "subtitle": "Directional Gust Pixel Woodland",
    "stack": "Canvas 2D 整数像素渲染 · 有向阵风物理 · Web Audio",
    "summary": "纯手工像素美术与有向阵风物理场结合的林间空地：阵风自西/东掠过时，远景林冠、桦树、橡树、云杉与前景灌木按风场相位差逐层摇曳，落叶随涡旋漂移。",
    "controls": "点画面左右两侧或拖动起风 · 方向键切换风向 · R 重置风场",
    "metrics": "`verify-d14.mjs` 与 `verify-d14-app.mjs` 全部通过；Live Chrome 桌面/移动流畅渲染；0 控制台报错。",
    "testCmd": "node demos/wind-pixel-forest/verify-d14.mjs && node demos/wind-pixel-forest/verify-d14-app.mjs",
    "href": "./demos/wind-pixel-forest/index.html",
    "readme": "./demos/wind-pixel-forest/README.md",
    "thumb": "./demos/wind-pixel-forest/preview.jpg"
  },
  {
    "slug": "tide-headland",
    "code": "D08 / D13",
    "title": "候潮 · 岬角观察室",
    "subtitle": "Quiet-Weather Painterly Triptych",
    "stack": "厚涂三联画混合 · 静谧天气叠加 · Web Audio",
    "summary": "面向海岬的静谧天气观察窗：在薄雾、暮色、细雨三幅厚涂海景间无级过渡，支持 `#still` 静帧模式与横向擦拭对比，配合轻柔海风与雨声。",
    "controls": "左右拖拽或点击切换薄雾 / 暮色 / 细雨 · 支持可逆静帧模式",
    "metrics": "`test-logic.mjs` 全部通过；5 视口 Live Chrome 实测 0 报错。",
    "testCmd": "node demos/tide-headland/test-logic.mjs",
    "href": "./demos/tide-headland/index.html",
    "readme": "./demos/tide-headland/README.md",
    "thumb": "./demos/tide-headland/preview.jpg"
  }
];

const filters = document.getElementById('categories');
const topic = document.getElementById('topic');
const skill = document.getElementById('skill');
const grid = document.getElementById('gallery-grid');
const lightbox = document.getElementById('lightbox');
const practice = document.getElementById('practice');
const references = document.getElementById('references');
const sources = Object.entries(posts);
const lab = document.getElementById('prototypes');
const trials = Object.entries(prototypes).map(([slug, r]) => ({
  slug, ...r, areas: [posts[r.id][2]], tags: posts[r.id][3], action: r.how,
  scope: r.gap, checks: ['node --test experiments/test.mjs'],
}));
const postLink = ([id, [account, title, , , , live, trial]]) =>
  `<a href="https://x.com/${account}/status/${id}" target="_blank" rel="noopener">${title} ↗</a>` +
  (live ? ` · <a href="${live}" target="_blank" rel="noopener">${trial ? '站外操作实测' : '站外入口待验证'} ↗</a>` : '');

function renderGrid() {
  const [key, section, tag] = location.hash.slice(1).split('/');
  const track = key === 'app' ? 'app' : 'game';
  const selected = key === 'book' ? 'book' : topics[section]?.[0] === track ? section : '';
  const options = Object.entries(topics).filter(([, [parent]]) => parent === track);
  topic.replaceChildren(new Option('全部方向', ''), ...options.map(([id, [, label]]) => new Option(label, id)));
  topic.value = selected;
  skill.value = skills[tag] ? tag : '';
  for (const link of filters.children) link.setAttribute('aria-current', String(link.hash === '#' + track));

  const accepts = (ids, tags) => ids.some(id => selected ? id === selected : topics[id][0] === track)
    && (!skill.value || tags.includes(skills[skill.value]));
  const visible = DEMOS.filter(d => {
    const [, , ids, tags] = works[d.slug];
    return accepts(ids, tags);
  });
  const related = sources.filter(([, [, , id, tags]]) => accepts([id], tags));
  const matches = trials.filter(r => accepts(r.areas, r.tags));
  lab.hidden = !matches.length;
  lab.innerHTML = matches.map(r => `
    <article class="trial">
      <a class="trial-preview" href="./experiments/${r.compare}" target="_blank" rel="noopener" aria-label="${r.heading} 从 ${r.moment} 秒对应的动作接手">
        <img src="./experiments/${r.preview}" alt="" width="${r.previewSize?.[0] || 960}" height="${r.previewSize?.[1] || 540}">
      </a>
      <div>
        <small>本仓试验　/　${topics[r.areas[0]][1]}${r.score ? `　·　同屏 ${r.score}/100` : ''}</small>
        <h2>${r.heading}</h2>
        <p>${r.use}</p>
        <div class="trial-actions">
          <a href="./experiments/${r.entry}" target="_blank" rel="noopener">直接操作 ↗</a>
          <a href="./experiments/${r.compare}" target="_blank" rel="noopener">${r.moment} 秒对照</a>
          <button type="button" data-preview="${r.slug}">源码与评估</button>
        </div>
      </div>
    </article>`).join('');
  const gaps = options.filter(([id]) => !selected || id === selected);
  document.getElementById('results').textContent =
    `${selected ? topics[selected][2] : tracks[track]} · ${visible.length} 件上架作品${matches.length ? ' · ' + matches.length + ' 项本仓试验' : ''} · ${related.length} 条 X 参考`;
  const records = Object.entries(reviews).filter(([slug, r]) => accepts(r.areas, works[slug][3]));
  practice.querySelector('summary').textContent = `本仓实践与评估 · ${records.length} 件`;
  practice.querySelector('div').innerHTML = `
    <p>${reviewDate} · ${records.length ? '点作品看操作、源码与评估。下架和仅源码作品保留研究记录。' : '当前方向没有符合条件的本仓评估。'}
    <a href="./docs/PRACTICE.md">全部实践索引</a></p>
    <div class="practice-list">${records.map(([slug, r]) => `
      <button type="button" data-preview="${slug}">
        <small>${r.sample ? '实践样板 · ' : ''}${works[slug][1]} · ${r.method}</small>
        <strong>${works[slug][0]}</strong>
        <span>${r.use}</span>
      </button>`).join('')}
    </div>`;
  if (!visible.length) practice.open = records.length > 0;
  references.open = !visible.length && !records.length && !matches.length;
  references.querySelector('summary').textContent = 'X 站外验证与待补 · ' + related.length + ' 条参考';
  references.querySelector('div').innerHTML = gaps.map(([id, [, name, , priority, gap, evidence, proof]]) => {
    const links = related.filter(([, post]) => post[2] === id);
    return `<h3>${name}</h3><p>X 站外 · ${priority} ${proof ? '已验证' : '待补'} · ${gap}</p><p>${evidence}</p>
      <p>${links.map(postLink).join('　') || '当前筛选下暂无 X 参考'}</p>`;
  }).join('');
  grid.innerHTML = visible.map(d => `
    <article class="folio-card" data-slug="${d.slug}">
      <button type="button" class="plate-btn" data-preview="${d.slug}" aria-label="查看 ${d.title} 的实践详情">
        <img class="plate-img" src="${d.thumb}" alt="${d.title} 作品预览" loading="lazy">
      </button>
      <div class="card-body">
        <div class="card-kicker-row">
          <span class="card-code">${d.code}</span>
          <span class="card-wave">${works[d.slug][2].filter(id => topics[id][0] === track).map(id => topics[id][1]).join(' · ')}</span>
        </div>
        <h2 class="card-title">${d.title}</h2>
        <p class="card-subtitle">${d.subtitle}</p>
        <p class="card-desc">${d.summary}</p>
        <p class="card-stack">${d.stack}</p>
        <p class="skill-tags">${works[d.slug][3].join("　")}</p>
        <div class="card-actions">
          <a class="btn-primary" href="${d.href}" target="_blank" rel="noopener">启动体验 ↗</a>
          <button type="button" class="btn-secondary" data-preview="${d.slug}">实践详情</button>
        </div>
      </div>
    </article>
  `).join('');
}

function openLightbox(slug) {
  const d = DEMOS.find(item => item.slug === slug);
  const trial = trials.find(r => r.slug === slug);
  const r = trial || reviews[slug];
  const [title, status] = trial ? [trial.heading,'本仓试验'] : works[slug];
  const el = id => document.getElementById('lb-' + id);
  el('kicker').textContent = [d?.code, status, ...r.areas.map(id => topics[id][1])].filter(Boolean).join(' · ');
  el('title').textContent = title;
  const img = el('img');
  img.hidden = slug === 'rain-in-la';
  if (img.hidden) img.removeAttribute('src');
  else img.src = trial ? './experiments/' + trial.preview : './demos/' + slug + '/preview.jpg';
  img.alt = title + ' · ' + (trial ? '原型实景' : '作品原有预览');
  for (const field of ['use', 'action', 'result', 'next']) el(field).textContent = r[field];
  el('method').textContent = reviewDate + ' · ' + r.method;
  el('assessment').hidden = !r.assessment;
  el('assessment').textContent = r.assessment || '';
  el('scope').textContent = r.scope || '仅覆盖上述操作。上架状态、真机验收和 X 站外验证单独记录。';
  el('evidence').textContent = '';
  if (r.taps) {
    el('evidence').textContent = '开始后的模拟输入，坐标相对视口左上角，单位为 CSS px。\n竖屏 390 × 780　' +
      r.taps[0] + '\n横屏 844 × 390　' + r.taps[1] + '\n两个视口的末句　' + r.end;
  }
  el('location').textContent = trial ? '在仓库根目录运行' : '在作品目录运行';
  el('cmd').textContent = r.checks.join('\n');
  el('checks').textContent = r.checkResult || '';
  el('controls').textContent = d ? '作品操作　' + d.controls : '';
  el('metrics').textContent = d ? '原有记录（与本次复评分开）　' + d.metrics : '';
  el('skills').innerHTML = r.skills.map(name =>
    `<a href="${skillUrl(name)}" target="_blank" rel="noopener">${name} ↗</a>`).join(' · ');
  const links = sources.filter(([id, post]) => trial ? trial.id === id : post[4].includes(slug));
  el('references').hidden = !links.length;
  el('references').innerHTML = '<h3>X 站外来源与参考</h3>' + links.map(postLink).join('　');
  el('readme').textContent = trial ? '动作对照' : '作品说明';
  el('readme').href = trial ? './experiments/' + trial.compare : './demos/' + slug + '/README.md';
  el('record').href = trial ? './experiments/README.md#' + slug : './' + reviewPath(slug);
  el('launch').hidden = !d && !trial;
  el('launch').textContent = trial ? '直接操作 ↗' : '打开作品 ↗';
  if (trial) el('launch').href = './experiments/' + trial.entry;
  else if (d) el('launch').href = d.href;
  else el('launch').removeAttribute('href');

  el('reproduce').open = false;
  el('source').open = false;
  el('file').textContent = r.source;
  const url = (trial ? './experiments/' : './demos/' + slug + '/') + r.source;
  el('full').href = url;
  // 每次切换作品都换一个容器。上一个文件迟到时只会写入已移除的节点。
  const snippet = document.createElement('pre');
  snippet.tabIndex = 0;
  snippet.setAttribute('aria-label', '实现代码片段');
  el('snippet').replaceChildren(snippet);
  el('source').ontoggle = async event => {
    if (!event.target.open || snippet.textContent) return;
    snippet.textContent = '正在读取源码…';
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const lines = (await response.text()).split('\n');
      const start = lines.findIndex(line => line.includes(r.at));
      if (start < 0) throw new Error('定位不到 ' + r.at);
      snippet.textContent = lines.slice(start, start + 16)
        .map((line, i) => (start + i + 1) + '  ' + line).join('\n');
    } catch (error) {
      snippet.textContent = '无法读取片段（' + error.message + '），请打开完整源文件。';
    }
  };
  lightbox.showModal();
  lightbox.querySelector('.modal-body').scrollTop = 0;
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-preview]');
  if (trigger) openLightbox(trigger.dataset.preview);
  if (event.target === lightbox || event.target.closest('.icon-close')) lightbox.close();
});

for (const [key, label] of Object.entries(tracks)) {
  filters.insertAdjacentHTML('beforeend', `<a class="pill" href="#${key}">${label}</a>`);
}
skill.add(new Option('全部标签', ''));
skills.forEach((label, index) => skill.add(new Option(label, index)));
topic.onchange = skill.onchange = () => {
  const track = filters.querySelector('[aria-current="true"]').hash;
  location.hash = track + '/' + topic.value + (skill.value ? '/' + skill.value : '');
};
window.addEventListener('hashchange', renderGrid);
renderGrid();
