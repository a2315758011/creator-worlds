// 场景底座：渲染器、天穹、光照、材质资产与浑天仪装饰
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';

export function createWorld(appEl) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  appEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xb96a43, 0.0062);

  // ---- 落日天穹 ----
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { sunDir: { value: new THREE.Vector3(-0.55, 0.16, -0.82).normalize() } },
      vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vDir; uniform vec3 sunDir;
        void main(){
          float h = vDir.y;
          vec3 top = vec3(0.105,0.065,0.20);
          vec3 mid = vec3(0.62,0.25,0.22);
          vec3 hor = vec3(0.98,0.59,0.31);
          vec3 c = mix(hor, mid, smoothstep(0.0,0.2,h));
          c = mix(c, top, smoothstep(0.16,0.62,h));
          float s = max(dot(normalize(vDir), sunDir), 0.0);
          c += vec3(1.0,0.76,0.48) * pow(s, 220.0) * 1.75;
          c += vec3(1.0,0.48,0.22) * pow(s, 7.0) * 0.38;
          float haze = exp(-abs(h + 0.015) * 18.0);
          c += vec3(0.30,0.12,0.20) * haze * 0.12;
          if (h < 0.0) c = mix(c, vec3(0.30,0.18,0.16), smoothstep(0.0,-0.12,h));
          gl_FragColor = vec4(c, 1.0);
        }`
    })
  );
  scene.add(sky);

  // ---- 电影感低角度暖阳 + 冷色轮廓补光 ----
  const sun = new THREE.DirectionalLight(0xffc078, 3.8);
  sun.position.set(-34, 13, -42);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -45; sun.shadow.camera.right = 45;
  sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45;
  sun.shadow.camera.far = 140;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0x8b72bd, 0xb77a4c, 0.92));
  const rim = new THREE.DirectionalLight(0x8294ff, 1.05);
  rim.position.set(24, 18, 20);
  scene.add(rim);

  const world = { renderer, scene, sun, orrery: null, loaded: false, art: null };

  // ---- 原创 SVG 材质：无外部请求，加载失败时保留 GLB 原材质 ----
  const textureLoader = new THREE.TextureLoader();
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const tiledTexture = (url, repeatX, repeatY, color = true) => {
    const texture = textureLoader.load(url);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = Math.min(8, maxAnisotropy);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const sandstoneMap = tiledTexture('./assets/art/sandstone-albedo.svg', 2.2, 2.2);
  const sandstoneBump = tiledTexture('./assets/art/sandstone-bump.svg', 2.2, 2.2, false);
  const sandMap = tiledTexture('./assets/art/sandstone-albedo.svg', 5.5, 5.5);
  const bronzeMap = tiledTexture('./assets/art/bronze-albedo.svg', 2.0, 2.0);
  const sigilMap = textureLoader.load('./assets/art/orrery-sigil.svg');
  sigilMap.colorSpace = THREE.SRGBColorSpace;
  sigilMap.anisotropy = Math.min(8, maxAnisotropy);

  // ---- 资产加载与材质升级 ----
  world.load = () => new Promise((resolve, reject) => {
    new GLTFLoader().load('./assets/sunset-shrine.glb', (g) => {
      const root = g.scene;
      const materialCache = new Map();
      let meshCount = 0;
      root.traverse((o) => {
        if (!o.isMesh) return;
        meshCount++;
        o.castShadow = true;
        o.receiveShadow = true;
        const applyMaterial = (source) => {
          if (!source) return source;
          if (materialCache.has(source.uuid)) return materialCache.get(source.uuid);
          const m = source.clone();
          if (m.name === 'Mat_Sandstone') {
            m.map = sandstoneMap;
            m.bumpMap = sandstoneBump;
            m.bumpScale = 0.035;
            m.color.set('#fff5e5');
            m.roughness = 0.78;
          } else if (m.name === 'Mat_Sand') {
            m.map = sandMap;
            m.bumpMap = sandstoneBump;
            m.bumpScale = 0.018;
            m.color.set('#fff0d7');
            m.roughness = 0.88;
          } else if (m.name === 'Mat_Bronze') {
            m.map = bronzeMap;
            m.color.set('#fff0c9');
            m.metalness = 0.9;
            m.roughness = 0.27;
            m.emissive = new THREE.Color(0x241006);
            m.emissiveIntensity = 0.12;
          } else if (m.name === 'Mat_Frond') {
            m.color.set('#8eaa55');
            m.roughness = 0.82;
          } else if (m.name === 'Mat_PalmTrunk') {
            m.color.set('#a16e48');
            m.roughness = 0.9;
          }
          materialCache.set(source.uuid, m);
          return m;
        };
        o.material = Array.isArray(o.material) ? o.material.map(applyMaterial) : applyMaterial(o.material);
      });
      scene.add(root);
      world.orrery = root.getObjectByName('Orrery_Assembly');

      // 浑天仪基座上的天文刻度：透明 SVG 发光符文 + 手工金属刻线
      const sigil = new THREE.Mesh(
        new THREE.PlaneGeometry(2.12, 2.12),
        new THREE.MeshBasicMaterial({
          map: sigilMap, transparent: true, opacity: 0.72,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        })
      );
      sigil.name = 'Orrery_Celestial_Sigil';
      sigil.rotation.x = -Math.PI / 2;
      sigil.position.set(0, 1.072, 0);
      scene.add(sigil);

      const trim = new THREE.Group();
      trim.name = 'Orrery_Gold_Graduations';
      const gold = new THREE.MeshStandardMaterial({
        color: 0xd7a64f, metalness: 0.92, roughness: 0.24,
        emissive: 0x3b2108, emissiveIntensity: 0.16
      });
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.018, 8, 128), gold);
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 1.083;
      trim.add(outerRing);
      for (let i = 0; i < 48; i++) {
        const a = i / 48 * Math.PI * 2;
        const major = i % 4 === 0;
        const tick = new THREE.Mesh(
          new THREE.BoxGeometry(major ? 0.035 : 0.018, 0.012, major ? 0.13 : 0.075),
          gold
        );
        tick.position.set(Math.sin(a) * 1.34, 1.09, Math.cos(a) * 1.34);
        tick.rotation.y = a;
        trim.add(tick);
      }
      scene.add(trim);

      const coreLight = new THREE.PointLight(0x5edfff, 2.4, 10, 2);
      coreLight.position.set(0, 2.5, 0);
      scene.add(coreLight);
      world.art = { meshCount, materialsUpgraded: materialCache.size, sigil, trim, coreLight };
      world.loaded = true;
      resolve(world);
    }, undefined, reject);
  });

  return world;
}
