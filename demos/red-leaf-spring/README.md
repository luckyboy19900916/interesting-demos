# 红叶找春天

一本会自己站起来的纸书。一片红叶想找春天，孩子点一点屏幕，跟着它走过秋天的村子、点亮夜里的路灯、在雪丛里找朋友，最后看它长成一棵大树。一遍约一分半钟，适合三到六岁，竖着拿手机看。

![四章：秋、夜、雪、春](preview.jpg)

## 怎么玩

- **走路**：点哪里走哪里，按住拖着走也行。电脑上可以用方向键或 WASD。
- **找不到路**：站着不动九秒，红叶会跳起来招手；离得远时，会有一颗纸星星领路。
- **声音**：右上角的音符按钮，或 `M` 键。

| 章 | 孩子做什么 | 会发生什么 |
| --- | --- | --- |
| 秋 | 追红叶 | 风一次次把它吹远，飞过屋顶 |
| 夜 | 走到路灯下 | 点亮三盏灯，红叶看见光飞回来 |
| 雪 | 走到雪丛旁 | 白兔、雪人、小鹿依次弹出来，红叶在鹿角上 |
| 春 | 跟到空地 | 红叶躺下，长成一棵大树 |

换章时整个世界平躺回纸面，翻过一页，下一章再站起来。

## 启动

在仓库根目录运行 `./serve.sh`，打开 `/demos/red-leaf-spring/`。不用安装，也不用联网。

网址后可以加：`?chapter=1..4` 从某一章开始，`?mute=1` 静音，`?auto=1` 自己走完全书（用来检查）。

自检：`node demos/red-leaf-spring/verify.mjs`

## 受谁启发，用了谁的东西

纸艺世界来自 **[Papertrails](https://github.com/xikhar/papertrails)**（作者 Shikhar，MIT）：程序、模型、贴图、纸声和钢琴都是原作的，版权说明在 [engine/LICENSE](engine/LICENSE)。**这本书自己做的是**故事、四章的流程、翻页、红叶和弹出的动物、竖屏构图、中文字幕。

| 内容 | 来源 | 许可 |
| --- | --- | --- |
| `engine/`、`models/`、`textures/` | Papertrails，提交 `5a284f7` | MIT |
| `vendor/three/` | three.js r187 | MIT |
| `fonts/book.woff2` | 霞鹜文楷 Lite（只留书里用到的字） | OFL 1.1 |
| `story/`、`index.html` | 本仓库 | MIT |

### 对原作程序的改动

- `engine/world/world.js`：加了 `state.hush`，整本书可以一起平躺、一起站起来。
- `engine/core/biomes.js`：季节改成三块固定区域，互不掺杂。
- `engine/assets/loader.js`、`engine/core/config/assets.js`：模型压缩后再传，从 6.1 MB 降到 1.6 MB。
- 大图转成 WebP；没用到的开始页、地图册、图鉴没有带过来。

## 改故事

字幕、站点和每章流程都在 [story/chapters.js](story/chapters.js)。**加了新字要重做字体**，否则会显示成别的字体，自检会报出缺哪些字。

## 还没确认的

只在电脑上的模拟手机里完整走过。真手机上的流畅度、声音和加载速度还没试。
