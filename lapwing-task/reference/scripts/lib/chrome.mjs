import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Locate a Chromium-based executable without relying on a hard-coded machine path. */
export async function findChrome() {
  const exists = (candidate) => candidate && fs.existsSync(candidate) ? path.resolve(candidate) : null;
  if (process.env.CHROME_PATH) {
    const hit = exists(process.env.CHROME_PATH);
    if (hit) return hit;
  }
  try {
    const { chromium } = await import('playwright-core');
    const hit = exists(chromium.executablePath());
    if (hit) return hit;
  } catch {
    // playwright-core is optional for locating an existing browser
  }
  const home = os.homedir();
  const caches = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    path.join(home, 'AppData', 'Local', 'ms-playwright'),
    path.join(home, '.cache', 'ms-playwright'),
    path.join(home, 'Library', 'Caches', 'ms-playwright'),
  ].filter(Boolean);
  for (const cache of caches) {
    if (!fs.existsSync(cache)) continue;
    const dirs = fs.readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    for (const dir of dirs) {
      const relatives = [
        'chrome-win64/chrome.exe',
        'chrome-win/chrome.exe',
        'chrome-linux/chrome',
        'chrome-linux64/chrome',
        'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
      ];
      for (const relative of relatives) {
        const hit = exists(path.join(cache, dir, relative));
        if (hit) return hit;
      }
    }
  }
  const candidates = [];
  if (process.platform === 'win32') {
    if (process.env.PROGRAMFILES) candidates.push(path.join(process.env.PROGRAMFILES, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    if (process.env['PROGRAMFILES(X86)']) candidates.push(path.join(process.env['PROGRAMFILES(X86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    if (process.env.PROGRAMFILES) candidates.push(path.join(process.env.PROGRAMFILES, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    candidates.push(path.join(home, 'AppData', 'Local', 'Google', 'Chrome', 'Application', 'chrome.exe'));
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    candidates.push('/Applications/Chromium.app/Contents/MacOS/Chromium');
    candidates.push('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge');
  }
  for (const candidate of candidates) {
    const hit = exists(candidate);
    if (hit) return hit;
  }
  throw new Error('No Chromium-based browser found. Set CHROME_PATH, or install one with: npx playwright@1.66.1 install chromium');
}
