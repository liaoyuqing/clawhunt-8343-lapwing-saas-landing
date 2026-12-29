#!/usr/bin/env node
// Copy the canonical input data from ../assets into src/data so the Stencil compiler can import it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.resolve(here, '..', '..', 'assets');
const dataDir = path.resolve(here, '..', 'src', 'data');
const names = ['stories', 'faqs', 'plans', 'components'];

fs.mkdirSync(dataDir, { recursive: true });
for (const name of names) {
  const source = path.join(assetsDir, `${name}.json`);
  const target = path.join(dataDir, `${name}.json`);
  const raw = fs.readFileSync(source, 'utf8');
  JSON.parse(raw);
  fs.writeFileSync(target, raw);
}

const stories = JSON.parse(fs.readFileSync(path.join(assetsDir, 'stories.json'), 'utf8'));
const faqs = JSON.parse(fs.readFileSync(path.join(assetsDir, 'faqs.json'), 'utf8'));
const plans = JSON.parse(fs.readFileSync(path.join(assetsDir, 'plans.json'), 'utf8'));
const components = JSON.parse(fs.readFileSync(path.join(assetsDir, 'components.json'), 'utf8'));
const sizes = stories.reduce((acc, story) => { acc[story.size] = (acc[story.size] || 0) + 1; return acc; }, {});
const errors = [];
if (stories.length !== 6 || sizes['1-10'] !== 3 || sizes['11-50'] !== 2 || sizes['51+'] !== 1) errors.push('stories distribution must be 6 = 3 / 2 / 1');
if (faqs.length !== 4) errors.push('faqs must contain 4 entries');
if (plans.length !== 3) errors.push('plans must contain 3 entries');
if (components.components.length !== 4) errors.push('components must contain 4 entries');
if (components.windowMinutes !== 43200 || components.impactMinutes.degraded !== 30 || components.impactMinutes.outage !== 120) errors.push('components.json window or impact minutes mismatch');
if (errors.length > 0) {
  console.error('[sync] FAILED: ' + errors.join('; '));
  process.exit(1);
}
console.log(`[sync] stories=${stories.length} (1-10:${sizes['1-10']}, 11-50:${sizes['11-50']}, 51+:${sizes['51+']}); faqs=${faqs.length}; plans=${plans.length}; components=${components.components.length}`);
