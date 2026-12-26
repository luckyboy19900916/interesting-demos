// node scripts/build-catalog.mjs [本机视频根目录]
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { tracks, topics, works, posts, skills } from '../catalog.mjs';
import prototypes from '../experiments/cases.js';
import { buildLocal } from '../experiments/build-local.mjs';
import { cases as caseReviews } from '../practice-cases.mjs';
import { reviews, reviewDate, reviewCommit, caseCommit, repository, reviewPath, skillUrl } from '../practice.mjs';

const local = process.argv[2] && resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFileSync(path, 'utf8');
const ids = text => [...text.matchAll(/\/status\/(\d+)/g)].map(m => m[1]);
const slugs = Object.keys(works);
const directories = readdirSync('demos', {withFileTypes: true}).filter(d => d.isDirectory()).map(d => d.name);
assert.deepEqual(new Set(slugs), new Set(directories));
const cases = Object.entries(posts);
const gallery = read('gallery.js');
const listed = [...gallery.matchAll(/"slug": "([^"]+)"/g)].map(m => m[1]);
assert.deepEqual(listed.sort(), slugs.filter(s => works[s][1] === '展厅').sort());
const known = new Set(ids(read('docs/X-AI-CASES.md')));
for (const slug of slugs) {
  for (const id of ids(read('demos/' + slug + '/README.md'))) known.add(id);
}
assert.deepEqual(new Set(Object.keys(posts)), known, '原帖记录与分类不一致');
for (const [id, [, , key, tags, linked, live, trial]] of cases) {
  assert(topics[key] && tags.every(t => skills.includes(t)) && linked.every(s => works[s]), id);
  if (live) assert.equal(new URL(live).protocol, 'https:', id);
  if (trial) assert(live && /^\d{4}-\d{2}-\d{2} .+/.test(trial), id);
}
for (const [slug, [, , keys, tags]] of Object.entries(works)) {
  assert(keys.length && keys.every(k => topics[k]) && tags.every(t => skills.includes(t)), slug);
}

const clips = [];
for (const row of read('docs/REFERENCE-VIDEOS.md').split('\n')) {
  const file = row.match(/`([^`]+\.mp4)`/)?.[1];
  if (!file) continue;
  const sources = ids(row);
  assert(sources.length && sources.every(id => posts[id] && posts[id][2] === posts[sources[0]][2]), file);
  clips.push({file, sources, sha: row.match(/`([a-f0-9]{64})`/)[1]});
}
assert.equal(new Set(clips.map(c => c.file)).size, clips.length);
assert.equal(new Set(clips.map(c => c.sha)).size, clips.length, '同一视频的来源应合并到一行');
const url = id => 'https://x.com/' + posts[id][0] + '/status/' + id;
const demo = slug => '[' + works[slug][0] + '](../demos/' + slug + '/README.md)';

// The review belongs to a specific operation in this repository. X proof IDs never enter this list.
const reviewed = Object.keys(reviews);
assert.deepEqual(new Set(reviewed), new Set(slugs), '本仓评估与 Demo 目录不一致');
const caseStudies = Object.keys(caseReviews);
const version = hash => `[${hash.slice(0, 7)}](${repository}/tree/${hash})`;
const samples = reviewed.filter(s => reviews[s].sample);
const archived = slugs.filter(s => works[s][1] === '已下架');
const practiceLink = slug => '[' + works[slug][0] + '](' + relative('docs', reviewPath(slug)) + ')';
const skillLinks = r => r.skills.map(name => `[${name}](${skillUrl(name)})`).join(' · ');
for (const slug of reviewed) {
  const r = reviews[slug];
  const { areas, source, checks, skills: methods } = r;
  assert(r.use && r.action && r.result && r.next && r.method && r.at, slug + ' 缺少评估内容');
  assert(works[slug], '复评作品未登记 ' + slug);
  assert(areas.length && areas.every(k => works[slug][2].includes(k)), slug + ' 实测超出作品分类');
  assert(existsSync('demos/' + slug + '/' + source) && checks.length && methods.length, slug);
  assert(read('demos/' + slug + '/' + source).includes(r.at), slug + ' 源码定位已失效');
  for (const cmd of checks) assert(existsSync('demos/' + slug + '/' + cmd.split(' ').at(-1)), cmd);
}
const trials = Object.entries(prototypes);
const byPost = new Map();
for (const [slug, r] of trials) {
  assert(!works[slug] && !byPost.has(r.id), '试验与作品或原帖重复 ' + slug);
  assert.equal(r.post, url(r.id), slug + ' 原帖与分类表不一致');
  assert.equal(r.site, posts[r.id][5], slug + ' 站外入口有变化');
  assert(clips.some(c => c.sources.includes(r.id)), slug + ' 缺少原片');
  assert(r.marks.some(([time]) => time === r.moment), slug + ' 对照时间失效');
  assert(read('experiments/' + r.source).includes(r.at) && existsSync('experiments/' + r.preview), slug);
  assert(read('experiments/README.md').includes('id="' + slug + '"'), slug + ' 评估记录锚点失效');
  byPost.set(r.id, `[本仓试验 · ${r.heading}](../experiments/README.md#${slug})`);
}
const practice = [
  '# 本仓实践与评估', '',
  '[Demo 总表](DEMO-LIST.md) · [按开发方向查找](X-BY-USE.md) · [X 站外验证与待补](GAPS.md) · [作品验收条件](PLAN.md#目标)', '',
  `${reviewDate} · ${reviewed.length} 件作品，含 ${listed.length} 件展厅作品、${archived.length} 件已下架和 ${slugs.length - listed.length - archived.length} 件仅源码。每件只计一次。`, '',
  `[实践样板](#实践样板)与[下架作品复评](#下架作品复评)基于 ${version(reviewCommit)}，其中 ${samples.filter(s => archived.includes(s)).length} 件同时属于两组。[逐项实践](#逐项实践)补充其余 ${caseStudies.length} 件，基于 ${version(caseCommit)}。`, '',
  '先看想复用的做法，再按记录复跑。结果包含误触、重试、停点和画面差距。作品能走到结尾，仍需另查画面、手感和真机表现。', '',
  '本仓只记录实际测到的动作。模拟触控、逻辑测试、画面对照和真机试玩分开看。站外达标只依据同一 X 案例的操作记录。关联的 agent-skills 提供复用方法，链接不代表调用或验收通过。', '',
  '## 从 X 参考到本仓试验', '',
  '以下原型单独实测，不计入上方作品数量和站外达标数。用本地展厅打开对应方向，或从[试验页](../experiments/index.html)选择时间点接手。', '',
  '| 方向 | 原型与评估 | 原片对照 | 实现与技能 | 已验证 | 改进方向 |', '| --- | --- | --- | --- | --- | --- |',
  ...trials.map(([slug, r]) => {
    const [track, name] = topics[posts[r.id][2]];
    return `| ${tracks[track]} · ${name} | [${r.heading}](../experiments/README.md#${slug}) | [X](${r.post}) · [${r.moment} 秒接手](../experiments/${r.compare}) | [${r.method}](../experiments/${r.source}) · ${skillLinks(r)} | ${r.assessment ? r.assessment + '。' : ''}${r.checkResult} | ${r.next} |`;
  }), '',
  '## 实践样板', '',
  '| 方向 | 样板 | 可以学什么 | 实测结果 | 关联技能 |', '| --- | --- | --- | --- | --- |',
];
for (const slug of samples) {
  const r = reviews[slug];
  practice.push(`| ${tracks[topics[r.areas[0]][0]]} · ${topics[r.areas[0]][1]} | ${practiceLink(slug)} · ${works[slug][1]} | ${r.use} | ${r.result} | ${skillLinks(r)} |`);
}
practice.push('', '## 逐项实践', '',
  '点击作品名，查看操作顺序、源码位置、观察结果和改进方向。模拟输入通过作品的实际事件处理逻辑，按步推进并读取状态或字幕。绘图和声音未在模拟中验收。资源与逻辑自检分开列出。', '',
  '| 作品 | 复评方向 | 实现方法 | 本次观察 |', '| --- | --- | --- | --- |');
for (const slug of caseStudies) {
  const r = reviews[slug];
  const [title, state] = works[slug];
  const folder = '../../demos/' + slug + '/';
  const line = read('demos/' + slug + '/' + r.source).split('\n').findIndex(l => l.includes(r.at)) + 1;
  const directions = r.areas.map(k => topics[k][1]);
  const links = directions.map(name => `[${name}](../X-BY-USE.md#${name.toLowerCase().replaceAll(' ', '-')})`);
  const refs = cases.filter(([, post]) => post[4].includes(slug)).map(([id, [account, label]]) => `[${label} · @${account}](${url(id)})`);
  const page = [
    '# ' + title + ' · ' + r.method, '',
    `[本仓实践与评估](../PRACTICE.md) · ${links.join(' · ')} · [作品说明与许可](${folder}README.md)`, '',
    `${reviewDate} · ${version(caseCommit)} · ${state}。${r.scope}`, '',
    '## 实现方法', '', r.use, '',
    `从 [\`${r.source}#L${line}\`](${folder}${r.source}#L${line}) 读起。[复评时的源码](${repository}/blob/${caseCommit}/demos/${slug}/${r.source}#L${line})`, '',
    '## 实际操作', '',
    state === '展厅' ? `在仓库根目录运行 \`./serve.sh\`，从本地展厅打开[作品页面](${folder}index.html)。` : `[本地构建说明](${folder}README.md#从原片运行)。原片、衍生纹理和导出视频只保存在本机。`, '',
    r.action, '', '## 本仓验证结果', '', r.result, ''
  ];
  if (r.taps) page.push(
    '两个视口均到达结束状态，末句为「' + r.end + '」。下表列出点按开始后，跟随提示发送的输入。坐标以视口左上角为原点，单位为 CSS px，已取整。移动目标应以当下位置为准。', '',
    '| 视口 | 输入顺序 |', '| --- | --- |',
    '| 390 × 780 | ' + r.taps[0] + ' |', '| 844 × 390 | ' + r.taps[1] + ' |', '');
  if (slug === 'rain-in-la') page.push(
    '本机原片的 SHA-256 与作品说明相符。对照已有导出视频，截取同一时刻的画面缩至 320 px 查看。', '',
    '| 时刻 | 两版共有的内容 | 导出画面的差距 |', '| --- | --- | --- |',
    '| 3.25 秒 | 粉色招牌映在引擎盖和地面 | 高光范围更散 |',
    '| 8.25 秒 | 车辆从右向左经过 | 白色灯束和水雾偏弱 |',
    '| 18.5 秒 | 街道侧向视角 | 招牌偏窄，地面反光更模糊 |', '');
  assert(r.scope && r.checkResult, slug);
  page.push('## 复跑检查', '', '\`\`\`sh', 'cd demos/' + slug, ...r.checks, '\`\`\`', '', r.checkResult, '',
    '## 改进方向', '', r.next, '', '关联 agent-skills　' + skillLinks(r), '');
  if (refs.length) page.push('X 来源与参考　' + refs.join(' · '), '', '外部链接只说明来源。[站外操作与待补](../GAPS.md)单独记录。', '');
  writeFileSync(reviewPath(slug), page.join('\n'));
  practice.push(`| ${practiceLink(slug)} | ${directions.join('、')} | ${r.use} | ${r.method} · ${r.result} |`);
}
practice.push('', '## 下架作品复评', '',
  '按技术用途选择实现。完整作品仍需另做视觉、真机和许可验收。', '',
  ...archived.map(s => '- [' + works[s][0] + '](#' + s + ') · ' + reviews[s].areas.map(k => topics[k][1]).join('、')), '',
  '在仓库根目录运行 \`./serve.sh\`，按作品说明打开页面。以下检查命令在各作品目录内执行。', '');
for (const slug of archived) {
  const r = reviews[slug];
  const links = [demo(slug), `[${r.source}](../demos/${slug}/${r.source})`];
  if (r.sample) links.push(`[详细样板](${relative('docs',reviewPath(slug))})`);
  practice.push(`<a id="${slug}"></a>`, '', '### ' + works[slug][0], '',
    r.use, '',
    '- **操作**　' + r.action,
    '- **' + r.method + '**　' + r.result,
    '- **再验证**　' + r.next,
    '- **复跑**　' + r.checks.map(cmd => '`' + cmd + '`').join('，再运行 '),
    '- **入口**　' + links.join(' · '),
    '- **关联技能**　' + skillLinks(r), '');
}
writeFileSync('docs/PRACTICE.md', practice.join('\n'));

const sections = Object.entries(topics);
const pending = sections.filter(([, t]) => !t[6]);
const remaining = ['P0', 'P1', 'P2'].map(p => p + ' ' + pending.filter(([, t]) => t[3] === p).length + ' 项').join('、');
const latest = '[本轮实测与补录](X-AI-CASES.md#2026-12-26-在线实测与补录)';
const index = [
  '# 按开发任务查 Demo、X 案例和视频', '',
  '[App 开发](#app-开发) · [游戏开发](#游戏开发) · [本仓实践与评估](PRACTICE.md) · [X 站外待补](GAPS.md) · [原帖说明与许可](X-AI-CASES.md) · [视频校验表](REFERENCE-VIDEOS.md)', '',
  `${slugs.length} 个 Demo 目录，${listed.length} 件上架。共 ${cases.length} 条 X 帖、${clips.length} 段本机视频。每帖按主要用途列一次，文件名可在本机播放页搜索。多帖可能共用视频，横线表示没有直接记录。`, '',
  `${latest} · ${cases.filter(([, p]) => p[5]).length} 条附站外入口，其中 ${cases.filter(([, p]) => p[6]).length} 条有操作记录。X 站外实测仅覆盖注明的动作。各方向单列本仓复评，二者独立统计。`, '',
  '同一 Demo 可用于多个方向。相关作品包括灵感、制作方法和视觉参考，具体关系见[来源说明](../DEMO-SOURCES.md)。', '',
  '共用标签用于检索可研究的能力，不证明原作者采用了某种工具。' + skills.join(' · '), '',
];
const gaps = ['# X 站外验证与待补清单', '', '[本仓实践与评估](PRACTICE.md) · [返回分类索引](X-BY-USE.md) · ' + latest + ' · [P0 专项检索](X-AI-CASES.md#2026-12-21-p0-专项检索) · [P1 专项检索](X-AI-CASES.md#2026-12-21-p1-专项检索) · [P2 专项检索](X-AI-CASES.md#2026-12-21-p2-专项检索) · [交互复查](X-AI-CASES.md#2026-12-21-交互复查) · [十项在线实测](X-AI-CASES.md#2026-12-21-十项在线实测) · [现有制作计划](PLAN.md)', '',
  `共 ${sections.length} 个方向，${sections.length - pending.length} 项已有站外达标案例。**仍待补 ${pending.length} 项**，其中 ${remaining}。仅当同一站外案例实测覆盖整项目标时才移出本表。本仓作品的实测与缺陷另见[实践索引](PRACTICE.md)，不抵扣站外缺口。`, '',
  '优先找可完整体验的案例。App 先收原生界面、导航和可中断转场，游戏先收能反复重开的一局与可调手感。流程工具只作开发参考，不计作完整产品样例。', '',
  'P0 先补核心操作，P1 补完整体验，P2 补系统接入和交付。数字只统计已上架 Demo、主分类下的 X 帖与去重视频，不能据此判断某项能力已完整实现。以下是收集和制作建议，不改变现有立项与授权限制。', ''];
for (const [track, label] of Object.entries(tracks)) {
  const group = sections.filter(([, t]) => t[0] === track);
  index.push('## ' + label, '', group.map(([, [, name]]) => '[' + name + '](#' + name.toLowerCase().replaceAll(' ', '-') + ')').join(' · '), '');
  gaps.push('## ' + label, '', '| 优先级 | 方向 | 上架 / X / 视频 | 站外证据 | 站外仍需验证 |','| --- | --- | --- | --- | --- |');
  const verified = [];
  for (const [key, [, name, focus, priority, gap, evidence, proof]] of group) {
    const demos = slugs.filter(s => works[s][2].includes(key));
    const refs = cases.filter(([, p]) => p[2] === key);
    const videos = clips.filter(c => c.sources.some(id => posts[id][2] === key));
    const count = demos.filter(s => works[s][1] === '展厅').length;
    const direction = `[${name}](X-BY-USE.md#${name.toLowerCase().replaceAll(' ', '-')})`;
    const localReviews = reviewed.filter(s => reviews[s].areas.includes(key));
    if (proof) {
      assert(posts[proof]?.[2] === key && posts[proof][6], '缺同方向实测记录 ' + key);
      const links = `[${posts[proof][1]}](${posts[proof][5]}) · [原帖](${url(proof)})`;
      verified.push(`- ${priority} ${direction} · ${links}。${evidence}。`);
      index.push('### ' + name, '', `${focus} · X 站外 · ${priority} 已验证 · ${gap}。`, '', links + '。' + evidence + '。', '');
    } else {
      gaps.push(`| ${priority} | ${direction} | ${count} / ${refs.length} / ${videos.length} | ${evidence} | ${gap} |`);
      index.push('### ' + name, '', focus + ' · X 站外 · ' + priority + ' 待补 · ' + gap + '。', '');
    }
    if (localReviews.length) {
      index.push('**本仓实践**　' + localReviews.map(s => practiceLink(s) + '（' + reviews[s].method + '）').join(' · '), '');
    }
    for (const [, r] of trials) {
      if (posts[r.id][2] === key) index.push(`${byPost.get(r.id)}　${r.use} [${r.moment} 秒对照](../experiments/${r.compare}) · [源码](../experiments/${r.source})`, '');
    }
    for (const state of ['展厅', '已下架', '仅源码']) {
      const matches = demos.filter(s => works[s][1] === state);
      if (matches.length) index.push('**' + state + '**　' + matches.map(demo).join(' · '), '');
    }
    if (!count) index.push('暂无上架 Demo。', '');
    if (!refs.length) index.push('暂无以此为主要用途的 X 参考。', '');
    else index.push('| X 参考 | 相关作品 | 共用标签 | 本机视频 |', '| --- | --- | --- | --- |');
    for (const [id, [account, title, , tags, linked, live, trial]] of refs) {
      const files = videos.filter(c => c.sources.includes(id)).map(c => '`' + c.file + '`');
      const links = linked.map(demo);
      if (byPost.has(id)) links.push(byPost.get(id));
      if (live) links.push(trial ? `[站外操作实测](${live}) · ${trial}` : `[站外入口待验证](${live})`);
      index.push(`| [${title} · @${account}](${url(id)}) | ${links.join(' · ') || '—'} | ${tags.join(' · ')} | ${files.join('<br>') || '—'} |`);
    }
    if (refs.length) index.push('');
  }
  gaps.push('');
  if (verified.length) gaps.push('### ' + label + '站外已验证案例', '', ...verified, '');
}
writeFileSync('docs/X-BY-USE.md', index.join('\n'));
writeFileSync('docs/GAPS.md', gaps.join('\n'));
// All works, including archived or source-only cases; do not count X references as works.
const demoList = [
  '# Demo 总表', '',
  '[展厅](../README.md#展厅里的作品) · [本仓实践与评估](PRACTICE.md) · [X 参考分类](X-BY-USE.md) · [X 站外待补](GAPS.md)', '',
  `${slugs.length} 个目录 · ${listed.length} 件上架 · ${slugs.length-listed.length} 件仅源码或已下架 · ${cases.length} 条 X 参考 · ${clips.length} 段已登记本机视频。`, '',
  `另有 ${trials.length} 项[链接可行性试验](../experiments/README.md)，独立于 Demo 目录。按原帖和方向查看[实现与验证](PRACTICE.md#从-x-参考到本仓试验)。`, '',
  '点击本仓评估查看操作与结果。每项只覆盖注明的动作。X 原帖是参考来源，站外验证结果单列在 X 参考分类。', '',
  '| Demo | 状态 | 开发分类 | 本仓评估 | 已关联 X 原帖 | 入口 |', '| --- | --- | --- | --- | --- | --- |'
];
const workRows = slugs.map(slug => {
  const [title,state,keys,tags] = works[slug];
  const sources = cases.filter(([,p]) => p[4].includes(slug)).map(([id]) => id);
  const entry = state === '展厅' && existsSync('demos/'+slug+'/index.html') ? 'demos/'+slug+'/index.html' : null;
  const doc = 'demos/'+slug+'/README.md';
  const review = reviews[slug];
  const assessment = `[${review.method}](${relative('docs',reviewPath(slug))}) · ${review.areas.map(k => topics[k][1]).join('、')}`;
  demoList.push(`| ${demo(slug)} | ${state} | ${keys.map(k=>topics[k][1]).join(' · ')} | ${assessment} | ${sources.map(id=>'[@'+posts[id][0]+']('+url(id)+')').join(' · ') || '—'} | ${entry?'[试玩](../'+entry+') · ':''}[说明](../${doc}) |`);
  return {slug,title,state,keys,tags,sources,doc,entry, review:{...review, path:reviewPath(slug)}};
});
writeFileSync('docs/DEMO-LIST.md', demoList.join('\n')+'\n');

for (const slug of [...samples, ...caseStudies]) {
  const page = read(reviewPath(slug));
  assert(reviews[slug].skills.every(m => page.includes(skillUrl(m))), slug + ' 缺少技能链接');
  for (const [, path] of page.matchAll(/(?:\]\(|src=")(?!https?:)([^)"#]+)/g)) {
    assert(existsSync(resolve('docs/practices', path)), slug + ' 链接失效 ' + path);
  }
}

let readme = read('README.md');
for (const [track,label] of Object.entries(tracks)) {
  const k = Object.keys(topics).filter(key => topics[key][0] === track);
  const refCount = cases.filter(([,p]) => k.includes(p[2])).length;
  const workCount = workRows.filter(w => w.state==='展厅' && w.keys.some(key=>k.includes(key))).length;
  const clipCount = clips.filter(c=>c.sources.some(id=>k.includes(posts[id][2]))).length;
  const re = new RegExp('(^\\| \\['+label+'\\]\\(.+?\\) \\|[^\\n]+? \\| )\\d+ 个方向 · \\d+ 件上架作品 · \\d+ 条 X 参考 · \\d+ 段视频( \\|$)','m');
  assert(re.test(readme), label+' README 统计行');
  readme = readme.replace(re, (_,start,end)=>start+k.length+' 个方向 · '+workCount+' 件上架作品 · '+refCount+' 条 X 参考 · '+clipCount+' 段视频'+end);
}
writeFileSync('README.md', readme);

console.log(slugs.length, 'Demo /', cases.length, 'X /', clips.length, 'MP4');
if (local) {
  const folders = readdirSync(local).filter(f => /^(?:interesting-demos|app-game-practice)-x-\d{8}$/.test(f));
  const paths = new Map();
  for (const folder of folders) {
    for (const file of readdirSync(join(local, folder)).filter(f => f.endsWith('.mp4'))) {
      assert(!paths.has(file), file);
      paths.set(file, folder + '/' + file);
    }
  }
  assert.deepEqual(new Set(paths.keys()), new Set(clips.map(c => c.file)));
  for (const clip of clips) {
    clip.path = paths.get(clip.file);
    const sha = createHash('sha256').update(readFileSync(join(local, clip.path))).digest('hex');
    assert.equal(sha, clip.sha, clip.file);
    clip.links = clip.sources.map(id => url(id));
  }
  clips.sort((a,b) => b.path.localeCompare(a.path));
  const experiments = buildLocal(local);
  const localPath = path => relative(local, resolve(path)).split('/').map(encodeURIComponent).join('/');
  for (const row of workRows) {
    row.doc = localPath(row.doc);
    if (row.entry) row.entry = localPath(row.entry);
    row.review.file = localPath('demos/' + row.slug + '/' + row.review.source);
    const [file, anchor] = row.review.path.split('#');
    row.review.path = localPath(file) + (anchor ? '#' + anchor : '');
  }
  const csv = rows => '\uFEFF'+rows.map(row=>row.map(value=>'"'+(/^[=+@\-\t\r]/.test(String(value??'')) ? "'"+String(value??'') : String(value??'')).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
  const byId = new Map();
  for (const clip of clips) for (const id of clip.sources) {
    if (!byId.has(id)) byId.set(id,[]);
    byId.get(id).push(clip.file);
  }
  writeFileSync(join(local,'X-参考总表.csv'),csv([
    ['名称','一级分类','二级分类','共用标签','X 原帖','站外入口','本机视频','相关 Demo','优先级','站外验证状态','站外操作记录','本仓试验','试验入口','实操对照'],
    ...cases.map(([id,[,title,key,tags,linked,live,trial]]) => {
      const [track,name,,priority,,,proof] = topics[key];
      const status = proof === id ? '整项已验证' : trial ? '操作实测' : live ? '入口待验证' : '参考';
      return [title,tracks[track],name,tags.join('、'),url(id),live||'',(byId.get(id)||[]).join('、'),linked.map(x=>works[x][0]).join('、'),priority,status,trial||'',
        experiments[id]?.title,experiments[id]?.entry,experiments[id]?.review];
    })
  ]));
  writeFileSync(join(local,'Demo-目录总表.csv'),csv([
    ['作品','状态','分类','共用标签','相关 X 入口','本机说明','本机试玩','本仓评估','本仓结果','本仓复评范围','复评记录','关联 agent-skills','实现方法','实际操作','改进方向','本机源码'],
    ...workRows.map(w=>[
      w.title,w.state,w.keys.map(k=>topics[k][1]).join('、'),w.tags.join('、'),w.sources.map(url).join(' '),w.doc,w.entry||'',
      w.review.method,w.review.result,w.review.areas.map(k=>topics[k][1]).join('、'),w.review.path,w.review.skills.map(skillUrl).join(' '),
      w.review.use,w.review.action,w.review.next,w.review.file
    ])
  ]));
  const data = JSON.stringify({tracks, topics, skills, works, posts, clips, workRows, experiments}).replaceAll('<', '\\u003c');
  writeFileSync(join(local,'index.html'), read('scripts/videos.html').replace('/*CATALOG*/', () => data));
}
