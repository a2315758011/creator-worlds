// 敌人实体：沙甲掠袭者 / 远古石像卫（程序化低多边形角色）
import * as THREE from 'three';
import { CONFIG } from '../data/config.js';

const _v = new THREE.Vector3();

function segmentBetween(a, b, radius, material, sides = 7) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const delta = end.clone().sub(start);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius, delta.length(), sides), material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  mesh.castShadow = true;
  return mesh;
}

function makeRaider(accent) {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x9b6337, roughness: 0.78 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x493025, roughness: 0.9 });
  const glow = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.05, roughness: 0.24 });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 1), shell);
  body.position.y = 0.86; body.scale.set(1.0, 0.86, 0.82); body.castShadow = true; g.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), dark);
  chest.position.set(0, 1.05, -0.28); chest.scale.set(0.95, 0.8, 0.55); g.add(chest);
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), shell);
  head.position.set(0, 1.38, -0.3); head.castShadow = true; g.add(head);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), glow);
    eye.position.set(side * 0.13, 1.42, -0.54); g.add(eye);
    g.add(segmentBetween([side * 0.17, 1.48, -0.35], [side * 0.34, 1.78, -0.48], 0.105, dark, 5));
    g.add(segmentBetween([side * 0.34, 0.82, -0.12], [side * 0.62, 0.58, -0.42], 0.09, dark));
    g.add(segmentBetween([side * 0.62, 0.58, -0.42], [side * 0.72, 0.34, -0.62], 0.065, shell));
    g.add(segmentBetween([side * 0.27, 0.52, 0.08], [side * 0.31, 0.16, -0.02], 0.11, dark));
  }
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 5), glow);
  crest.position.set(0, 1.68, -0.22); crest.rotation.x = -0.3; g.add(crest);
  return g;
}

function makeStoneGuardian(accent) {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x62556d, roughness: 0.92 });
  const edge = new THREE.MeshStandardMaterial({ color: 0x9a8068, roughness: 0.76 });
  const glow = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.9, roughness: 0.22 });
  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), stone);
  torso.position.y = 1.12; torso.scale.set(1.05, 1.12, 0.78); torso.castShadow = true; g.add(torso);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.58, 0.18), edge);
  chest.position.set(0, 1.18, -0.58); chest.rotation.x = -0.12; chest.castShadow = true; g.add(chest);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.5), stone);
  head.position.set(0, 1.94, -0.18); head.castShadow = true; g.add(head);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), glow);
    eye.position.set(side * 0.16, 1.98, -0.45); g.add(eye);
    const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), edge);
    shoulder.position.set(side * 0.78, 1.42, 0); shoulder.castShadow = true; g.add(shoulder);
    g.add(segmentBetween([side * 0.78, 1.32, 0], [side * 0.92, 0.68, -0.08], 0.22, stone, 6));
    g.add(segmentBetween([side * 0.38, 0.62, 0.02], [side * 0.42, 0.12, 0.12], 0.22, stone, 6));
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.045), glow);
    rune.position.set(side * 0.47, 1.2, -0.63); g.add(rune);
  }
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.48, 5), edge);
  crown.position.set(0, 2.35, -0.1); crown.rotation.z = Math.PI; g.add(crown);
  return g;
}

export class Enemy {
  constructor(type, x, z, scene) {
    const def = CONFIG.enemies[type];
    this.type = type; this.def = def;
    this.hp = def.hp; this.maxHp = def.hp;
    this.radius = def.radius;
    this.slowUntil = 0; this.slowFactor = 1;
    this.attackTimer = def.attackInterval;
    this.dead = false;
    this.tangentBias = (Math.random() < 0.5 ? 1 : -1);

    const g = type === 'brute' ? makeStoneGuardian(def.color) : makeRaider(def.color);
    g.name = type === 'brute' ? 'Ancient_Stone_Guardian' : 'Sand_Armor_Raider';
    const hpY = type === 'brute' ? 2.72 : 2.18;
    const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.105), new THREE.MeshBasicMaterial({ color: 0x21151c, depthWrite: false }));
    this.hpBar = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.105), new THREE.MeshBasicMaterial({ color: 0xff7259, depthWrite: false }));
    hpBg.position.y = this.hpBar.position.y = hpY;
    g.add(hpBg); g.add(this.hpBar);
    g.userData.hpBg = hpBg;

    g.position.set(x, 0, z);
    this.mesh = g;
    scene.add(g);
  }

  applySlow(factor, duration, now) {
    if (factor <= this.slowFactor && this.slowUntil > now) return;
    this.slowFactor = factor; this.slowUntil = now + duration;
  }

  hit(dmg) {
    if (this.dead) return false;
    this.hp -= dmg;
    if (this.hp <= 0) { this.dead = true; return true; }
    this.hpBar.scale.x = Math.max(0.02, this.hp / this.maxHp);
    return false;
  }

  update(dt, now, battle) {
    if (this.dead) return;
    const core = battle.corePos;
    const speed = this.def.speed * (now < this.slowUntil ? this.slowFactor : 1);
    const dx = core.x - this.mesh.position.x, dz = core.z - this.mesh.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist <= this.def.attackRange) {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.attackTimer = this.def.attackInterval;
        battle.damageCore(this.def.damage, this.mesh.position);
      }
      this.mesh.rotation.x = Math.sin(now * 10) * 0.12;
    } else {
      this.mesh.rotation.x = 0;
      _v.set(dx / dist, 0, dz / dist).multiplyScalar(speed * dt);
      this.mesh.position.x += _v.x;
      this.mesh.position.z += _v.z;
      this.mesh.rotation.y = Math.atan2(dx, dz);
      for (const o of battle.obstacles()) {
        const ox = this.mesh.position.x - o.x, oz = this.mesh.position.z - o.z;
        const d = Math.hypot(ox, oz), min = o.r + this.radius;
        if (d < min && d > 0.001) {
          const push = (min - d);
          const nx = ox / d, nz = oz / d;
          this.mesh.position.x += nx * push + -nz * this.tangentBias * push * 0.6;
          this.mesh.position.z += nz * push + nx * this.tangentBias * push * 0.6;
        }
      }
      const D = CONFIG.door;
      if (this.mesh.position.z < D.zNear && this.mesh.position.z > D.zFar && Math.abs(this.mesh.position.x) < D.halfWidth) {
        this.mesh.position.z = D.zNear;
      }
    }

    for (const e of battle.enemies) {
      if (e === this || e.dead) continue;
      const sx = this.mesh.position.x - e.mesh.position.x, sz = this.mesh.position.z - e.mesh.position.z;
      const d = Math.hypot(sx, sz), min = this.radius + e.radius;
      if (d < min && d > 0.001) {
        const push = (min - d) * 0.5;
        this.mesh.position.x += sx / d * push; this.mesh.position.z += sz / d * push;
      }
    }

    this.hpBar.quaternion.copy(battle.camera.quaternion);
    this.hpBar.quaternion.premultiply(this.mesh.quaternion.clone().invert());
  }

  dispose(scene) {
    this.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    scene.remove(this.mesh);
  }
}
