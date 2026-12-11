// 防御塔实体：太阳棱镜速射塔 / 月霜晶簇塔（原创程序化 3D 美术）
import * as THREE from 'three';
import { CONFIG } from '../data/config.js';

const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9b7857, roughness: 0.82 });
const shadowStoneMat = new THREE.MeshStandardMaterial({ color: 0x5d4030, roughness: 0.88 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: 0.9, roughness: 0.25 });
const makeCrystalMat = (color) => new THREE.MeshPhysicalMaterial({
  color, metalness: 0.22, roughness: 0.18, transmission: 0.08,
  emissive: color, emissiveIntensity: 0.72, clearcoat: 1, clearcoatRoughness: 0.12
});

function addBand(group, radius, y, tube = 0.035) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 40), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = y;
  ring.castShadow = true;
  group.add(ring);
}

function buildMesh(kind, color) {
  const g = new THREE.Group();
  g.name = kind === 'rapid' ? 'Sun_Prism_Tower' : 'Moonfrost_Tower';

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.16, 0.34, 12), stoneMat);
  plinth.position.y = 0.17; plinth.castShadow = true; plinth.receiveShadow = true;
  g.add(plinth);
  addBand(g, 1.02, 0.31, 0.045);
  const inset = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.84, 0.16, 12), shadowStoneMat);
  inset.position.y = 0.39; inset.castShadow = true; g.add(inset);
  addBand(g, 0.76, 0.48, 0.028);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.39, 1.08, 10), stoneMat);
  pillar.position.y = 1.02; pillar.castShadow = true; g.add(pillar);
  addBand(g, 0.38, 0.55, 0.035);
  addBand(g, 0.29, 1.48, 0.035);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.84, 6), goldMat);
    flute.position.set(Math.cos(a) * 0.31, 1.02, Math.sin(a) * 0.31);
    flute.castShadow = true; g.add(flute);
  }

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.42, 0.28, 10), shadowStoneMat);
  crown.position.y = 1.68; crown.castShadow = true; g.add(crown);
  addBand(g, 0.48, 1.82, 0.04);

  const head = new THREE.Group();
  head.name = 'Rotating_Artifact_Head';
  const crystalMat = makeCrystalMat(color);
  if (kind === 'rapid') {
    const housing = new THREE.Mesh(new THREE.DodecahedronGeometry(0.43, 0), goldMat);
    housing.scale.set(1.15, 0.68, 1.15); housing.position.y = 0.16; housing.castShadow = true; head.add(housing);
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), crystalMat);
    prism.position.y = 0.34; prism.rotation.y = Math.PI / 4; prism.castShadow = true; head.add(prism);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.14, 0.66, 10), goldMat);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.1, -0.48); barrel.castShadow = true; head.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 20), crystalMat);
    muzzle.position.set(0, 0.1, -0.82); muzzle.castShadow = true; head.add(muzzle);
  } else {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 48), crystalMat);
    halo.rotation.x = Math.PI / 2; halo.position.y = 0.2; head.add(halo);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 1), crystalMat);
    core.position.y = 0.24; core.rotation.y = Math.PI / 4; core.castShadow = true; head.add(core);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.58, 5), crystalMat);
      shard.position.set(Math.cos(a) * 0.48, 0.2, Math.sin(a) * 0.48);
      shard.rotation.z = (i - 1) * 0.22; shard.rotation.x = Math.PI / 10;
      shard.castShadow = true; head.add(shard);
    }
  }
  head.position.y = 1.88;
  head.castShadow = true;
  g.add(head);
  g.userData.head = head;

  // 底座边缘的四枚定位宝石，让塔在远景中仍有清晰轮廓
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), crystalMat);
    gem.position.set(Math.cos(a) * 0.9, 0.38, Math.sin(a) * 0.9);
    g.add(gem);
  }
  return g;
}

export class Tower {
  constructor(kind, x, z, scene) {
    const def = CONFIG.build.towers[kind];
    this.kind = kind; this.def = def;
    this.x = x; this.z = z; this.r = CONFIG.build.towerRadius;
    this.cooldown = 0;
    this.mesh = buildMesh(kind, def.color);
    this.mesh.position.set(x, 0, z);
    scene.add(this.mesh);
  }

  update(dt, now, battle) {
    this.cooldown -= dt;
    const head = this.mesh.userData.head;
    head.rotation.y += dt * 1.5;
    if (this.kind === 'rapid') {
      if (this.cooldown <= 0) {
        const target = this._acquire(battle);
        if (target) {
          this.cooldown = this.def.interval;
          battle.spawnProjectile(this, target);
          head.scale.setScalar(1.25);
        }
      }
    } else if (this.kind === 'frost') {
      if (this.cooldown <= 0) {
        let any = false;
        for (const e of battle.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.mesh.position.x - this.x, e.mesh.position.z - this.z);
          if (d <= this.def.range) {
            e.applySlow(this.def.slowFactor, this.def.slowDuration, now);
            e.hit(this.def.damage) && battle.onEnemyKilled(e);
            any = true;
          }
        }
        if (any) { this.cooldown = this.def.interval; battle.spawnPulse(this); head.scale.setScalar(1.3); }
      }
    }
    head.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 8));
  }

  _acquire(battle) {
    let best = null, bestD = Infinity;
    for (const e of battle.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.mesh.position.x - this.x, e.mesh.position.z - this.z);
      if (d <= this.def.range && d < bestD) { best = e; bestD = d; }
    }
    return best;
  }

  dispose(scene) {
    this.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && ![stoneMat, shadowStoneMat, goldMat].includes(o.material)) o.material.dispose();
    });
    scene.remove(this.mesh);
  }
}
