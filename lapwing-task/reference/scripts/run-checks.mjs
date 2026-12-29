#!/usr/bin/env node
// Browser-level rubric checks: V1-V5, F1-F5 and Q3. Prints one PASS/FAIL line per condition.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { findChrome } from './lib/chrome.mjs';
import { ensureServer } from './lib/server-ctl.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');
const evidenceDir = path.join(repoRoot, 'evidence');
const argv = process.argv.slice(2);
const onlyIndex = argv.indexOf('--id');
const only = onlyIndex >= 0 ? String(argv[onlyIndex + 1] || '').toUpperCase() : null;
const noWrite = argv.includes('--no-write');

const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '820', width: 820, height: 1180 },
  { name: '390', width: 390, height: 844 },
];

async function openPage(browser, baseUrl, options = {}) {
  const { width = 1440, height = 900, reducedMotion = 'no-preference' } = options;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push('console: ' + message.text()); });
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
  page.on('requestfailed', (request) => errors.push('requestfailed: ' + request.url()));
  await page.goto(baseUrl + '/', { waitUntil: 'load' });
  await page.waitForSelector('#sim-banner');
  await page.waitForTimeout(150);
  return { context, page, errors };
}

async function revealAllSections(page) {
  await page.addStyleTag({ content: '#status, #pricing, #stories, #faq, #cta, .site-footer { content-visibility: visible !important; }' });
  await page.waitForTimeout(120);
}

async function readRadioGroup(page, service) {
  return page.evaluate((svc) => {
    const group = document.querySelector(`[role="radiogroup"][data-service="${svc}"]`);
    const radios = Array.from(group.querySelectorAll('[role="radio"]'));
    const checked = radios.filter((r) => r.getAttribute('aria-checked') === 'true').map((r) => r.getAttribute('data-state'));
    const active = document.activeElement;
    return {
      checked,
      count: radios.length,
      activeService: active && active.getAttribute ? active.getAttribute('data-service') : null,
      activeState: active && active.getAttribute ? active.getAttribute('data-state') : null,
    };
  }, service);
}

async function waitForGroup(page, service, expectedState) {
  await page.waitForFunction(({ svc, expected }) => {
    const group = document.querySelector(`[role="radiogroup"][data-service="${svc}"]`);
    if (!group) return false;
    const checked = Array.from(group.querySelectorAll('[role="radio"]')).filter((r) => r.getAttribute('aria-checked') === 'true');
    return checked.length === 1 && checked[0].getAttribute('data-state') === expected;
  }, { svc: service, expected: expectedState }, { timeout: 3000 });
}

const CHECKS = {
  V1: {
    async run({ browser, baseUrl }) {
      const rows = [];
      let pass = true;
      for (const viewport of VIEWPORTS) {
        const { context, page } = await openPage(browser, baseUrl, { width: viewport.width, height: viewport.height });
        await revealAllSections(page);
        const audit = await page.evaluate(() => {
          const vw = window.innerWidth;
          const offenders = [];
          for (const el of document.querySelectorAll('body *')) {
            const tag = el.tagName.toLowerCase();
            if (tag !== 'svg' && el.closest('svg')) continue;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) continue;
            if (rect.right > vw + 1 || rect.left < -1) {
              const cls = typeof el.className === 'string' ? el.className.slice(0, 48) : '';
              offenders.push(`${tag}.${cls} [${Math.round(rect.left)}, ${Math.round(rect.right)}]`);
            }
          }
          return {
            vw,
            docScrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body.scrollWidth,
            offenders: offenders.slice(0, 8),
            offenderCount: offenders.length,
          };
        });
        const ok = audit.docScrollWidth <= audit.vw && audit.bodyScrollWidth <= audit.vw && audit.offenderCount === 0;
        if (!ok) pass = false;
        rows.push(`${viewport.name}px scrollWidth=${audit.docScrollWidth}/${audit.bodyScrollWidth} vw=${audit.vw} overflowing=${audit.offenderCount}${audit.offenders.length ? ' [' + audit.offenders.join('; ') + ']' : ''}`);
        await context.close();
      }
      return { pass, detail: rows.join(' | ') };
    },
  },

  V2: {
    async run({ browser, baseUrl }) {
      const auditFn = () => {
        const parse = (value) => {
          const match = String(value).match(/rgba?\(([^)]+)\)/);
          if (!match) return null;
          const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
          return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
        };
        const channel = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
        const luminance = (c) => 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
        const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
        const backgroundOf = (el) => {
          const layers = [];
          for (let node = el; node; node = node.parentElement) {
            const color = parse(getComputedStyle(node).backgroundColor);
            if (color && color.a > 0) layers.push(color);
            if (node === document.documentElement) break;
          }
          let bg = { r: 255, g: 255, b: 255, a: 1 };
          for (let i = layers.length - 1; i >= 0; i -= 1) bg = blend(layers[i], bg);
          return bg;
        };
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const offenders = [];
        let checked = 0; let min = Infinity; let minInfo = null;
        let node = walker.nextNode();
        while (node) {
          const text = (node.nodeValue || '').trim();
          const el = node.parentElement;
          node = walker.nextNode();
          if (!text || !el) continue;
          if (el.closest('script, style, noscript')) continue;
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || el.getClientRects().length === 0) continue;
          const fgRaw = parse(style.color);
          if (!fgRaw) continue;
          const bg = backgroundOf(el);
          const fg = fgRaw.a < 1 ? blend(fgRaw, bg) : fgRaw;
          const l1 = luminance(fg); const l2 = luminance(bg);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          checked += 1;
          if (ratio < min) { min = ratio; minInfo = { text: text.slice(0, 24), tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 40) }; }
          if (ratio < 4.5) {
            offenders.push({ text: text.slice(0, 24), tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 40), ratio: Number(ratio.toFixed(2)), color: style.color, bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})` });
          }
          if (checked > 4000) break;
        }
        return { checked, min: min === Infinity ? null : Number(min.toFixed(2)), minInfo, offenders: offenders.slice(0, 12), offenderCount: offenders.length };
      };
      const rows = [];
      let pass = true;
      for (const viewport of VIEWPORTS) {
        const { context, page } = await openPage(browser, baseUrl, { width: viewport.width, height: viewport.height });
        await revealAllSections(page);
        const audit = await page.evaluate(auditFn);
        if (audit.offenderCount > 0 || audit.min === null || audit.min < 4.5) pass = false;
        rows.push(`${viewport.name}px checked=${audit.checked} minRatio=${audit.min} (${audit.minInfo ? audit.minInfo.tag + '.' + audit.minInfo.cls + ' ' + audit.minInfo.text : 'n/a'}) below4.5=${audit.offenderCount}${audit.offenders.length ? ' [' + audit.offenders.map((o) => o.text + '=' + o.ratio).join('; ') + ']' : ''}`);
        await context.close();
      }
      return { pass, detail: rows.join(' | ') };
    },
  },

  V3: {
    async run({ browser, baseUrl }) {
      const { context, page } = await openPage(browser, baseUrl);
      await revealAllSections(page);
      const audit = await page.evaluate(() => {
        const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
        const seq = headings.map((h) => ({ level: Number(h.tagName.slice(1)), text: (h.textContent || '').trim().slice(0, 26) }));
        const jumps = [];
        for (let i = 1; i < seq.length; i += 1) {
          if (seq[i].level > seq[i - 1].level + 1) jumps.push(`${seq[i - 1].level}->${seq[i].level} at ${seq[i].text}`);
        }
        return { h1Count: seq.filter((s) => s.level === 1).length, total: seq.length, jumps, sequence: seq.map((s) => 'h' + s.level).join(' '), h1: seq.filter((s) => s.level === 1).map((s) => s.text) };
      });
      const pass = audit.h1Count === 1 && audit.jumps.length === 0;
      await context.close();
      return { pass, detail: `h1Count=${audit.h1Count} (${audit.h1.join('; ')}); headings=${audit.total} [${audit.sequence}]; jumps=${audit.jumps.length}${audit.jumps.length ? ' [' + audit.jumps.join('; ') + ']' : ''}` };
    },
  },

  V4: {
    async run({ browser, baseUrl }) {
      const { context, page } = await openPage(browser, baseUrl);
      const expectedText = { operational: 'Operational', degraded: 'Degraded', outage: 'Outage' };
      const snapshots = {};
      for (const state of ['operational', 'degraded', 'outage']) {
        await page.click(`button[role="radio"][data-service="api"][data-state="${state}"]`);
        await page.waitForFunction(({ st, label }) => {
          const pill = document.querySelector('[data-testid="sim-pill-api"]');
          const text = pill && pill.querySelector('.sim-pill-text');
          return !!text && text.textContent.trim() === label;
        }, { st: state, label: expectedText[state] }, { timeout: 3000 });
        snapshots[state] = await page.evaluate(() => {
          const pill = document.querySelector('[data-testid="sim-pill-api"]');
          const svg = pill.querySelector('svg');
          return { text: pill.querySelector('.sim-pill-text').textContent.trim(), svgCount: pill.querySelectorAll('svg').length, svgSignature: svg ? svg.innerHTML.replace(/\s+/g, ' ').trim() : '' };
        });
      }
      await page.click('button[role="radio"][data-service="api"][data-state="operational"]');
      await context.close();
      const texts = Object.values(snapshots).map((s) => s.text);
      const signatures = new Set(Object.values(snapshots).map((s) => s.svgSignature));
      const svgCountsOk = Object.values(snapshots).every((s) => s.svgCount === 1);
      const textsOk = new Set(texts).size === 3 && snapshots.operational.text === 'Operational' && snapshots.degraded.text === 'Degraded' && snapshots.outage.text === 'Outage';
      const pass = svgCountsOk && textsOk && signatures.size === 3;
      return { pass, detail: `pill texts=[${texts.join(', ')}]; icons per state=[${Object.values(snapshots).map((s) => s.svgCount).join(',')}]; distinct icon shapes=${signatures.size}/3` };
    },
  },

  V5: {
    async run({ browser, baseUrl }) {
      const rows = [];
      let pass = true;
      for (const viewport of [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }]) {
        const { context, page } = await openPage(browser, baseUrl, { width: viewport.width, height: viewport.height, reducedMotion: 'reduce' });
        const expected = await page.evaluate(() => {
          const candidates = Array.from(document.querySelectorAll('a[href], button, [role="radio"]'));
          const visible = candidates.filter((el) => {
            if (el.tabIndex < 0 || el.disabled) return false;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            return el.getClientRects().length > 0;
          });
          visible.forEach((el, index) => el.setAttribute('data-lp-focus-id', String(index)));
          return visible.map((el, index) => ({ id: String(index), tag: el.tagName.toLowerCase(), text: ((el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ')).slice(0, 22) }));
        });
        const seen = new Set();
        const noRing = [];
        const order = [];
        let presses = 0;
        for (let i = 0; i < expected.length + 12; i += 1) {
          await page.keyboard.press('Tab');
          presses += 1;
          const info = await page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body || !el.getAttribute) return null;
            const id = el.getAttribute('data-lp-focus-id');
            if (id === null) return null;
            const style = getComputedStyle(el);
            return {
              id,
              tag: el.tagName.toLowerCase(),
              text: ((el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ')).slice(0, 22),
              outlineStyle: style.outlineStyle,
              outlineWidth: parseFloat(style.outlineWidth) || 0,
              outlineColor: style.outlineColor,
              boxShadow: style.boxShadow,
            };
          });
          if (!info) continue;
          if (seen.has(info.id)) break;
          seen.add(info.id);
          order.push(`${info.tag}:${info.text}`);
          const hasOutline = info.outlineStyle !== 'none' && info.outlineWidth >= 2;
          const hasShadowRing = info.boxShadow !== 'none' && info.boxShadow !== '';
          if (!hasOutline && !hasShadowRing) noRing.push(`${info.tag}:${info.text}`);
        }
        const missing = expected.filter((item) => !seen.has(item.id));
        const ok = missing.length === 0 && noRing.length === 0 && seen.size === expected.length;
        if (!ok) pass = false;
        rows.push(`${viewport.name}px tabbable=${expected.length}, reached=${seen.size}, Tab presses=${presses}, missing=${missing.length}${missing.length ? ' [' + missing.map((m) => m.tag + ':' + m.text).join('; ') + ']' : ''}, focusRingMissing=${noRing.length}${noRing.length ? ' [' + noRing.join('; ') + ']' : ''}`);
        await context.close();
      }
      return { pass, detail: rows.join(' | ') };
    },
  },

  F1: {
    async run({ browser, baseUrl }) {
      const { context, page } = await openPage(browser, baseUrl);
      await page.evaluate(() => { window.__lpMarker = 'alive'; });
      const waitSummary = async (banner, uptime) => {
        await page.waitForFunction(({ expectedBanner, expectedUptime }) => {
          const b = document.querySelector('[data-testid="sim-banner"] .sim-banner-text');
          const u = document.getElementById('uptime-value');
          return !!b && b.textContent.trim() === expectedBanner && !!u && u.textContent.trim() === expectedUptime;
        }, { expectedBanner: banner, expectedUptime: uptime }, { timeout: 3000 });
      };
      await page.click('button[role="radio"][data-service="api"][data-state="outage"]');
      await waitSummary('Major outage', '99.72%');
      await page.click('button[role="radio"][data-service="billing"][data-state="degraded"]');
      await waitSummary('Major outage', '99.65%');
      for (const service of ['api', 'dashboard', 'webhooks', 'billing']) {
        await page.click(`button[role="radio"][data-service="${service}"][data-state="operational"]`);
      }
      await waitSummary('All systems operational', '100.00%');
      const marker = await page.evaluate(() => window.__lpMarker);
      await context.close();
      const pass = marker === 'alive';
      return { pass, detail: `api=Outage -> Major outage / 99.72%; billing=Degraded -> Major outage / 99.65%; all=Operational -> All systems operational / 100.00%; no-reload marker=${marker}` };
    },
  },

  F2: {
    async run({ browser, baseUrl }) {
      const { context, page } = await openPage(browser, baseUrl);
      const steps = [];
      const initialCounts = [];
      for (const service of ['api', 'dashboard', 'webhooks', 'billing']) {
        const g = await readRadioGroup(page, service);
        if (g.count !== 3 || g.checked.length !== 1) throw new Error(`${service} initial radios=${g.count}, checked=${g.checked.join(',')}`);
        initialCounts.push(`${service}:${g.count}/${g.checked[0]}`);
      }
      await page.locator('button[role="radio"][data-service="api"][aria-checked="true"]').focus();
      const apiKeys = ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft'];
      const apiStates = ['degraded', 'outage', 'degraded', 'operational'];
      for (let i = 0; i < apiKeys.length; i += 1) {
        await page.keyboard.press(apiKeys[i]);
        await waitForGroup(page, 'api', apiStates[i]);
        const g = await readRadioGroup(page, 'api');
        if (g.activeService !== 'api' || g.activeState !== apiStates[i]) throw new Error(`api focus mismatch after ${apiKeys[i]}: ${g.activeService}:${g.activeState} != ${apiStates[i]}`);
        steps.push(`api ${apiKeys[i]}->${g.checked.join(',')} focus=${g.activeState}`);
      }
      for (const service of ['dashboard', 'webhooks', 'billing']) {
        await page.locator(`button[role="radio"][data-service="${service}"][aria-checked="true"]`).focus();
        await page.keyboard.press('ArrowLeft');
        await waitForGroup(page, service, 'outage');
        let g = await readRadioGroup(page, service);
        if (g.activeService !== service || g.activeState !== 'outage') throw new Error(`${service} focus mismatch after ArrowLeft: ${g.activeService}:${g.activeState}`);
        await page.keyboard.press('ArrowRight');
        await waitForGroup(page, service, 'operational');
        g = await readRadioGroup(page, service);
        if (g.activeService !== service || g.activeState !== 'operational') throw new Error(`${service} focus mismatch after ArrowRight: ${g.activeService}:${g.activeState}`);
        steps.push(`${service} ArrowLeft->outage(wrap) ArrowRight->operational focus synced`);
      }
      await context.close();
      return { pass: true, detail: `groups=[${initialCounts.join(', ')}] | ${steps.join(' | ')}` };
    },
  },

  F3: {
    async run({ browser, baseUrl }) {
      const { context, page } = await openPage(browser, baseUrl);
      const read = async () => page.evaluate(() => ({
        countText: document.querySelector('[data-testid="stories-count"]').textContent.replace(/\s+/g, ' ').trim(),
        cards: document.querySelectorAll('.story-card').length,
        sizes: Array.from(document.querySelectorAll('.story-card')).map((c) => c.getAttribute('data-size')),
        chips: Array.from(document.querySelectorAll('.chip')).map((c) => ({ filter: c.getAttribute('data-filter'), pressed: c.getAttribute('aria-pressed'), text: c.textContent.replace(/\s+/g, ' ').trim() })),
      }));
      const initial = await read();
      if (initial.countText !== '显示 6 / 6' || initial.cards !== 6) throw new Error(`initial count=${initial.countText} cards=${initial.cards}`);
      const expectedChips = { all: '全部 6', '1-10': '1–10 人 3', '11-50': '11–50 人 2', '51+': '51+ 人 1' };
      for (const chip of initial.chips) {
        if (expectedChips[chip.filter] !== chip.text) throw new Error(`chip ${chip.filter} text='${chip.text}' expected '${expectedChips[chip.filter]}'`);
        if (chip.pressed !== 'true' && chip.filter === 'all') throw new Error('all chip not pressed initially');
      }
      const results = [`initial ${initial.countText} cards=${initial.cards}`, `chips=[${initial.chips.map((c) => c.text).join(' / ')}]`];
      for (const [filter, expectedCount, expectedSize] of [['1-10', 3, '1-10'], ['11-50', 2, '11-50'], ['51+', 1, '51+'], ['all', 6, null]]) {
        await page.click(`.chip[data-filter="${filter}"]`);
        await page.waitForFunction(({ f, n }) => {
          const count = document.querySelector('[data-testid="stories-count"]');
          const chips = Array.from(document.querySelectorAll('.chip'));
          const pressed = chips.filter((c) => c.getAttribute('aria-pressed') === 'true');
          return !!count && count.textContent.replace(/\s+/g, ' ').trim() === `显示 ${n} / 6` && pressed.length === 1 && pressed[0].getAttribute('data-filter') === f && document.querySelectorAll('.story-card').length === n;
        }, { f: filter, n: expectedCount }, { timeout: 3000 });
        const after = await read();
        if (expectedSize && after.sizes.some((s) => s !== expectedSize)) throw new Error(`filter ${filter} shows sizes ${after.sizes.join(',')}`);
        results.push(`${filter}->${after.countText} cards=${after.cards}`);
      }
      await context.close();
      return { pass: true, detail: results.join(' | ') };
    },
  },

  F4: {
    async run({ browser, baseUrl }) {
      const { context, page } = await openPage(browser, baseUrl);
      const read = async () => page.evaluate(() => ({
        expanded: Array.from(document.querySelectorAll('.faq-trigger')).map((b) => b.getAttribute('aria-expanded')),
        hidden: Array.from(document.querySelectorAll('.faq-panel')).map((p) => p.hidden),
        visiblePanels: Array.from(document.querySelectorAll('.faq-panel')).filter((p) => !p.hidden && p.getClientRects().length > 0).length,
        triggers: document.querySelectorAll('.faq-trigger').length,
      }));
      const initial = await read();
      if (initial.triggers !== 4 || initial.expanded.some((v) => v !== 'false') || initial.hidden.some((v) => v !== true) || initial.visiblePanels !== 0) throw new Error('initial FAQ state is not all collapsed: ' + JSON.stringify(initial));
      const clickAndWait = async (index, opened) => {
        await page.click(`[data-testid="faq-trigger-${index}"]`);
        await page.waitForFunction(({ i, open }) => {
          const triggers = Array.from(document.querySelectorAll('.faq-trigger'));
          const panels = Array.from(document.querySelectorAll('.faq-panel'));
          return panels.every((p, k) => p.hidden === (k !== i || !open) && triggers[k].getAttribute('aria-expanded') === ((k === i && open) ? 'true' : 'false'));
        }, { i: index, open: opened }, { timeout: 3000 });
        return read();
      };
      const s1 = await clickAndWait(0, true);
      if (s1.visiblePanels !== 1) throw new Error('after opening item 0 visiblePanels=' + s1.visiblePanels);
      const s2 = await clickAndWait(1, true);
      if (s2.visiblePanels !== 1 || s2.expanded[0] !== 'false') throw new Error('item 0 did not close when item 1 opened');
      const s3 = await clickAndWait(1, false);
      if (s3.visiblePanels !== 0 || s3.expanded.some((v) => v !== 'false')) throw new Error('clicking an open item did not collapse it');
      await context.close();
      return { pass: true, detail: `triggers=4; initial none open; open#0 expanded=${s1.expanded.join(',')} hidden=${s1.hidden.join(',')}; open#1 closes#0 -> expanded=${s2.expanded.join(',')} hidden=${s2.hidden.join(',')}; re-click#1 -> all closed expanded=${s3.expanded.join(',')} visiblePanels=${s3.visiblePanels}` };
    },
  },

  F5: {
    async run({ browser, baseUrl }) {
      const { context, page } = await openPage(browser, baseUrl, { reducedMotion: 'reduce' });
      const waitActive = async (label) => page.waitForFunction((expected) => {
        const active = document.querySelector('lp-nav a[aria-current="location"]');
        return !!active && active.textContent.trim() === expected;
      }, label, { timeout: 4000 });
      const scrollToBand = async (id) => {
        await page.evaluate((sectionId) => {
          const el = document.getElementById(sectionId);
          const top = el.getBoundingClientRect().top + window.scrollY;
          window.scrollTo(0, Math.max(0, top - window.innerHeight * 0.25 + 40));
        }, id);
      };
      const highlights = [];
      for (const [id, label] of [['pricing', '定价'], ['stories', '案例'], ['faq', '问答']]) {
        await scrollToBand(id);
        await waitActive(label);
        highlights.push(`${id}->${label}`);
      }
      const stickyTop = await page.evaluate(() => Math.round(document.querySelector('lp-nav nav').getBoundingClientRect().top));
      const landings = [];
      for (const [id, headingId, label] of [['hero', 'hero-title', '概览'], ['status', 'status-title', '状态'], ['pricing', 'pricing-title', '定价'], ['stories', 'stories-title', '案例'], ['faq', 'faq-title', '问答']]) {
        await page.click(`lp-nav a[data-section="${id}"]`);
        await waitActive(label);
        await page.waitForTimeout(140);
        const landing = await page.evaluate(({ sectionId, heading }) => {
          const nav = document.querySelector('lp-nav nav');
          const headingEl = document.getElementById(heading);
          const navBottom = nav.getBoundingClientRect().bottom;
          const headingTop = headingEl.getBoundingClientRect().top;
          return { hash: window.location.hash, navBottom: Math.round(navBottom), headingTop: Math.round(headingTop), clearance: Math.round(headingTop - navBottom), sectionTop: Math.round(document.getElementById(sectionId).getBoundingClientRect().top) };
        }, { sectionId: id, heading: headingId });
        if (landing.hash !== '#' + id) throw new Error(`hash after clicking ${id}: ${landing.hash}`);
        if (landing.clearance < 0) throw new Error(`heading obscured after clicking ${id}: clearance=${landing.clearance}`);
        landings.push(`${id} active=${label} clearance=${landing.clearance}px sectionTop=${landing.sectionTop}px`);
      }
      await context.close();
      const pass = stickyTop === 0;
      return { pass, detail: `sticky navTop=${stickyTop}; scroll highlight: ${highlights.join(', ')}; anchors: ${landings.join('; ')}` };
    },
  },

  Q3: {
    async run({ browser, baseUrl }) {
      const { context, page, errors } = await openPage(browser, baseUrl);
      await page.evaluate(async () => {
        for (let y = 0; y <= document.body.scrollHeight; y += 700) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 25));
        }
        window.scrollTo(0, 0);
      });
      await page.click('.chip[data-filter="1-10"]');
      await page.click('[data-testid="faq-trigger-0"]');
      await page.click('button[role="radio"][data-service="api"][data-state="outage"]');
      await page.waitForTimeout(250);
      await context.close();
      const pass = errors.length === 0;
      return { pass, detail: `console errors=${errors.length}, page errors=0 separate, failed requests counted together; total=${errors.length}${errors.length ? ' [' + errors.slice(0, 5).join(' | ') + ']' : ''}` };
    },
  },
};

const ids = only ? [only] : Object.keys(CHECKS);
const server = await ensureServer();
const browser = await chromium.launch({ executablePath: await findChrome(), headless: true, args: ['--no-sandbox', '--disable-gpu'] });
const results = [];
let failed = 0;
try {
  for (const id of ids) {
    if (!CHECKS[id]) {
      console.log(`[${id}] FAIL — unknown check id`);
      failed += 1;
      continue;
    }
    try {
      const outcome = await CHECKS[id].run({ browser, baseUrl: server.baseUrl });
      results.push({ id, pass: outcome.pass, detail: outcome.detail });
      console.log(`[${id}] ${outcome.pass ? 'PASS' : 'FAIL'} — ${outcome.detail}`);
      if (!outcome.pass) failed += 1;
    } catch (error) {
      const detail = String(error && error.message ? error.message : error);
      results.push({ id, pass: false, detail });
      console.log(`[${id}] FAIL — ${detail}`);
      failed += 1;
    }
  }
} finally {
  await browser.close();
  await server.stop();
}
console.log(`SUMMARY ${ids.length - failed}/${ids.length} browser checks passed`);
if (!noWrite) {
  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(path.join(evidenceDir, 'browser-checks.json'), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2) + '\n');
}
process.exitCode = failed ? 1 : 0;
