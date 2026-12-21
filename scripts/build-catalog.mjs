// node scripts/build-catalog.mjs [本机视频根目录]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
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
  const data = JSON.stringify({tracks, topics, skills, works, posts, clips}).replaceAll('<', '\\u003c');
  writeFileSync(join(local,'index.html'), read('scripts/videos.html').replace('/*CATALOG*/', () => data));
}
