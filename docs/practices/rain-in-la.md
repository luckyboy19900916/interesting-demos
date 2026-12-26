# 洛杉矶雨夜 · 模拟相机操作与同帧对照

[本仓实践与评估](../PRACTICE.md) · [镜头与运镜](../X-BY-USE.md#镜头与运镜) · [光影与特效](../X-BY-USE.md#光影与特效) · [作品说明与许可](../../demos/rain-in-la/README.md)

2026-12-26 · [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72) · 仅源码。本机原片与已有导出视频同帧对照。相机输入在 390 × 780 下用 jsdom 和本机构建数据模拟，未重新渲染或测 GPU 性能。

## 实现方法

用静物约束相机路径，给湿路面单独估计深度。把播放时间和手动观察角度分开，回正时恢复当前帧相机。

从 [`src/scene.js#L578`](../../demos/rain-in-la/src/scene.js#L578) 读起。[复评时的源码](https://github.com/luckyboy19900916/app-game-practice/blob/92f4f10bbe1e45eee1fea196d358370a24d7ff72/demos/rain-in-la/src/scene.js#L578)

## 实际操作

[本地构建说明](../../demos/rain-in-la/README.md#从原片运行)。原片、衍生纹理和导出视频只保存在本机。

按说明用合法原片本地构建。按空格暂停，定位 8.25 秒，从 (180, 300) 拖到 (278, 325)，滚轮向上滚动，再按 R。另对照 3.25、8.25、18.5 秒的原片和本机导出帧。

## 本仓验证结果

暂停期间时间保持 8.25 秒，视角参数变为 15.537，缩放到 1.174 倍。R 恢复为 8.25 和 1 倍。导出画面的车灯光束与轮胎水雾偏弱，地面反光更散。

本机原片的 SHA-256 与作品说明相符。对照已有导出视频，截取同一时刻的画面缩至 320 px 查看。

| 时刻 | 两版共有的内容 | 导出画面的差距 |
| --- | --- | --- |
| 3.25 秒 | 粉色招牌映在引擎盖和地面 | 高光范围更散 |
| 8.25 秒 | 车辆从右向左经过 | 白色灯束和水雾偏弱 |
| 18.5 秒 | 街道侧向视角 | 招牌偏窄，地面反光更模糊 |

## 复跑检查

```sh
cd demos/rain-in-la
node --check src/scene.js
```

通过场景脚本语法检查。未重新构建或执行 npm test。

## 改进方向

固定三处时间点，先调整车灯和水雾，再比较招牌宽度与反光边界。重新导出同帧复查，另测真实 GPU 上拖动的帧耗。

关联 agent-skills　[reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

X 来源与参考　[洛杉矶雨夜原片 · @eddietree](https://x.com/eddietree/status/2127925348516176049) · [洛杉矶雨夜技术说明 · @eddietree](https://x.com/eddietree/status/2127925350768509061) · [洛杉矶雨夜转发 · @threejs](https://x.com/threejs/status/2127926372995907764)

外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。
