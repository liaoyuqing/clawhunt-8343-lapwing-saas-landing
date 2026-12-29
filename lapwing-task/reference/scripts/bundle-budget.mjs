#!/usr/bin/env node
// Q5: gzip budget for built JavaScript and banned framework runtime signatures.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');
const buildDir = path.resolve(here, '..', 'www', 'build');
const evidenceDir = path.join(repoRoot, 'evidence');
const BUDGET_BYTES = 80 * 1024;

const BANNED = [
  ['react', /react-dom|ReactDOM|React\.createElement|__REACT_DEVTOOLS|react\.production/],
  ['vue', /vue\.runtime|vue\.esm|vue\.global|__VUE__/],
  ['svelte', /svelte\/internal|__svelte|SvelteComponent/],
  ['solid', /solid-js|createSignal\(|createEffect\(/],
  ['lit', /lit-element|lit-html|LitElement/],
  ['preact', /preact/],
  ['alpine', /alpinejs|\bx-data\b/],
  ['mithril', /mithril/],
  ['angular', /@angular\/core|angular\.core|NgModule/],
  ['qwik', /qwik/],
  ['ember', /ember-source|Ember\.Application|@ember\//],
  ['aurelia', /aurelia/],
  ['backbone', /backbone/],
  ['hyperapp', /hyperapp/],
  ['htmx', /htmx/],
];

if (!fs.existsSync(buildDir)) {
  console.log('[Q5] FAIL — www/build is missing; run npm run build first');
  process.exit(1);
}
const files = fs.readdirSync(buildDir).filter((name) => name.endsWith('.js')).sort();
const rows = [];
let totalBytes = 0;
let totalGzip = 0;
const hits = [];
for (const name of files) {
  const buffer = fs.readFileSync(path.join(buildDir, name));
  const gzipBytes = zlib.gzipSync(buffer, { level: 9 }).length;
  totalBytes += buffer.length;
  totalGzip += gzipBytes;
  const text = buffer.toString('utf8');
  for (const [label, pattern] of BANNED) {
    if (pattern.test(text)) hits.push(`${name}:${label}`);
  }
  rows.push({ file: name, rawBytes: buffer.length, gzipBytes });
}
const packageJson = JSON.parse(fs.readFileSync(path.join(here, '..', 'package.json'), 'utf8'));
const runtimeDeps = Object.keys(packageJson.dependencies || {});
const onlyStencil = runtimeDeps.length === 1 && runtimeDeps[0] === '@stencil/core';
const pass = files.length > 0 && totalGzip <= BUDGET_BYTES && hits.length === 0 && onlyStencil;
const summary = {
  generatedAt: new Date().toISOString(),
  budgetBytes: BUDGET_BYTES,
  files: rows,
  totalRawBytes: totalBytes,
  totalGzipBytes: totalGzip,
  totalGzipKB: Number((totalGzip / 1024).toFixed(2)),
  bannedRuntimeHits: hits,
  runtimeDependencies: runtimeDeps,
  pass,
};
fs.mkdirSync(evidenceDir, { recursive: true });
fs.writeFileSync(path.join(evidenceDir, 'bundle-budget.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(`[Q5] ${pass ? 'PASS' : 'FAIL'} — JS gzip total=${(totalGzip / 1024).toFixed(2)} KB (<= 80 KB) across ${files.length} file(s) [${rows.map((r) => `${r.file}:${(r.gzipBytes / 1024).toFixed(2)}KB`).join(', ')}]; raw=${(totalBytes / 1024).toFixed(2)} KB; banned runtime hits=${hits.length}${hits.length ? ' [' + hits.join(', ') + ']' : ''}; runtime deps=[${runtimeDeps.join(', ')}]`);
process.exitCode = pass ? 0 : 1;
