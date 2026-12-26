// node scripts/build-catalog.mjs [本机视频根目录]
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { tracks, topics, works, posts, skills } from '../catalog.mjs';
import { reviews, reviewDate, reviewCommit, reviewPath, skillUrl } from '../practice.mjs';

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
const samples = reviewed.filter(s => reviews[s].sample);
const archived = slugs.filter(s => works[s][1] === '已下架');
const practiceLink = slug => '[' + works[slug][0] + '](' + relative('docs', reviewPath(slug)) + ')';
const skillLinks = r => r.skills.map(name => `[${name}](${skillUrl(name)})`).join(' · ');
for (const slug of reviewed) {
  const { areas, source, checks, skills: methods } = reviews[slug];
  assert(works[slug], '复评作品未登记 ' + slug);
  assert(areas.length && areas.every(k => works[slug][2].includes(k)), slug + ' 实测超出作品分类');
  assert(existsSync('demos/' + slug + '/' + source) && checks.length && methods.length, slug);
  for (const cmd of checks) assert(existsSync('demos/' + slug + '/' + cmd.split(' ').at(-1)), cmd);
}
const practice = [
  '# 本仓实践与评估', '',
  '[Demo 总表](DEMO-LIST.md) · [按开发方向查找](X-BY-USE.md) · [X 站外验证与待补](GAPS.md) · [作品验收条件](PLAN.md#目标)', '',
  `${reviewDate} 复评 [${reviewCommit.slice(0, 7)}](https://github.com/luckyboy19900916/interesting-demos/tree/${reviewCommit})。本轮覆盖 ${reviewed.length} 件作品，含 ${samples.length} 个样板和 ${archived.filter(s => reviews[s]).length} 件下架作品。两组重合 ${samples.filter(s => archived.includes(s)).length} 件，各计一次。`, '',
  '从要解决的问题进入样板。每个样板给出操作、源码、观察结果和下一次怎么测。下架作品保留研究入口，上架状态不变。', '',
  '本仓只记录实际测到的动作。模拟触控、逻辑测试、画面对照和真机试玩分开看。站外达标只依据同一 X 案例的操作记录。关联的 agent-skills 提供复用方法，链接不代表调用或验收通过。', '',
  '## 实践样板', '',
  '| 方向 | 样板 | 可以学什么 | 实测结果 | 关联技能 |', '| --- | --- | --- | --- | --- |',
];
for (const slug of samples) {
  const r = reviews[slug];
  practice.push(`| ${tracks[topics[r.areas[0]][0]]} · ${topics[r.areas[0]][1]} | ${practiceLink(slug)} · ${works[slug][1]} | ${r.use} | ${r.result} | ${skillLinks(r)} |`);
}
practice.push('', '## 下架作品复评', '',
  '按技术用途选择实现。完整作品仍需另做视觉、真机和许可验收。', '',
  ...archived.map(s => reviews[s] ? '- [' + works[s][0] + '](#' + s + ') · ' + reviews[s].areas.map(k => topics[k][1]).join('、') : '- ' + demo(s) + ' · 待复评'), '',
  '在仓库根目录运行 `./serve.sh`，按作品说明打开页面。以下检查命令在各作品目录内执行。', '');
for (const slug of archived.filter(s => reviews[s])) {
  const r = reviews[slug];
  const links = [demo(slug), `[${r.source}](../demos/${slug}/${r.source})`];
  if (r.sample) links.push(`[详细样板](${relative('docs',reviewPath(slug))})`);
  practice.push(`<a id="${slug}"></a>`, '', '### ' + works[slug][0], '',
    r.use, '',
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
  '本仓评估只列本轮有记录的动作。空栏表示本轮未复评。X 原帖是参考来源，站外验证结果单列在 X 参考分类。', '',
  '| Demo | 状态 | 开发分类 | 本仓评估 | 已关联 X 原帖 | 入口 |', '| --- | --- | --- | --- | --- | --- |'
];
const workRows = slugs.map(slug => {
  const [title,state,keys,tags] = works[slug];
  const sources = cases.filter(([,p]) => p[4].includes(slug)).map(([id]) => id);
  const entry = state === '展厅' && existsSync('demos/'+slug+'/index.html') ? 'demos/'+slug+'/index.html' : null;
  const doc = 'demos/'+slug+'/README.md';
  const review = reviews[slug];
  const assessment = review ? `[${review.method}](${relative('docs',reviewPath(slug))}) · ${review.areas.map(k => topics[k][1]).join('、')}` : '—';
  demoList.push(`| ${demo(slug)} | ${state} | ${keys.map(k=>topics[k][1]).join(' · ')} | ${assessment} | ${sources.map(id=>'[@'+posts[id][0]+']('+url(id)+')').join(' · ') || '—'} | ${entry?'[试玩](../'+entry+') · ':''}[说明](../${doc}) |`);
  const row = {slug,title,state,keys,tags,sources,doc,entry};
  if (review) row.review = {...review, path:reviewPath(slug)};
  return row;
});
writeFileSync('docs/DEMO-LIST.md', demoList.join('\n')+'\n');

for (const slug of samples) {
  const page = read(reviewPath(slug));
  assert(reviews[slug].skills.every(m => page.includes(skillUrl(m))), slug + ' 样板缺少技能链接');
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
  const folders = readdirSync(local).filter(f => /^interesting-demos-x-\d{8}$/.test(f));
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
  const localPath = path => relative(local, resolve(path)).split('/').map(encodeURIComponent).join('/');
  for (const row of workRows) {
    row.doc = localPath(row.doc);
    if (row.entry) row.entry = localPath(row.entry);
    if (row.review) {
      const [file, anchor] = row.review.path.split('#');
      row.review.path = localPath(file) + (anchor ? '#' + anchor : '');
    }
  }
  const csv = rows => '\uFEFF'+rows.map(row=>row.map(value=>'"'+(/^[=+@\-\t\r]/.test(String(value??'')) ? "'"+String(value??'') : String(value??'')).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
  const byId = new Map();
  for (const clip of clips) for (const id of clip.sources) {
    if (!byId.has(id)) byId.set(id,[]);
    byId.get(id).push(clip.file);
  }
  writeFileSync(join(local,'X-参考总表.csv'),csv([
    ['名称','一级分类','二级分类','共用标签','X 原帖','站外入口','本机视频','相关 Demo','优先级','站外验证状态','站外操作记录'],
    ...cases.map(([id,[,title,key,tags,linked,live,trial]]) => {
      const [track,name,,priority,,,proof] = topics[key];
      const status = proof === id ? '整项已验证' : trial ? '操作实测' : live ? '入口待验证' : '参考';
      return [title,tracks[track],name,tags.join('、'),url(id),live||'',(byId.get(id)||[]).join('、'),linked.map(x=>works[x][0]).join('、'),priority,status,trial||''];
    })
  ]));
  writeFileSync(join(local,'Demo-目录总表.csv'),csv([
    ['作品','状态','分类','共用标签','相关 X 入口','本机说明','本机试玩','本仓评估','本仓结果','本仓复评范围','复评记录','关联 agent-skills'],
    ...workRows.map(w=>[
      w.title,w.state,w.keys.map(k=>topics[k][1]).join('、'),w.tags.join('、'),w.sources.map(url).join(' '),w.doc,w.entry||'',
      w.review?.method,w.review?.result,w.review?.areas.map(k=>topics[k][1]).join('、'),w.review?.path,w.review?.skills.map(skillUrl).join(' ')
    ])
  ]));
  const data = JSON.stringify({tracks, topics, skills, works, posts, clips, workRows}).replaceAll('<', '\\u003c');
  writeFileSync(join(local,'index.html'), read('scripts/videos.html').replace('/*CATALOG*/', () => data));
}
