// 落日神殿 冒烟测试 + 4 镜头截图（ship 档 QA）
import { chromium } from '/root/.npm-global/lib/node_modules/playwright/index.mjs';
import fs from 'fs';

const BASE = 'http://127.0.0.1:8377/index.html';
const OUT = new URL('.', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 700 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(BASE, { waitUntil: 'networkidle' });
try {
  await page.waitForSelector('#load', { state: 'detached', timeout: 30000 });
} catch { errors.push('LOAD_TIMEOUT: loading overlay still present'); }
await page.waitForTimeout(1000);

async function shot(name) { await page.screenshot({ path: `${OUT}/${name}.png` }); }
const setView = (yaw, pitch, x, z) => page.evaluate(([y, p, x_, z_]) => window.__SHRINE__.setView(y, p, x_, z_), [yaw, pitch, x, z]);

// 镜头1：出生点正面（大道望神殿）
await setView(0, 0.02, 0, 16);
await page.waitForTimeout(300);
await shot('shot1_spawn');

// 镜头2：浑天仪近景（低角度仰视）
await setView(0.3, 0.18, 3.4, 4.2);
await page.waitForTimeout(300);
await shot('shot2_orrery');

// 镜头3：断柱大道侧望（左侧柱列 + 棕榈）
await setView(0.9, 0.0, -4, 8);
await page.waitForTimeout(300);
await shot('shot3_colonnade');

// 镜头4：神殿大门正面近景
await setView(0, 0.05, 0, -14);
await page.waitForTimeout(300);
await shot('shot4_temple');

console.log('console_errors:', errors.length);
errors.slice(0, 10).forEach((e) => console.log('ERR:', e.slice(0, 300)));
await browser.close();
