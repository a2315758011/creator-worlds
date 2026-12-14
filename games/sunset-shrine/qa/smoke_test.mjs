// 落日神殿 冒烟测试 + 镜头截图（ship 档 QA：探索 4 镜头 + 战斗 3 镜头）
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

// 帧率读数：验证采样通路（无头软渲染不设阈值，真机 30 帧基线由用户实机读取）
await page.waitForTimeout(2500);
const fps1 = await page.evaluate(() => window.__SHRINE__.debug.fps());
console.log('fps_report:', JSON.stringify(fps1));
if (!fps1 || fps1.fps == null) errors.push('FPS_ASSERT: no fps sample, report=' + JSON.stringify(fps1));
const chipText = await page.evaluate(() => document.getElementById('fpsChip').textContent);
console.log('fps_chip:', chipText);
if (!/FPS \d+/.test(chipText)) errors.push('FPS_ASSERT: chip text unexpected: ' + chipText);

async function shot(name) { await page.screenshot({ path: `${OUT}/${name}.png` }); }
const setView = (yaw, pitch, x, z) => page.evaluate(([y, p, x_, z_]) => window.__SHRINE__.setView(y, p, x_, z_), [yaw, pitch, x, z]);
const state = () => page.evaluate(() => window.__SHRINE__.debug.state());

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

// ---- 战斗壳镜头 ----
// 镜头5：守卫战开局（回望南侧刷怪点，敌人推进中；yaw=π 面向 +Z）
await page.evaluate(() => window.__SHRINE__.debug.startBattle());
await page.waitForTimeout(3500);
await setView(Math.PI, 0.1, 0, 24);   // 靠近刷怪点，敌人清晰可见
await page.waitForTimeout(300);
await shot('shot5_battle_wave');
const s1 = await state();
console.log('battle_state_after_start:', JSON.stringify(s1));
if (s1.mode !== 'battle' || s1.enemies <= 0) errors.push('BATTLE_ASSERT: enemies not spawning, state=' + JSON.stringify(s1));

// 镜头6：建造模式幽灵预览（面向大道空地）
await page.evaluate(() => { window.__SHRINE__.debug.give(200); window.__SHRINE__.debug.toggleBuild(); });
await setView(0, -0.6, 0, 14);
await page.waitForTimeout(300);
await shot('shot6_build_ghost');
const s2 = await state();
console.log('build_state:', JSON.stringify(s2));

// 镜头7：放置速射塔 + 技能爆发
await page.evaluate(() => window.__SHRINE__.build && window.__SHRINE__.build.place(window.__SHRINE__.cam));
await page.waitForTimeout(200);
await page.evaluate(() => window.__SHRINE__.debug.toggleBuild());   // 收起建造
await page.evaluate(() => window.__SHRINE__.battle.castSkill());
await page.waitForTimeout(250);
await shot('shot7_tower_skill');
const s3 = await state();
console.log('after_place_skill:', JSON.stringify(s3));
if (s3.towers < 1) errors.push('BUILD_ASSERT: tower not placed, state=' + JSON.stringify(s3));

// ---- 战斗全流程快进模拟：门前列塔 + 英雄面向敌人，8 倍速跑 25 秒，验证击杀与波次推进 ----
await page.evaluate(() => { window.__SHRINE__.debug.placeTower('rapid', 3, -15); window.__SHRINE__.debug.placeTower('frost', -3, -15); });
await setView(0, 0.0, 0, -8);   // 面向 -Z（大门方向），敌人聚集处进入普攻射程
await page.evaluate(() => { window.__SHRINE__.battle.timeScale = 8; });
// 无头软渲染帧率低（dt 被 0.05 钳制），固定等待会波动；改为轮询等波次推进，最多 60s
let s4 = null;
for (let i = 0; i < 30; i++) {
  await page.waitForTimeout(2000);
  s4 = await state();
  if (s4.wave >= 2 || s4.mode !== 'battle') break;
}
console.log('sim_after_fastforward:', JSON.stringify(s4));
if (s4.kills <= 0) errors.push('SIM_ASSERT: no kills recorded, state=' + JSON.stringify(s4));
if (s4.wave <= 1 && s4.mode === 'battle') errors.push('SIM_ASSERT: wave did not advance, state=' + JSON.stringify(s4));
if (s4.coreHp >= 100 && s4.mode === 'battle') console.log('NOTE: core untouched in sim window (towers+kills may be too strong)');

// 镜头8：失败结算界面（直接打空核心验证结算路径；胜利界面共用同一套覆盖层）
await page.evaluate(() => { window.__SHRINE__.battle.restart(); window.__SHRINE__.battle.damageCore(9999); });
await page.waitForTimeout(300);
await shot('shot8_defeat');
const s5 = await state();
if (s5.mode !== 'defeat') errors.push('RESULT_ASSERT: expected defeat, state=' + JSON.stringify(s5));

console.log('console_errors:', errors.length);
errors.slice(0, 10).forEach((e) => console.log('ERR:', e.slice(0, 300)));
await browser.close();
