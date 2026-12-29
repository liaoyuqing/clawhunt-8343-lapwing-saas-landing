#!/usr/bin/env node
// Capture full-page reference screenshots for the three target viewports and save them as input assets + evidence.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { findChrome } from './lib/chrome.mjs';
import { ensureServer } from './lib/server-ctl.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');
const assetsDir = path.join(repoRoot, 'lapwing-task', 'assets');
const evidenceDir = path.join(repoRoot, 'evidence', 'screenshots');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(evidenceDir, { recursive: true });

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 820, height: 1180 },
  { width: 390, height: 844 },
];

const server = await ensureServer();
const browser = await chromium.launch({ executablePath: await findChrome(), headless: true, args: ['--no-sandbox'] });
try {
  for (const viewport of VIEWPORTS) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.goto(server.baseUrl + '/', { waitUntil: 'load' });
    await page.waitForSelector('html.lp-ready');
    await page.waitForTimeout(250);
    await page.addStyleTag({ content: '#status, #pricing, #stories, #faq, #cta, .site-footer { content-visibility: visible !important; }' });
    await page.waitForTimeout(200);
    const target = path.join(evidenceDir, `lapwing-${viewport.width}.png`);
    await page.screenshot({ path: target, fullPage: true });
    const reference = path.join(assetsDir, `ref-${viewport.width}.png`);
    fs.copyFileSync(target, reference);
    const meta = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight, innerWidth: window.innerWidth }));
    console.log(`[capture] ${viewport.width}x${viewport.height} -> lapwing-${viewport.width}.png (${fs.statSync(target).size} bytes); page ${meta.scrollWidth}x${meta.scrollHeight}, viewport ${meta.innerWidth}`);
    await context.close();
  }
} finally {
  await browser.close();
  await server.stop();
}
