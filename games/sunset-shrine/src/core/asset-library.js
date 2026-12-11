// CC0 third-party model library. Assets are bundled locally; no runtime CDN dependency.
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { clone as cloneSkinned } from '../../utils/SkeletonUtils.js';

const SOURCES = {
  towerRapid: './assets/open/tower-watchtower.glb',
  towerFrost: './assets/open/tower-temple.glb',
  enemySpider: './assets/open/enemy-spider.glb',
  enemySlime: './assets/open/enemy-slime.glb',
  enemyOrc: './assets/open/enemy-orc.glb',
};

const cache = new Map();
let loading = null;

export function preloadGameAssets() {
  if (loading) return loading;
  const loader = new GLTFLoader();
  loading = Promise.all(Object.entries(SOURCES).map(async ([key, url]) => {
    const gltf = await loader.loadAsync(url);
    if (!gltf.scene || !gltf.scene.children.length) throw new Error('模型没有可渲染节点：' + key);
    cache.set(key, { scene: gltf.scene, animations: gltf.animations || [] });
    return key;
  })).then((keys) => keys).catch((error) => {
    loading = null;
    cache.clear();
    throw new Error('开源美术资产加载失败：' + error.message);
  });
  return loading;
}

export function cloneGameAsset(key) {
  const asset = cache.get(key);
  if (!asset) throw new Error('模型尚未预加载：' + key);
  return { scene: cloneSkinned(asset.scene), animations: asset.animations };
}

export function getLoadedAssetKeys() {
  return [...cache.keys()];
}
