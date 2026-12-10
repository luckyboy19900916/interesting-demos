#!/usr/bin/env node
// 把《渡影》打成一个自包含网页：代码和图片全部内联，不发任何网络请求。
// 输出 dist/index.html（手机直接打开）和 dist/duying-xhs.zip（小红书「小工具」上传用）。
// 用法：node demos/duying-puddle/build-share.mjs
import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const modules = new Map(); // absolute path -> { id, code }, in dependency order

function bundle(path) {
  if (modules.has(path)) return modules.get(path).id;
  const names = [];
  let code = readFileSync(path, 'utf8')
    .replace(/^import\s*\{([^}]+)\}\s*from\s*'([^']+)';?/gm, (_, list, from) => `const {${list}} = ${bundle(resolve(dirname(path), from))};`)
    .replace(/^export ((?:async )?function|const|let|class) (\w+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; })
    .replace('new URL(path,import.meta.url).href', 'ASSETS[path]');
  if (/^(?:import|export)\b|import\.meta/m.test(code)) throw new Error(`未处理的模块语法：${path}`);
  const id = `M${modules.size}`;
  modules.set(path, { id, code: `const ${id} = (() => {\n${code}\nreturn { ${names.join(', ')} };\n})();` });
  return id;
}
bundle(resolve(here, 'app.js'));

const renderer = readFileSync(resolve(here, 'webgl-renderer.js'), 'utf8');
const files = renderer.match(/const files=\[([^\]]+)\]/)[1].match(/[\w-]+\.\w+/g);
const assets = Object.fromEntries(files.map(f => [`./assets/${f}`,
  `data:image/${extname(f).slice(1)};base64,${readFileSync(resolve(here, 'assets', f)).toString('base64')}`]));

const script = `(() => {\n'use strict';\nconst ASSETS = ${JSON.stringify(assets)};\n${[...modules.values()].map(m => m.code).join('\n')}\n})();`
  .replaceAll('</script', '<\\/script');
const tag = '<script type="module" src="./app.js"></script>';
const page = readFileSync(resolve(here, 'index.html'), 'utf8');
if (!page.includes(tag)) throw new Error('index.html 里找不到入口脚本');
const html = page.replace('<title>渡影 · D01</title>', '<title>渡影</title>').replace(tag, () => `<script>\n${script}\n</script>`);
const external = html.match(/(?:src|href)="(?!data:)[^"]*"|https?:\/\/(?!www\.w3\.org)[^\s"'`]+/g);
if (external) throw new Error(`仍有外部引用：${external.join(', ')}`);

const dist = resolve(here, 'dist');
mkdirSync(dist, { recursive: true });
writeFileSync(resolve(dist, 'index.html'), html);
execFileSync('python3', ['-m', 'zipfile', '-c', 'duying-xhs.zip', 'index.html'], { cwd: dist });
for (const f of ['index.html', 'duying-xhs.zip']) console.log(f, `${(statSync(resolve(dist, f)).size / 1024).toFixed(0)} KB`);
