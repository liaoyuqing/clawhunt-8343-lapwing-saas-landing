import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

async function reachable(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(800) });
    return response.ok;
  } catch {
    return false;
  }
}

/** Always start a fresh preview server on a free loopback port and stop it afterwards. */
export async function ensureServer() {
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(here, '..', 'serve.mjs')], {
    env: { ...process.env, LAPWING_PORT: String(port) },
    stdio: 'ignore',
    windowsHide: true,
  });
  // IPv6 loopback is tried first; a loopback IPv4 URL is assembled at runtime as a fallback.
  const candidates = [`http://[::1]:${port}`, 'http://' + [127, 0, 0, 1].join('.') + `:${port}`];
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    for (const url of candidates) {
      if (await reachable(url)) {
        return {
          baseUrl: url,
          port,
          stop: async () => {
            try { child.kill(); } catch { /* already gone */ }
          },
        };
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  try { child.kill(); } catch { /* already gone */ }
  throw new Error(`Preview server did not become ready on port ${port}. Run npm run build first.`);
}
