/**
 * take-shots.mjs — take Sunpatch Garden's four screenshots for real.
 *
 * This build of Chrome does not honour its --screenshot switch, so the
 * script drives headless Chrome over the DevTools protocol instead, and
 * Chrome 157's local-network-access checks block it from reaching a
 * loopback server, so the pages are loaded straight from disk (file://
 * with --allow-file-access-from-files, which lets the game's ES modules
 * load). Each staged scene (?shot=1..4) is captured with
 * Page.captureScreenshot, then converted to a JPEG that fits the gate
 * (long side <= 1280, short side >= 480, at most 256 KiB). The frames are
 * real renders of the game's own code in a browser — nothing is edited,
 * composited or borrowed. Usage:
 *
 *   node take-shots.mjs
 *
 * Screenshots land in screenshots/ as 1-spring.jpg .. 4-harvest.jpg; the
 * first by name is the cover.
 */

import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const here = fileURLToPath(new URL('.', import.meta.url));
const shotsDir = join(here, 'screenshots');
const tmpDir = join(here, '.shots-tmp');
const gamePage = join(here, 'game', 'index.html');
const CHROME = '/opt/meta-chromium/chrome';
const DEBUG_PORT = 9333;

/**
 * The WebGL domain policy this Chrome build demands at startup: a file
 * holding its version line and a sorted list of allowed domains, plus its
 * SHA-256. The game never uses WebGL (plain 2D canvas), so any valid policy
 * lets the browser start; example.com is listed and never visited.
 */
const POLICY_FILE = join(tmpDir, 'webgl-policy.txt');
const POLICY_TEXT = 'hatch-webgl-allowed-domains-v1\nexample.com\n';

const SHOTS = [
  { n: 1, name: '1-spring.jpg', label: 'spring morning, first sowing' },
  { n: 2, name: '2-summer.jpg', label: 'high summer, beds at every stage' },
  { n: 3, name: '3-autumn.jpg', label: 'autumn, pumpkins ripe' },
  { n: 4, name: '4-harvest.jpg', label: 'harvest day, full basket' },
];

/** Wait until Chrome's DevTools endpoint answers (or give up after ~20 s). */
async function waitForChrome() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      if (res.ok) return;
    } catch {
      // Not up yet.
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Chrome DevTools did not come up');
}

/** Minimal DevTools-protocol client over the built-in WebSocket. */
class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.loadWaiters = [];
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Page.loadEventFired') {
        for (const w of this.loadWaiters.splice(0)) w();
      }
    };
  }

  ready() {
    return new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }

  waitForLoad(timeoutMs = 15000) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        const at = this.loadWaiters.indexOf(done);
        if (at !== -1) this.loadWaiters.splice(at, 1);
        resolve();
      }, timeoutMs);
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      this.loadWaiters.push(done);
    });
  }

  close() {
    this.ws.close();
  }
}

/**
 * Capture one staged scene as a PNG file. The target is opened blank first
 * so Page can be enabled before the navigation, and the load wait has a
 * timeout: the shot paints its single frame synchronously at load, so a
 * capture after the timeout is still the finished frame.
 */
async function captureShot(shot) {
  const target = await (await fetch(
    `http://127.0.0.1:${DEBUG_PORT}/json/new?${encodeURIComponent('about:blank')}`,
    { method: 'PUT' },
  )).json();
  const cdp = new Cdp(target.webSocketDebuggerUrl);
  await cdp.ready();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
  });
  const load = cdp.waitForLoad();
  await cdp.send('Page.navigate', { url: `file://${gamePage}?shot=${shot.n}` });
  await load;
  // The load event is unreliable for file:// pages, so wait until the game
  // itself says it is up (it sets window.__garden when staged).
  for (let i = 0; i < 40; i += 1) {
    const ready = await cdp.send('Runtime.evaluate', {
      expression: '!!window.__garden', returnByValue: true,
    });
    if (ready.result && ready.result.value === true) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  // The shot paints one frame synchronously at load; a beat more lets the
  // compositor settle before the capture.
  await new Promise((r) => setTimeout(r, 1200));
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  cdp.close();
  const png = join(tmpDir, `shot-${shot.n}.png`);
  writeFileSync(png, Buffer.from(data, 'base64'));
  return png;
}

/** Convert a PNG frame to a JPEG that fits the gate, stepping quality down. */
function toJpeg(pngPath, jpgPath) {
  for (const quality of [88, 80, 72, 65]) {
    execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open(${JSON.stringify(pngPath)}).convert('RGB')
w, h = im.size
assert max(w, h) <= 1280 and min(w, h) >= 480, f'unexpected frame size {w}x{h}'
im.save(${JSON.stringify(jpgPath)}, 'JPEG', quality=${quality})
`], { stdio: 'inherit' });
    if (statSync(jpgPath).size <= 262144) return quality;
  }
  throw new Error(`${jpgPath} is still over 256 KiB at quality 65`);
}

mkdirSync(tmpDir, { recursive: true });
writeFileSync(POLICY_FILE, POLICY_TEXT);
const policySha = createHash('sha256').update(POLICY_TEXT).digest('hex');

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--no-zygote', '--single-process', '--allow-file-access-from-files',
  `--user-data-dir=${join(tmpDir, 'chrome-profile')}`,
  `--hatch-webgl-allowed-domains-file=${POLICY_FILE}`,
  `--hatch-webgl-allowed-domains-sha256=${policySha}`,
  `--remote-debugging-port=${DEBUG_PORT}`,
  '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1280,800',
  'about:blank',
], { stdio: 'ignore' });

try {
  await waitForChrome();
  mkdirSync(shotsDir, { recursive: true });
  for (const shot of SHOTS) {
    const png = await captureShot(shot);
    if (!existsSync(png)) throw new Error(`No frame captured for shot ${shot.n}`);
    const jpg = join(shotsDir, shot.name);
    const quality = toJpeg(png, jpg);
    const bytes = statSync(jpg).size;
    console.log(`shot ${shot.n} (${shot.label}): ${shot.name} ${bytes} bytes at JPEG quality ${quality}`);
  }
} finally {
  chrome.kill();
  rmSync(tmpDir, { recursive: true, force: true });
}
console.log('All four screenshots are in screenshots/.');
