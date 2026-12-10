import * as THREE from 'three';

const TAKE_KEY = 'conf-room-director-take-v1';
const SAMPLE_STEP = 1 / 12;

export function createDirectorRecorder({ scene, camera, renderer, onPlayStart, onPlayEnd, onCameraMode }) {
  const clay = new THREE.MeshStandardMaterial({ color: 0xe7e9ec, roughness: 0.92 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x68717c, roughness: 0.86 });
  const actor = new THREE.Group();
  actor.name = '导演工作台人物';
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.48, 4, 10), clay);
  torso.position.y = 1.08;
  torso.castShadow = true;
  actor.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), clay);
  head.position.y = 1.58;
  head.castShadow = true;
  actor.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 12), clay);
  neck.position.y = 1.39;
  actor.add(neck);
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.27, 1.25, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.29, 3, 8), clay);
    upper.position.y = -0.2;
    upper.castShadow = true;
    pivot.add(upper);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), clay);
    hand.position.y = -0.42;
    pivot.add(hand);
    actor.add(pivot);
    arms.push(pivot);
  }
  const legs = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.105, 0.78, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 3, 8), dark);
    leg.position.y = -0.23;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.25), dark);
    shoe.position.set(0, -0.45, -0.055);
    shoe.castShadow = true;
    pivot.add(shoe);
    actor.add(pivot);
    legs.push(pivot);
  }
  scene.add(actor);
  if (innerWidth / innerHeight < 0.8) actor.scale.setScalar(0.78);
  actor.position.set(0.15, 0, 3.0);

  let target = null;
  let walking = false;
  let walkPhase = 0;
  let actorMode = false;
  let recording = false;
  let playing = false;
  let elapsed = 0;
  let playbackTime = 0;
  let playbackStartedAt = 0;
  let sampleAccumulator = 0;
  let take = loadTake();

  const panel = document.createElement('section');
  panel.id = 'directorBar';
  panel.innerHTML = `
    <div class="director-top">
      <span class="director-title">🎬 导演试玩</span>
      <span id="directorStatus" class="director-status">先移动人物，再录制镜头</span>
    </div>
    <div class="director-actions">
      <button type="button" id="actorModeBtn" class="director-secondary">人物走位</button>
      <button type="button" id="cameraModeBtn" class="director-secondary">镜头控制</button>
      <button type="button" id="recordBtn" class="director-record">● 开始录制</button>
      <button type="button" id="playBtn" class="director-primary">▶ 播放预览</button>
    </div>
  `;
  const style = document.createElement('style');
  style.textContent = `
    #directorBar{position:fixed;z-index:11;left:50%;top:16px;transform:translateX(-50%);width:min(590px,calc(100vw - 300px));min-width:390px;padding:11px 13px;border:1px solid rgba(255,255,255,.82);border-radius:18px;background:rgba(250,251,253,.9);backdrop-filter:blur(24px) saturate(1.4);box-shadow:0 12px 36px rgba(20,29,42,.18);color:#20242b;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
    #directorBar .director-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
    #directorBar .director-title{font-size:12px;font-weight:800;white-space:nowrap}
    #directorBar .director-status{font-size:11px;color:#667080;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #directorBar .director-actions{display:flex;gap:7px}
    #directorBar button{flex:1;min-width:0;padding:10px 9px;border:1px solid rgba(34,43,55,.1);border-radius:11px;background:#fff;color:#303946;font-size:12px;font-weight:750;cursor:pointer;white-space:nowrap}
    #directorBar button:active{transform:scale(.97)}
    #directorBar .director-record{background:#fff0ef;color:#b42318;border-color:#ffd2cf}
    #directorBar .director-record.is-recording{background:#b42318;color:#fff;border-color:#b42318;animation:directorPulse 1.1s infinite}
    #directorBar .director-primary{background:#202833;color:#fff;border-color:#202833}
    #directorBar .is-active{background:#e8f1ff!important;color:#0969da!important;border-color:#b7d4ff!important}
    @keyframes directorPulse{50%{box-shadow:0 0 0 4px rgba(180,35,24,.12)}}
    @media(max-width:700px){#directorBar{top:64px;bottom:auto;left:50%;width:calc(100vw - 24px);min-width:0;padding:9px;border-radius:15px}#resPanel{top:160px!important}#hint{bottom:132px!important}#directorBar .director-title{font-size:11px}#directorBar .director-status{font-size:10px}#directorBar button{padding:11px 4px;font-size:11px}}
    @media(max-width:390px){#directorBar .director-actions{gap:4px}#directorBar button{font-size:10px;padding:10px 2px}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(panel);

  const statusEl = panel.querySelector('#directorStatus');
  const actorModeBtn = panel.querySelector('#actorModeBtn');
  const cameraModeBtn = panel.querySelector('#cameraModeBtn');
  cameraModeBtn.classList.add('is-active');
  const recordBtn = panel.querySelector('#recordBtn');
  const playBtn = panel.querySelector('#playBtn');

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function loadTake() {
    try {
      const value = JSON.parse(localStorage.getItem(TAKE_KEY) || 'null');
      if (value && value.version === 1 && Array.isArray(value.frames) && value.frames.length >= 2) return value;
    } catch {}
    return null;
  }

  function saveTake() {
    if (!take || take.frames.length < 2) return;
    try { localStorage.setItem(TAKE_KEY, JSON.stringify(take)); }
    catch { setStatus('浏览器存储空间不足，当前录制未能保存'); }
  }

  function capture(time) {
    take.frames.push({
      t: time,
      camera: {
        p: [camera.position.x, camera.position.y, camera.position.z],
        q: [camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w],
        fov: camera.fov
      },
      actor: {
        p: [actor.position.x, actor.position.y, actor.position.z],
        yaw: actor.rotation.y,
        phase: walkPhase,
        walking
      }
    });
  }

  function updatePose() {
    const swing = walking ? Math.sin(walkPhase) * 0.58 : 0;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    arms[0].rotation.x = -swing * 0.62;
    arms[1].rotation.x = swing * 0.62;
    torso.position.y = 1.08 + (walking ? Math.abs(Math.sin(walkPhase * 2)) * 0.025 : 0);
    head.position.y = 1.58 + (walking ? Math.abs(Math.sin(walkPhase * 2)) * 0.025 : 0);
  }

  function setActorTarget(point) {
    target = new THREE.Vector3(point.x, 0, point.z);
    walking = actor.position.distanceTo(target) > 0.08;
    if (walking) {
      const dx = target.x - actor.position.x;
      const dz = target.z - actor.position.z;
      actor.rotation.y = Math.atan2(-dx, -dz);
      setStatus('人物正在走向目标…');
    } else {
      target = null;
      setStatus('人物已到达，点击其他位置继续');
    }
  }

  function setActorMode(enabled) {
    actorMode = !!enabled;
    actorModeBtn.classList.toggle('is-active', actorMode);
    actorModeBtn.textContent = actorMode ? '结束走位' : '人物走位';
    cameraModeBtn.classList.toggle('is-active', !actorMode);
    if (actorMode) {
      document.exitPointerLock?.();
      setStatus('点击地面，人物就会走到那里');
    } else {
      onCameraMode?.();
      setStatus(recording ? '正在录制：用 WASD 和鼠标移动镜头' : '镜头控制：点击画面后用 WASD 和鼠标');
    }
  }

  function startRecording() {
    if (playing) stopPlayback();
    setActorMode(false);
    take = { version: 1, createdAt: new Date().toISOString(), duration: 0, frames: [] };
    elapsed = 0;
    sampleAccumulator = 0;
    capture(0);
    recording = true;
    recordBtn.classList.add('is-recording');
    recordBtn.textContent = '■ 结束录制';
    updateButtons();
    setStatus('录制中：移动镜头，也可以随时切换人物走位');
  }

  function stopRecording() {
    if (!recording) return;
    capture(elapsed);
    recording = false;
    take.duration = elapsed;
    recordBtn.classList.remove('is-recording');
    recordBtn.textContent = '● 重新录制';
    saveTake();
    updateButtons();
    setStatus(`已保存 ${take.frames.length} 个动作画面 · 可以播放`);
  }

  function stopPlayback() {
    playing = false;
    target = null;
    onPlayEnd?.();
    updateButtons();
    setStatus('已停止播放');
  }

  function startPlayback() {
    if (!take || take.frames.length < 2) {
      setStatus('先录制一段镜头和人物动作');
      return;
    }
    stopRecording();
    setActorMode(false);
    target = null;
    onPlayStart?.();
    playing = true;
    playbackTime = 0;
    playbackStartedAt = performance.now();
    applyPlayback(0);
    setStatus('正在播放：镜头和人物同步重现');
    updateButtons();
  }

  function updateButtons() {
    playBtn.disabled = recording || !take || take.frames.length < 2;
    playBtn.style.opacity = playBtn.disabled ? '.5' : '1';
    playBtn.textContent = playing ? '■ 停止播放' : '▶ 播放预览';
    actorModeBtn.disabled = playing;
    cameraModeBtn.disabled = playing;
  }

  function samplePlayback(time) {
    const frames = take.frames;
    if (time >= take.duration) return frames[frames.length - 1];
    let lo = 0, hi = frames.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (frames[mid].t <= time) lo = mid;
      else hi = mid;
    }
    const a = frames[lo], b = frames[hi];
    const span = Math.max(0.0001, b.t - a.t);
    const t = THREE.MathUtils.clamp((time - a.t) / span, 0, 1);
    return { a, b, t };
  }

  function applyPlayback(time) {
    const sample = samplePlayback(time);
    if (!sample.a) {
      const f = sample;
      camera.position.set(...f.camera.p);
      camera.quaternion.set(...f.camera.q);
      camera.fov = f.camera.fov;
      actor.position.set(...f.actor.p);
      actor.rotation.y = f.actor.yaw;
      walkPhase = f.actor.phase;
      walking = f.actor.walking;
    } else {
      const { a, b, t } = sample;
      camera.position.fromArray(a.camera.p).lerp(new THREE.Vector3(...b.camera.p), t);
      const qa = new THREE.Quaternion(...a.camera.q);
      const qb = new THREE.Quaternion(...b.camera.q);
      camera.quaternion.copy(qa.slerp(qb, t));
      camera.fov = THREE.MathUtils.lerp(a.camera.fov, b.camera.fov, t);
      actor.position.fromArray(a.actor.p).lerp(new THREE.Vector3(...b.actor.p), t);
      let delta = THREE.MathUtils.euclideanModulo(b.actor.yaw - a.actor.yaw + Math.PI, Math.PI * 2) - Math.PI;
      actor.rotation.y = a.actor.yaw + delta * t;
      walkPhase = THREE.MathUtils.lerp(a.actor.phase, b.actor.phase, t);
      walking = t < 0.5 ? a.actor.walking : b.actor.walking;
    }
    camera.updateProjectionMatrix();
    updatePose();
  }

  const raycaster = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  renderer.domElement.addEventListener('pointerdown', event => {
    if (!actorMode || event.button !== 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const rect = renderer.domElement.getBoundingClientRect();
    const point = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(point, camera);
    const hit = raycaster.ray.intersectPlane(ground, new THREE.Vector3());
    if (hit) {
      hit.x = THREE.MathUtils.clamp(hit.x, -8, 8);
      hit.z = THREE.MathUtils.clamp(hit.z, -8, 8);
      setActorTarget(hit);
    } else {
      setStatus('点一下能看到的地面位置');
    }
  }, true);

  actorModeBtn.addEventListener('click', () => setActorMode(!actorMode));
  cameraModeBtn.addEventListener('click', () => setActorMode(false));
  recordBtn.addEventListener('click', () => recording ? stopRecording() : startRecording());
  playBtn.addEventListener('click', () => playing ? stopPlayback() : startPlayback());

  if (take) setStatus(`已恢复上次录制 · ${take.frames.length} 个画面`);
  updateButtons();

  function update(dt) {
    if (playing) {
      playbackTime = (performance.now() - playbackStartedAt) / 1000;
      applyPlayback(Math.min(playbackTime, take.duration));
      if (playbackTime >= take.duration) {
        playing = false;
        onPlayEnd?.();
        updateButtons();
        setStatus('播放结束 · 可以重新录制或继续编辑');
      }
      return;
    }

    if (walking && target) {
      const dx = target.x - actor.position.x;
      const dz = target.z - actor.position.z;
      const distance = Math.hypot(dx, dz);
      const step = Math.min(distance, 1.45 * dt);
      if (distance > 0.001) {
        actor.position.x += dx / distance * step;
        actor.position.z += dz / distance * step;
        walkPhase += dt * 9.5;
      }
      if (distance <= 0.06 || step >= distance) {
        actor.position.x = target.x;
        actor.position.z = target.z;
        target = null;
        walking = false;
        setStatus(actorMode ? '人物已到达，点击其他位置继续' : '人物已到达');
      }
      updatePose();
    } else {
      updatePose();
    }

    if (recording) {
      elapsed += dt;
      sampleAccumulator += dt;
      if (sampleAccumulator >= SAMPLE_STEP) {
        sampleAccumulator %= SAMPLE_STEP;
        capture(elapsed);
      }
    }
  }

  return {
    update,
    get isPlaying() { return playing; },
    get actorMode() { return actorMode; },
    get recording() { return recording; },
    get take() { return take; },
    setActorMode,
    get actor() { return actor; }
  };
}
