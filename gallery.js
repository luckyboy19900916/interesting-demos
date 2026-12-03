const DEMOS = [
  {
    "slug": "duying-puddle",
    "code": "D01",
    "wave": "Wave 1 · 旗舰",
    "waveKey": "wave1",
    "title": "渡影",
    "subtitle": "Rain Harbor & Lantern Market",
    "stack": "WebGL2 · 自研水洼反射着色器 · Web Audio",
    "summary": "雨后石板巷道中的可交互水洼倒影世界：行走踩水激起折射涟漪，点击水面可切换雨港与灯笼夜市两重倒影，纸船与光影蝠鲼在双世界中异步游弋。",
    "controls": "方向键 / WASD 漫步 · 点击水洼激起涟漪或切换镜像世界 · `M` 静音",
    "metrics": "Live Chrome 桌面与 4× CPU 移动限频实测通过；`verify-d01.mjs` 全部通过；0 控制台报错、0 404。",
    "testCmd": "node demos/duying-puddle/verify-d01.mjs",
    "href": "./demos/duying-puddle/index.html",
    "readme": "./demos/duying-puddle/README.md",
    "thumb": "./demos/duying-puddle/preview.jpg"
  },
  {
    "slug": "saltmarsh-papercraft",
    "code": "D07",
    "wave": "Wave 1 · 旗舰",
    "waveKey": "wave1",
    "title": "Saltmarsh 纸艺立体书",
    "subtitle": "Tactile Three.js Pop-Up Folio",
    "stack": "Three.js r160 (MIT) · 多铰链折纸动画 · Web Audio",
    "summary": "平铺于温暖亚麻桌面上的立体书纸艺湿地：远处纸鹭平伏藏于折痕，行近时随距离从 3° 舒展至 88° 并伴随纸张折痕拟音，支持岸边/近景视角切换与减少动态即时折展模式。",
    "controls": "WASD / 方向键或点击纸面移动 · `V` 切换岸边/近景视角 · 拖拽微调轨道 · 支持 `?dist=...&view=...` 复现参数",
    "metrics": "28/28 逻辑测试通过；Live Chrome 桌面 60.0 fps / 4× CPU 移动 58.7–60.0 fps；竖屏四边留白 ≥ 21px；0 控制台报错。",
    "testCmd": "node demos/saltmarsh-papercraft/test-logic.mjs",
    "href": "./demos/saltmarsh-papercraft/index.html",
    "readme": "./demos/saltmarsh-papercraft/README.md",
    "thumb": "./demos/saltmarsh-papercraft/preview.jpg"
  },
  {
    "slug": "wind-pixel-forest",
    "code": "D14",
    "wave": "Wave 1 · 旗舰",
    "waveKey": "wave1",
    "title": "风中像素林",
    "subtitle": "Directional Gust Pixel Woodland",
    "stack": "Canvas 2D 整数像素渲染 · 有向阵风物理 · Web Audio",
    "summary": "纯手工像素美术与有向阵风物理场结合的林间空地：阵风自西/东掠过时，远景林冠、桦树、橡树、云杉与前景灌木按风场相位差逐层摇曳，落叶随涡旋漂移。",
    "controls": "滑块或键盘调节风向与阵风强度 · 点击林间触发局部阵风脉冲 · `R` 重置风场",
    "metrics": "`verify-d14.mjs` 与 `verify-d14-app.mjs` 全部通过；Live Chrome 桌面/移动流畅渲染；0 控制台报错。",
    "testCmd": "node demos/wind-pixel-forest/verify-d14.mjs && node demos/wind-pixel-forest/verify-d14-app.mjs",
    "href": "./demos/wind-pixel-forest/index.html",
    "readme": "./demos/wind-pixel-forest/README.md",
    "thumb": "./demos/wind-pixel-forest/preview.jpg"
  },
  {
    "slug": "mossbridge-watch",
    "code": "D10",
    "wave": "Wave 1 · 旗舰",
    "waveKey": "wave1",
    "title": "苔桥守望",
    "subtitle": "Deterministic 3-Wave Tactical TD",
    "stack": "确定性仿真核心 (`sim.mjs`) · 穷举求解器 · Feel Engine",
    "summary": "三波次中土风微缩策略塔防：5 座桥头石台、3 种互补防御塔（苔弓速射、雾灯减速增伤、门楼重弩），内置确定性回放、败局单塔替换诊断与一键保留布防重开。",
    "controls": "点击石台或下方布防槽选塔 · 点击开战 · 战后可一键「保留布防，只换一座塔再试」",
    "metrics": "`solver.mjs` 24/24 断言通过；Live Chrome 桌面 60.0 fps & 4× CPU 移动 60.0 fps；0 控制台报错。",
    "testCmd": "node demos/mossbridge-watch/solver.mjs",
    "href": "./demos/mossbridge-watch/index.html",
    "readme": "./demos/mossbridge-watch/README.md",
    "thumb": "./demos/mossbridge-watch/preview.jpg"
  },
  {
    "slug": "fog-harbour",
    "code": "D02",
    "wave": "Wave 2 · 精选",
    "waveKey": "wave2",
    "title": "雾里航路",
    "subtitle": "Tidal Route Maritime Puzzle",
    "stack": "Canvas 2D 海图 · 潮汐通路求解 · Web Audio",
    "summary": "潮汐驱动的雾港航海解谜：在涨潮、平潮、退潮三种海况下规划渔船穿越暗礁与潮门的航线，利用潮位窗口抵达灯塔岛。",
    "controls": "点击航标规划航线 · 切换潮位预测通路 · 按钮 ≥44×44px 适配触屏",
    "metrics": "`test-d02.mjs` 全部通过；Live Chrome 桌面/移动 0 报错、0 裁切。",
    "testCmd": "node demos/fog-harbour/test-d02.mjs",
    "href": "./demos/fog-harbour/index.html",
    "readme": "./demos/fog-harbour/README.md",
    "thumb": "./demos/fog-harbour/preview.jpg"
  },
  {
    "slug": "canyon-inspection",
    "code": "D03",
    "wave": "Wave 2 · 精选",
    "waveKey": "wave2",
    "title": "穿谷巡检",
    "subtitle": "Alpine Canyon 4-Gate Flight",
    "stack": "透视投影飞行仿真 · 单拇指触控盘 · Web Audio",
    "summary": "高山峡谷四门穿行巡检：控制滑翔无人机穿越四道悬浮导引环，体验 1:1 逻辑-视觉投影一致的精准穿环手感与移动端单拇指虚拟摇杆。",
    "controls": "WASD / 方向键或移动端单拇指操控盘控制俯仰与横滚 · `R` 重新巡检",
    "metrics": "`test-d03.mjs` 全部通过；Live Chrome 桌面/移动实测流畅、0 报错。",
    "testCmd": "node demos/canyon-inspection/test-d03.mjs",
    "href": "./demos/canyon-inspection/index.html",
    "readme": "./demos/canyon-inspection/README.md",
    "thumb": "./demos/canyon-inspection/preview.jpg"
  },
  {
    "slug": "four-window-seats",
    "code": "D09",
    "wave": "Wave 2 · 精选",
    "waveKey": "wave2",
    "title": "窗边的四个座位",
    "subtitle": "Ghibli Tearoom Logic Puzzle",
    "stack": "约束逻辑解谜核心 · 拖拽与键盘双控 · Web Audio",
    "summary": "暖光茶室窗边的逻辑入座谜题：根据线索将三位小客（苔、沙丘、回声）安排到合适窗座，支持拖拽与键盘无障碍操作、防误拖保护与即时线索校验。",
    "controls": "拖拽角色入座，或使用键盘选中角色后按座位键落座 · 支持撤销与重置",
    "metrics": "`test-d09.mjs` 与 `solver.mjs` 全部通过；Live Chrome 桌面/移动 0 报错。",
    "testCmd": "node demos/four-window-seats/test-d09.mjs && node demos/four-window-seats/solver.mjs",
    "href": "./demos/four-window-seats/index.html",
    "readme": "./demos/four-window-seats/README.md",
    "thumb": "./demos/four-window-seats/preview.jpg"
  },
  {
    "slug": "tide-headland",
    "code": "D08 / D13",
    "wave": "Wave 2 · 精选",
    "waveKey": "wave2",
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
  },
  {
    "slug": "woodland-glimpse",
    "code": "D05",
    "wave": "Wave 2 · 精选",
    "waveKey": "wave2",
    "title": "林间一瞥",
    "subtitle": "2D Mesh Gaze-Warp Twilight Owl",
    "stack": "WebGL2 2D 网格凝视变形 + Canvas 2D 回退 · Web Audio",
    "summary": "暮色林间伫立的猫头鹰肖像：随指针或触控凝视位置产生柔和的 2D 网格视差变形与呼吸微动，萤火灯笼在林间缓游，提供 WebGL2 主路径与 Canvas 2D 等价回退。",
    "controls": "移动指针或触控引导猫头鹰凝视 · 支持减少动态与 WebGL/Canvas2D 路径切换",
    "metrics": "`test-logic.mjs` 全部通过；WebGL2 与 Canvas 2D 双路径实测 0 报错。",
    "testCmd": "node demos/woodland-glimpse/test-logic.mjs",
    "href": "./demos/woodland-glimpse/index.html",
    "readme": "./demos/woodland-glimpse/README.md",
    "thumb": "./demos/woodland-glimpse/preview.jpg"
  },
  {
    "slug": "folio-observatory",
    "code": "D04 / D06 / D15",
    "wave": "Wave 2 · 精选",
    "waveKey": "wave2",
    "title": "折页观察站",
    "subtitle": "Archival Paper Accordion & Spring Micro-UI",
    "stack": "弹簧阻尼微交互 · 档案纸折页 · WCAG AAA 对比度",
    "summary": "融合实体纸张质感与弹簧物理的档案折页系统：支持纸张/素面皮肤切换、平滑折页展开、撤销自动滚入视口，以及严格覆盖系统 Reduce Motion 与 14.33:1 纹理纸面高对比度墨色。",
    "controls": "点击折页展开/收起 · 切换纸面皮肤 · 支持键盘导航与撤销",
    "metrics": "`test-logic.mjs` 全部通过；Live Chrome 桌面/移动与 Reduce Motion 实测 0 报错。",
    "testCmd": "node demos/folio-observatory/test-logic.mjs",
    "href": "./demos/folio-observatory/index.html",
    "readme": "./demos/folio-observatory/README.md",
    "thumb": "./demos/folio-observatory/preview.jpg"
  },
  {
    "slug": "coastal-cairn-splat",
    "code": "D12",
    "wave": "Wave 2 · 精选",
    "waveKey": "wave2",
    "title": "原初点云匣 · 3D Gaussian Splatting",
    "subtitle": "Original MIT Synthetic .splat + WebGL2",
    "stack": "WebGL2 3DGS 光栅化 · 16,300 合成高斯体 · Python 生成脚本",
    "summary": "零依赖纯 WebGL2 3D Gaussian Splatting 检视器与 100% 原创 MIT 合成 `.splat` 二进制资产（海湾石冢 16,300 个面片对齐建筑感高斯体），支持平滑与 Bayer 像素风渲染切换。",
    "controls": "拖拽旋转轨道 · 滚轮缩放 · 切换柔和光栅 / Bayer 像素点云模式",
    "metrics": "`splat-core.test.mjs` 与 `viewer.test.mjs` 全部通过；Live Chrome 桌面/移动 0 报错。",
    "testCmd": "node demos/coastal-cairn-splat/tests/splat-core.test.mjs && node --experimental-vm-modules demos/coastal-cairn-splat/tests/viewer.test.mjs",
    "href": "./demos/coastal-cairn-splat/index.html",
    "readme": "./demos/coastal-cairn-splat/README.md",
    "thumb": "./demos/coastal-cairn-splat/preview.jpg"
  }
];

const grid = document.getElementById('gallery-grid');
const filterBtns = Array.from(document.querySelectorAll('[data-filter]'));
const lightbox = document.getElementById('lightbox');
const guideDrawer = document.getElementById('guide-drawer');

let activeFilter = 'all';

function renderGrid() {
  const items = activeFilter === 'all' ? DEMOS : DEMOS.filter(d => d.waveKey === activeFilter);
  grid.innerHTML = items.map(d => `
    <article class="folio-card" data-slug="${d.slug}">
      <button type="button" class="plate-btn" data-preview="${d.slug}" aria-label="预览 ${d.title}">
        <img class="plate-img" src="${d.thumb}" alt="${d.title} 实机预览" loading="lazy">
      </button>
      <div class="card-body">
        <div class="card-kicker-row">
          <span class="card-code">${d.code}</span>
          <span class="card-wave">${d.wave}</span>
          <span class="badge-pass">PASS</span>
        </div>
        <h2 class="card-title">${d.title}</h2>
        <p class="card-subtitle">${d.subtitle}</p>
        <p class="card-desc">${d.summary}</p>
        <p class="card-stack">${d.stack}</p>
        <div class="card-actions">
          <a class="btn-primary" href="${d.href}" target="_blank" rel="noopener">启动体验 ↗</a>
          <button type="button" class="btn-secondary" data-preview="${d.slug}">详情预览</button>
        </div>
      </div>
    </article>
  `).join('');
}

function openLightbox(slug) {
  const d = DEMOS.find(x => x.slug === slug);
  if (!d) return;
  document.getElementById('lb-kicker').textContent = `${d.code} · ${d.wave} · ${d.stack}`;
  document.getElementById('lb-title').textContent = `${d.title} — ${d.subtitle}`;
  const img = document.getElementById('lb-img');
  img.src = d.thumb;
  img.alt = `${d.title} 实机预览`;
  document.getElementById('lb-summary').textContent = d.summary;
  document.getElementById('lb-controls').textContent = d.controls;
  document.getElementById('lb-metrics').textContent = d.metrics;
  document.getElementById('lb-cmd').textContent = d.testCmd;
  document.getElementById('lb-readme').href = d.readme;
  document.getElementById('lb-launch').href = d.href;
  lightbox.hidden = false;
}

function closeModals() {
  lightbox.hidden = true;
  guideDrawer.hidden = true;
}

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter;
    filterBtns.forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    renderGrid();
  });
});

grid.addEventListener('click', e => {
  const trigger = e.target.closest('[data-preview]');
  if (trigger) openLightbox(trigger.dataset.preview);
});

document.getElementById('open-guide-btn').addEventListener('click', () => {
  guideDrawer.hidden = false;
});

document.addEventListener('click', e => {
  if (e.target.closest('[data-close-modal]')) closeModals();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModals();
});

renderGrid();
