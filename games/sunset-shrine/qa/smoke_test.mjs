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
await page.evaluate(() => { const p=document.querySelector('#rover'); if(p) p.style.display='none'; });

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


 // 肉鸽循环：验证据点 -> 路线 -> 战斗 -> 清场 -> 祝福 -> 下一层
 await page.evaluate(() => window.__ROGUE__.startRun());
 const before = await page.evaluate(() => window.__ROGUE__.getSnapshot());
 if (before.state !== 'MAP') errors.push('ROGUE_MAP_STATE: '+JSON.stringify(before));
 await page.evaluate(() => window.__ROGUE__.chooseFirstNode());
 const combat = await page.evaluate(() => window.__ROGUE__.getSnapshot());
 if (!['COMBAT','REWARD'].includes(combat.state)) errors.push('ROGUE_ENTER_NODE: '+JSON.stringify(combat));
 if (combat.state === 'COMBAT') {
   for (let i=0;i<8;i++) { await page.evaluate(() => window.__ROGUE__.debugKillOne()); await page.waitForTimeout(30); }
 }
 const reward = await page.evaluate(() => window.__ROGUE__.getSnapshot());
 if (reward.state !== 'REWARD') errors.push('ROGUE_CLEAR_REWARD: '+JSON.stringify(reward));
 await page.locator('#rover [data-b="0"]').click({ timeout: 5000 }).catch(()=>errors.push('ROGUE_BLESSING_BUTTON_MISSING'));
 const next = await page.evaluate(() => window.__ROGUE__.getSnapshot());
 if (next.state !== 'MAP' || next.stage !== 1 || next.blessings !== 1) errors.push('ROGUE_NEXT_STAGE: '+JSON.stringify(next));
 console.log('rogue_loop:', JSON.stringify({before,combat,reward,next}));

console.log('console_errors:', errors.length);
errors.slice(0, 10).forEach((e) => console.log('ERR:', e.slice(0, 300)));
await browser.close();
