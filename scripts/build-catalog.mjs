// node scripts/build-catalog.mjs [本机视频根目录]
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { tracks, topics, works, posts, skills } from '../catalog.mjs';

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
for (const id of known) assert(posts[id], '未分类的帖子 ' + id);
for (const [id, [, , key, tags, linked]] of cases) {
  assert(topics[key] && tags.every(t => skills.includes(t)) && linked.every(s => works[s]), id);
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
const url = id => 'https://x.com/' + posts[id][0] + '/status/' + id;
const demo = slug => '[' + works[slug][0] + '](../demos/' + slug + '/README.md)';
const sections = Object.entries(topics);
const index = [
  '# 按开发任务查 Demo、X 案例和视频', '',
  '[App 开发](#app-开发) · [游戏开发](#游戏开发) · [待补清单](GAPS.md) · [原帖说明与许可](X-AI-CASES.md) · [视频校验表](REFERENCE-VIDEOS.md)', '',
  `${slugs.length} 个 Demo 目录，${listed.length} 件上架。共 ${cases.length} 条 X 帖、${clips.length} 段本机视频。每帖按主要用途列一次，文件名可在本机播放页搜索。多帖可能共用视频，横线表示没有直接记录。`, '',
  '同一 Demo 可用于多个方向。相关作品包括灵感、制作方法和视觉参考，具体关系见[来源说明](../DEMO-SOURCES.md)。在线体验链接前往作者站点，缺少原帖时保留上游链接。', '',
  '共用标签用于检索可研究的能力，不证明原作者采用了某种工具。' + skills.join(' · '), '',
  '可玩原作示例 · [Getting There](https://tesana.com/game/getting-there/play) · [独钓寒江雪](https://felixpy.com/vitrine/scenes/three-snowy-river) · [水彩树](https://tree.by.wild.builders/) · [榉林](https://akella.github.io/codevember-2026/24/)', ''
];
const gaps = ['# 待补案例清单', '', '[返回分类索引](X-BY-USE.md) · [P0 专项检索与剩余缺口](X-AI-CASES.md#2026-12-21-p0-专项检索) · [P1 专项检索与剩余缺口](X-AI-CASES.md#2026-12-21-p1-专项检索) · [P2 专项检索与剩余缺口](X-AI-CASES.md#2026-12-21-p2-专项检索) · [交互复查](X-AI-CASES.md#2026-12-21-交互复查) · [十项在线实测](X-AI-CASES.md#2026-12-21-十项在线实测) · [现有制作计划](PLAN.md)', '',
  '优先找可完整体验的案例。App 先收原生界面、导航和可中断转场，游戏先收能反复重开的一局与可调手感。流程工具只作开发参考，不计作完整产品样例。', '',
  'P0 先补核心操作，P1 补完整体验，P2 补系统接入和交付。数字只统计已上架 Demo、主分类下的 X 帖与去重视频，不能据此判断某项能力已完整实现。以下是收集和制作建议，不改变现有立项与授权限制。', ''];
for (const [track, label] of Object.entries(tracks)) {
  const group = sections.filter(([, t]) => t[0] === track);
  index.push('## ' + label, '', group.map(([, [, name]]) => '[' + name + '](#' + name.toLowerCase().replaceAll(' ', '-') + ')').join(' · '), '');
  gaps.push('## ' + label, '', '| 优先级 | 方向 | 上架 / X / 视频 | 已有证据 | 仍需完整验证 |','| --- | --- | --- | --- | --- |');
  for (const [key, [, name, focus, priority, gap, evidence]] of group) {
    const demos = slugs.filter(s => works[s][2].includes(key));
    const refs = cases.filter(([, p]) => p[2] === key);
    const videos = clips.filter(c => c.sources.some(id => posts[id][2] === key));
    const count = demos.filter(s => works[s][1] === '展厅').length;
    gaps.push(`| ${priority} | [${name}](X-BY-USE.md#${name.toLowerCase().replaceAll(' ', '-')}) | ${count} / ${refs.length} / ${videos.length} | ${evidence} | ${gap} |`);
    index.push('### ' + name, '', focus + ' · ' + priority + ' 待补：' + gap + '。', '');
    for (const state of ['展厅', '已下架', '仅源码']) {
      const matches = demos.filter(s => works[s][1] === state);
      if (matches.length) index.push('**' + state + '**　' + matches.map(demo).join(' · '), '');
    }
    if (!count) index.push('暂无上架 Demo。', '');
    if (!refs.length) index.push('暂无以此为主要用途的 X 参考。', '');
    else index.push('| X 参考 | 相关作品 | 共用标签 | 本机视频 |', '| --- | --- | --- | --- |');
    for (const [id, [account, title, , tags, linked, live]] of refs) {
      const files = videos.filter(c => c.sources.includes(id)).map(c => '`' + c.file + '`');
      index.push(`| [${title} · @${account}](${url(id)}) | ${linked.map(demo).concat(live ? ['[在线体验](' + live + ')'] : []).join(' · ') || '—'} | ${tags.join(' · ')} | ${files.join('<br>') || '—'} |`);
    }
    if (refs.length) index.push('');
  }
  gaps.push('');
}
writeFileSync('docs/X-BY-USE.md', index.join('\n'));
writeFileSync('docs/GAPS.md', gaps.join('\n'));
// All works, including archived or source-only cases; do not count X references as works.
const demoList = [
  '# Demo 总表', '',
  '[展厅](../README.md#展厅里的作品) · [X 参考分类](X-BY-USE.md) · [待补清单](GAPS.md)', '',
  `${slugs.length} 个目录 · ${listed.length} 件上架 · ${slugs.length-listed.length} 件仅源码或已下架 · ${cases.length} 条 X 参考 · ${clips.length} 段已登记本机视频。`, '',
  '| Demo | 状态 | 开发分类 | 已关联 X 原帖 | 入口 |', '| --- | --- | --- | --- | --- |'
];
const workRows = slugs.map(slug => {
  const [title,state,keys,tags] = works[slug];
  const sources = cases.filter(([,p]) => p[4].includes(slug)).map(([id]) => id);
  const entry = state === '展厅' && existsSync('demos/'+slug+'/index.html') ? 'demos/'+slug+'/index.html' : null;
  const doc = 'demos/'+slug+'/README.md';
  demoList.push(`| ${demo(slug)} | ${state} | ${keys.map(k=>topics[k][1]).join(' · ')} | ${sources.map(id=>'[@'+posts[id][0]+']('+url(id)+')').join(' · ') || '—'} | ${entry?'[试玩](../'+entry+') · ':''}[说明](../${doc}) |`);
  return {slug,title,state,keys,tags,sources,doc,entry};
});
writeFileSync('docs/DEMO-LIST.md', demoList.join('\n')+'\n');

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
  }
  const csv = rows => '\uFEFF'+rows.map(row=>row.map(value=>'"'+(/^[=+@\-\t\r]/.test(String(value??'')) ? "'"+String(value??'') : String(value??'')).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
  const byId = new Map();
  for (const clip of clips) for (const id of clip.sources) {
    if (!byId.has(id)) byId.set(id,[]);
    byId.get(id).push(clip.file);
  }
  writeFileSync(join(local,'X-参考总表.csv'),csv([['名称','一级分类','二级分类','共用标签','X 原帖','作者在线入口（未必已实测）','本机视频','相关 Demo'],...cases.map(([id,[account,title,key,tags,linked,live]])=>[title,tracks[topics[key][0]],topics[key][1],tags.join('、'),url(id),live||'',(byId.get(id)||[]).join('、'),linked.map(x=>works[x][0]).join('、')])]));
  writeFileSync(join(local,'Demo-目录总表.csv'),csv([['作品','状态','分类','共用标签','相关 X 入口','本机说明','本机试玩'],...workRows.map(w=>[w.title,w.state,w.keys.map(k=>topics[k][1]).join('、'),w.tags.join('、'),w.sources.map(url).join(' '),w.doc,w.entry||''])]));
  const data = JSON.stringify({tracks, topics, skills, works, posts, clips, workRows}).replaceAll('<', '\\u003c');
  writeFileSync(join(local,'index.html'), read('scripts/videos.html').replace('/*CATALOG*/', () => data));
}
