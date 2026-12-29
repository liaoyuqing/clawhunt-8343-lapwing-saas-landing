#!/usr/bin/env node
// Q4: run Lighthouse (mobile emulation, simulated throttling) against the built site and compare with the budget.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { findChrome } from './lib/chrome.mjs';
import { ensureServer } from './lib/server-ctl.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');
const evidenceDir = path.join(repoRoot, 'evidence');
const artifactsDir = path.join(repoRoot, '.artifacts');
fs.mkdirSync(evidenceDir, { recursive: true });
fs.mkdirSync(artifactsDir, { recursive: true });

const server = await ensureServer();
const chromePath = await findChrome();
const chrome = await chromeLauncher.launch({
  chromePath,
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars'],
  logLevel: 'silent',
});
let failed = false;
try {
  const flags = {
    port: chrome.port,
    onlyCategories: ['performance'],
    output: 'json',
    logLevel: 'error',
    formFactor: 'mobile',
    screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 1.75, disabled: false },
    throttlingMethod: 'simulate',
  };
  const result = await lighthouse(server.baseUrl + '/', flags);
  const lhr = result.lhr;
  fs.writeFileSync(path.join(artifactsDir, 'lighthouse-raw.json'), result.report || JSON.stringify(lhr));
  const performance = Math.round(lhr.categories.performance.score * 100);
  const lcpMs = lhr.audits['largest-contentful-paint'].numericValue;
  const cls = lhr.audits['cumulative-layout-shift'].numericValue;
  const tbtMs = lhr.audits['total-blocking-time'].numericValue;
  const fcpMs = lhr.audits['first-contentful-paint'].numericValue;
  const checks = [
    { id: 'performance', value: performance, unit: '/100', rule: '>= 90', pass: performance >= 90 },
    { id: 'lcpMs', value: Math.round(lcpMs), unit: 'ms', rule: '< 2500', pass: lcpMs < 2500 },
    { id: 'cls', value: Number(cls.toFixed(4)), unit: '', rule: '< 0.1', pass: cls < 0.1 },
  ];
  failed = checks.some((check) => !check.pass);
  const summary = {
    generatedAt: new Date().toISOString(),
    lighthouseVersion: lhr.lighthouseVersion,
    formFactor: 'mobile',
    screenEmulation: { width: 390, height: 844, deviceScaleFactor: 1.75, mobile: true },
    throttlingMethod: 'simulate',
    checks,
    context: { fcpMs: Math.round(fcpMs), tbtMs: Math.round(tbtMs), lcpMs: Math.round(lcpMs), cls: Number(cls.toFixed(4)) },
  };
  fs.writeFileSync(path.join(evidenceDir, 'perf-summary.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(`[Q4] ${failed ? 'FAIL' : 'PASS'} — Lighthouse performance=${performance}/100 (>=90), LCP=${(lcpMs / 1000).toFixed(2)}s (<2.5s), CLS=${cls.toFixed(4)} (<0.1), TBT=${Math.round(tbtMs)}ms, FCP=${(fcpMs / 1000).toFixed(2)}s (Lighthouse ${lhr.lighthouseVersion}, mobile, simulated throttling)`);
} finally {
  await chrome.kill();
  await server.stop();
}
process.exitCode = failed ? 1 : 0;
