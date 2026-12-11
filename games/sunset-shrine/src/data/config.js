// 落日神殿 · 数值集中配置（模型资产升级不改变战斗经济）
export const CONFIG = {
  player: {
    speed: 4.2, eyeHeight: 1.65, bounds: { x: 40, z: 38 },
    lookSpeed: 0.0022, touchLookSpeed: 0.005, pitchClamp: 1.2,
  },
  core: { pos: [0, 0.6, -22.5], maxHp: 100, radius: 2.0 },
  door: { zNear: -20, zFar: -25, halfWidth: 8 },
  orrery: { radius: 2.2 },
  hero: {
    attack: { range: 18, damage: 12, cooldown: 0.5, angleDeg: 5 },
    skill: { name: '日耀爆发', damage: 40, radius: 8, cooldown: 10, slowFactor: 0.5, slowDuration: 2, maxAimDist: 30 },
  },
  build: {
    modeDist: 14, towerRadius: 1.5, minCoreDist: 5, minOrreryDist: 3.2,
    minSpawnDist: 4, pathCell: 2, doorFront: [0, -18],
    towers: {
      rapid: { name: '守望速射塔', cost: 40, range: 14, damage: 8, interval: 0.5, projSpeed: 26, color: 0xffce7a },
      frost: { name: '星辉神殿塔', cost: 60, range: 9, damage: 4, interval: 1.5, slowFactor: 0.45, slowDuration: 1.5, color: 0x7ad8ff },
    },
  },
  economy: { start: 120, waveBonus: 30 },
  spawns: [[-30, 34], [0, 36], [30, 34]],
  interWaveDelay: 6,
  waves: [
    { label: '第 1 波', groups: [{ type: 'scout', count: 4, interval: 1.2 }] },
    { label: '第 2 波', groups: [{ type: 'scout', count: 6, interval: 1.0 }] },
    { label: '第 3 波', groups: [{ type: 'scout', count: 5, interval: 1.0 }, { type: 'brute', count: 1, interval: 1, delay: 4 }] },
    { label: '第 4 波', groups: [{ type: 'scout', count: 6, interval: 0.9 }, { type: 'brute', count: 2, interval: 3, delay: 2 }] },
    { label: '第 5 波', groups: [{ type: 'scout', count: 8, interval: 0.8 }, { type: 'brute', count: 3, interval: 2.5, delay: 3 }] },
  ],
  enemies: {
    scout: { name: '沙海异兽', hp: 30, speed: 3.0, damage: 2, attackInterval: 1.0, attackRange: 6, radius: 0.55, color: 0xd88a3a, reward: 6 },
    brute: { name: '远古兽人', hp: 90, speed: 1.8, damage: 5, attackInterval: 1.2, attackRange: 6, radius: 0.9, color: 0x9a5adf, reward: 15 },
  },
};
