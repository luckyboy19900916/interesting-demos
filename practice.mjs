import { cases } from './practice-cases.mjs';

// 本仓复评只覆盖 areas 中列出的操作。上架状态取自 works，X 的达标帖子仍由 topics 管理。
export const reviewDate = '2026-12-26';
export const reviewCommit = '8adea54773de037acb1c20aed301ae00415be7b7';
export const caseCommit = '92f4f10bbe1e45eee1fea196d358370a24d7ff72';
export const repository = 'https://github.com/luckyboy19900916/app-game-practice';
export const skillUrl = name => 'https://github.com/luckyboy19900916/agent-skills/blob/main/skills/' + name + '/SKILL.md';

export const reviews = {
  'folio-observatory': {
    at: 'function setSpringTarget', action: '连续点同一折页三次，再滑动、移除并撤销。对比减少动态效果时的展开状态与键盘焦点。',
    sample: true, areas: ['motion'], method: '模拟触控与逻辑测试',
    use: '连续操作折页时保留弹簧速度，撤销时一起恢复顺序、展开状态和焦点。',
    result: '三连点后展开，滑动只滚动，减少动态效果时直接收尾。移除再撤销后焦点回到原条目。9 项逻辑测试通过。',
    next: '在真机上用读屏复查移除提示与焦点顺序。',
    source: 'd04-logic.mjs', checks: ['node test-logic.mjs'],
    skills: ['screen-motion-qa', 'ui-draft-pipeline']
  },
  'picnic-list': {
    at: 'function tap', action: '从头开始，等冰淇淋一行出现光圈。先点下一行气球，重开后改点冰淇淋，比较两次被勾选的行。',
    sample: true, areas: ['ui', 'data'], method: '模拟触控 · 复现误触',
    use: '用相邻选项做反例，检查引导式清单扩大点击范围后会不会替用户勾错行。',
    result: '390 × 780 下，点气球也会勾上冰淇淋，进度从 2/4 变成 3/4。4 项资源自检均通过。',
    next: '先按行判定触点，再在行内放宽容差。复测相邻行、空白处及实际目标。',
    source: 'main.js', checks: ['node verify.mjs'],
    skills: ['interactive-picture-book', 'screen-motion-qa']
  },
  'mossbridge-watch': {
    at: 'function analyzeDefeat', action: '按样板摆塔，记下失守波次。只把 2 号弓塔替换成雾灯神龛，重开并核对回放。',
    sample: true, areas: ['play', 'hud'], method: '模拟触控与穷举',
    use: '先模拟每种换塔方案再给败局建议，让玩家只改一个决策就能检验原因。',
    result: '第 3 波失守。只把 2 号弓塔改为雾灯神龛，城门余 2/5，回放一致。170 个可换一塔翻盘的败局均给出有效建议。',
    next: '观察首次玩家能否读懂增伤提示并自己选出换法。',
    source: 'sim.mjs', checks: ['node solver.mjs'],
    skills: ['game-mechanics-balance-opt', 'game-release-playtest']
  },
  'leafstorm-tram': {
    at: 'function setLayer', action: '在研究版固定时间和随机种子，停到第 4 秒。分别开关电车与树冠，对照原片的窗光和湿路反光。',
    sample: true, areas: ['fx', 'world'], method: '分层实验与同帧对照',
    use: '固定时间和随机种子，逐层开关电车与树冠，分别判断遮挡补底和画面还原。',
    result: '第 4 秒构图接近原片，店窗透光偏弱，湿路金色反光较碎。视觉验收仍有差距。',
    next: '先调整窗内光源和路面反光，再用相同机位对照。另测手机持续播放的帧耗。',
    source: 'app.js', checks: ['shasum -a 256 -c SHA256SUMS.txt'],
    skills: ['atmospheric-micro-experience', 'screen-motion-qa']
  },
  'duying-puddle': {
    at: 'function containsPacked', action: '运行几何测试，在水边内外取样并切换横竖屏。比较往返切换后的聚焦位置。',
    areas: ['fx', 'feel'], method: '几何与状态测试',
    use: '让水面形状和点按判定共用轮廓，避免换到竖屏时水边出现点不到的区域。',
    result: '60,687 次断言通过，覆盖竖屏比例补偿、边界内外采样及往返切换时的状态延续。',
    next: '在真机沿可见水边内外各点一圈，检查着色器边缘和命中区是否贴合。',
    source: 'puddle-geometry.js', checks: ['node verify-d01.mjs'],
    skills: ['atmospheric-micro-experience', 'game-feel-juice-opt']
  },
  'saltmarsh-papercraft': {
    at: 'function updateFold', action: '复跑纸鹭远近姿态和折叠阈值测试。越过触发点后回退，再次接近，并检查纸外点击。',
    areas: ['world', 'camera'], method: '折叠与镜头逻辑测试',
    use: '用距离控制纸鹭多处折痕，展开和重新触发设不同阈值，避免来回走动时连续响铃。',
    result: '28 项通过。远近姿态分别为 3° 与 88°，退到 40° 以下再越过 80° 才会再次触发。纸外点击不移动。',
    next: '在真实 GPU 上从岸边和近景检查纸片穿插及遮挡，再听折痕声与动作是否同步。',
    source: 'd07-logic.mjs', checks: ['node test-logic.mjs'],
    skills: ['atmospheric-micro-experience', 'game-audio-soundscape']
  },
  'fog-harbour': {
    at: 'function act(', action: '复跑内湾三段航线，对比等潮后走近路和涨潮时闯门的落点。',
    areas: ['play', 'feel'], method: '航线与触控逻辑测试',
    use: '让潮位、检查点和可选航线共同决定下一步，按钮和海图只接受当前可达的目的地。',
    result: '18 项通过。内湾三段可达，等潮一次可走近路。涨潮闯门会退回已保存的锚点。',
    next: '让首次玩家仅看海图预测折返位置，检查提示能否解释失败原因。',
    source: 'harbour-core.mjs', checks: ['node test-d02.mjs'],
    skills: ['game-mechanics-balance-opt', 'game-release-playtest']
  },
  'canyon-inspection': {
    at: 'function projectGate', action: '先让飞行器不转向，再在重试时右转 45 步后滑行，对照第二道门的命中结果。',
    areas: ['feel', 'camera'], method: '飞行与投影测试',
    use: '共用透视投影计算环口和命中范围，用同一段输入排查转向时看似穿环却判失败的问题。',
    result: '13 项通过。无输入时错过第 2 道门并冻结 120 个模拟步。即时转向模式重试，右转 45 步后滑行可通过。',
    next: '在同一手机比较两种跟拍模式的误判和纠偏时间，另测触屏延迟。',
    source: 'flight-sim.mjs', checks: ['node test-d03.mjs'],
    skills: ['game-feel-juice-opt', 'game-release-playtest']
  },
  'four-window-seats': {
    at: 'function inspect', action: '枚举所有完整座位排列，以唯一解为起点清空再撤销，核对角色和空座。',
    areas: ['play', 'feel'], method: '排列穷举与撤销测试',
    use: '在制作关卡时先证明唯一解，再检查交换、移回候座和撤销是否保留全部角色。',
    result: '15 项通过。24 种完整排列中只有从左到右空座、苔、沙丘、回声满足全部线索。清空后撤销可恢复解。',
    next: '用真机分别拖动与点选，复查边界松手、误拖和撤销的可理解性。',
    source: 'puzzle-core.mjs', checks: ['node test-d09.mjs', 'node solver.mjs'],
    skills: ['game-mechanics-balance-opt', 'game-release-playtest']
  },
  'woodland-glimpse': {
    at: 'function deformOwlVertex', action: '比较中性和极限姿态下的顶点位移，核对脚爪锚点和各三角形朝向。',
    areas: ['companion', 'character'], method: '角色网格逻辑测试',
    use: '让眼睛与喙的位移大于头部边缘，把脚爪固定在树枝上，适合轻量注视反馈。',
    result: '18 项通过。625 个顶点在中性姿态无位移，极限姿态下脚爪保持锚定，测试网格未翻面。',
    next: '对照 WebGL 与 Canvas 回退画面。注视反馈未接入语音、对话或记忆。',
    source: 'd05-logic.mjs', checks: ['node test-logic.mjs'],
    skills: ['interactive-picture-book', 'screen-motion-qa']
  },
  'coastal-cairn-splat': {
    at: 'function createDepthSorter', action: '复跑资产解析和深度排序，再用模拟查看器测试转动镜头与上下文恢复。',
    areas: ['engine', 'world'], method: '资产测试与模拟 WebGL',
    use: '用合成点云隔离数据解码与深度排序问题，转动镜头时只更新索引。',
    result: '16,300 个高斯体的资产与排序等 9 项测试通过。另有 3 项模拟查看器测试通过，包含上下文恢复。',
    next: '在真机编译着色器，测转动时的排序耗时和显存占用。模拟接口无法验证画质。',
    source: 'splat-core.mjs', checks: ['node tests/splat-core.test.mjs', 'node --experimental-vm-modules tests/viewer.test.mjs'],
    skills: ['web-game-perf-mobile-opt']
  },
  ...cases
};

export const reviewPath = slug => reviews[slug].sample || cases[slug]
  ? 'docs/practices/' + slug + '.md'
  : 'docs/PRACTICE.md#' + slug;
