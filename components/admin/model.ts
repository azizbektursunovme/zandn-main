import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bounds } from '@/lib/cutout';
import { extension, pen, surface } from './raster';
import type { Turn } from './turn';

/** For files that bring no colour of their own. */
const GREY = 0xb9b2ab;

/** Opens a 3D file with everything it refers to: textures and parts are found by name among the chosen files. */
async function load(main: File, files: File[]): Promise<THREE.Object3D> {
  const urls = new Map(files.map((f) => [f.name.toLowerCase(), URL.createObjectURL(f)]));
  const own = new Set(urls.values());
  const manager = new THREE.LoadingManager();
  // Textures go on loading after the model itself is there.
  let late = () => {};
  const settled = new Promise<void>((done) => { late = done; });
  let busy = 0;
  const [start, end] = [manager.itemStart.bind(manager), manager.itemEnd.bind(manager)];
  let opened = false;
  manager.itemStart = (u) => { busy++; start(u); };
  manager.itemEnd = (u) => { busy--; end(u); if (opened && !busy) late(); };
  manager.setURLModifier((url) => {
    if (own.has(url) || url.startsWith('data:')) return url;
    let name = url.split(/[?#]/)[0].split(/[\\/]/).pop() ?? '';
    try { name = decodeURIComponent(name); } catch { /* as it is */ }
    return urls.get(name.toLowerCase()) ?? url;
  });
  const url = urls.get(main.name.toLowerCase())!;
  const grey = (g: THREE.BufferGeometry) => {
    if (!g.attributes.normal) g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: g.attributes.color ? 0xffffff : GREY, vertexColors: !!g.attributes.color, roughness: 0.85 }));
  };
  const standing = (o: THREE.Object3D) => { o.rotation.x = -Math.PI / 2; return new THREE.Group().add(o); };
  const open = async (): Promise<THREE.Object3D> => {
    switch (extension(main.name)) {
      case 'glb': case 'gltf': {
        const [{ GLTFLoader }, { DRACOLoader }, { MeshoptDecoder }] = await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/loaders/DRACOLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js')]);
        const draco = new DRACOLoader();
        const loader = new GLTFLoader(manager).setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
        const { KTX2Loader } = await import('three/examples/jsm/loaders/KTX2Loader.js');
        const probe = new THREE.WebGLRenderer();
        const ktx = new KTX2Loader(manager).detectSupport(probe);
        probe.dispose();
        try { return (await loader.setKTX2Loader(ktx).loadAsync(url)).scene; } finally { draco.dispose(); ktx.dispose(); }
      }
      case 'fbx': return new (await import('three/examples/jsm/loaders/FBXLoader.js')).FBXLoader(manager).loadAsync(url);
      case 'usdz': case 'usd': case 'usda': case 'usdc': return new (await import('three/examples/jsm/loaders/USDLoader.js')).USDLoader(manager).loadAsync(url) as Promise<THREE.Object3D>;
      case 'dae': { const c = await new (await import('three/examples/jsm/loaders/ColladaLoader.js')).ColladaLoader(manager).loadAsync(url); if (!c) throw new Error('empty'); return c.scene; }
      case '3mf': return standing(await new (await import('three/examples/jsm/loaders/3MFLoader.js')).ThreeMFLoader(manager).loadAsync(url));
      case '3ds': return standing(await new (await import('three/examples/jsm/loaders/TDSLoader.js')).TDSLoader(manager).loadAsync(url));
      case 'stl': return standing(grey(await new (await import('three/examples/jsm/loaders/STLLoader.js')).STLLoader(manager).loadAsync(url)));
      case 'ply': return grey(await new (await import('three/examples/jsm/loaders/PLYLoader.js')).PLYLoader(manager).loadAsync(url));
      default: {
        const loader = new (await import('three/examples/jsm/loaders/OBJLoader.js')).OBJLoader(manager);
        const paint = files.find((f) => extension(f.name) === 'mtl');
        if (paint) {
          const materials = await new (await import('three/examples/jsm/loaders/MTLLoader.js')).MTLLoader(manager).loadAsync(urls.get(paint.name.toLowerCase())!);
          materials.preload();
          loader.setMaterials(materials);
        }
        return loader.loadAsync(url);
      }
    }
  };
  try {
    const object = await open();
    opened = true;
    if (busy) await Promise.race([settled, new Promise((r) => setTimeout(r, 20_000))]);
    return object;
  } finally { setTimeout(() => own.forEach((u) => URL.revokeObjectURL(u)), 1000); }
}

export type ModelTurn = Turn & { /** Quarter turns of a model that was saved lying down. */ tip: (axis: 'x' | 'z') => void; /** From how high it is seen, in degrees. */ height: (degrees: number) => void; plain: boolean };

/** The model under the shop's light, seen through a long lens and framed so that a whole turn just fits. */
export async function openModel(main: File, files: File[], count = 36): Promise<ModelTurn> {
  let object: THREE.Object3D;
  try { object = await load(main, files); } catch (error) {
    console.error('Model not opened:', error);
    throw new Error(extension(main.name) === 'gltf' ? 'Model ochilmadi. GLTF yonidagi .bin va rasm fayllarini ham birga tanlang yoki GLB qilib saqlang.' : 'Bu 3D faylni ochib bo‘lmadi. Uni GLB qilib saqlab, qaytadan tanlang.');
  }
  let plain = true;
  const lights: THREE.Object3D[] = [];
  object.traverse((o) => {
    if ((o as THREE.Light).isLight) lights.push(o);
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const m of [mesh.material].flat() as THREE.MeshStandardMaterial[]) {
      m.side = THREE.DoubleSide;
      // Bare white, as files without a material open, shows no folds.
      if (!m.map && !m.vertexColors && m.color?.getHex() === 0xffffff) m.color.set(GREY);
      else if (m.map || m.vertexColors || (m.color && m.color.getHex() !== GREY && m.color.getHSL({ h: 0, s: 0, l: 0 }).s > 0.08)) plain = false;
    }
  });
  lights.forEach((l) => l.removeFromParent());

  const lean = new THREE.Group().add(object);
  const pivot = new THREE.Group().add(lean);
  const scene = new THREE.Scene().add(pivot);
  let gl: THREE.WebGLRenderer;
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { throw new Error('Bu brauzer 3D ko‘rsata olmaydi. Chrome yoki Safari’ning yangi versiyasida ochib ko‘ring.'); }
  gl.toneMapping = THREE.NeutralToneMapping;
  const mist = new THREE.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  const light = mist.fromScene(room, 0.04);
  scene.environment = light.texture;
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight(0xfff1e2, 1.35);
  key.position.set(-2.2, 3, 3.2);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(16, 1, 0.01, 100);
  let up = 6;
  let box = { x: 0, y: 0, w: 1, h: 1 };
  const shot = (angle: number, w: number, h: number) => { pivot.rotation.y = angle; gl.setSize(w, h, false); gl.render(scene, camera); return gl.domElement; };
  /** Stands it upright on the axis, one unit large, and finds the frame of the whole turn. */
  const settle = () => {
    lean.position.set(0, 0, 0);
    lean.scale.setScalar(1);
    pivot.rotation.y = 0;
    pivot.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(lean, true);
    if (size.isEmpty() || !Number.isFinite(size.min.x)) throw new Error('Bu faylda 3D shakl topilmadi.');
    const middle = size.getCenter(new THREE.Vector3());
    const scale = 2 / size.getSize(new THREE.Vector3()).length();
    lean.scale.setScalar(scale);
    lean.position.copy(middle).multiplyScalar(-scale);
    const a = (up * Math.PI) / 180;
    camera.position.set(0, Math.sin(a) * 7.6, Math.cos(a) * 7.6);
    camera.lookAt(0, 0, 0);
    camera.clearViewOffset();
    const S = 220;
    const c = surface(S, S);
    const ctx = pen(c);
    let [x0, y0, x1, y1] = [S, S, 0, 0];
    for (let i = 0; i < 18; i++) {
      ctx.clearRect(0, 0, S, S);
      ctx.drawImage(shot((i / 18) * 2 * Math.PI, S, S), 0, 0);
      const b = bounds({ data: ctx.getImageData(0, 0, S, S).data, w: S, h: S });
      if (b) [x0, y0, x1, y1] = [Math.min(x0, b.x), Math.min(y0, b.y), Math.max(x1, b.x + b.w), Math.max(y1, b.y + b.h)];
    }
    if (x1 <= x0) throw new Error('Bu faylda ko‘rinadigan 3D shakl topilmadi.');
    // As wide on both sides of the axis: the thing turns on the spot.
    const half = Math.min(S / 2, Math.max(S / 2 - x0, x1 - S / 2) + 4);
    box = { x: (S / 2 - half) / S, y: Math.max(0, y0 - 4) / S, w: (2 * half) / S, h: (Math.min(S, y1 + 4) - Math.max(0, y0 - 4)) / S };
    camera.setViewOffset(1, 1, box.x, box.y, box.w, box.h);
  };
  settle();

  const copy = (at: number, side: number) => {
    const scale = side / Math.max(box.w, box.h);
    const [w, h] = [Math.round(box.w * scale), Math.round(box.h * scale)];
    const c = surface(w, h);
    pen(c).drawImage(shot((at / count) * 2 * Math.PI, w, h), 0, 0);
    return c;
  };
  return {
    count, plain, smooth: true,
    look: (at) => copy(at, 760),
    frame: async (at, side) => copy(at, side),
    tip: (axis) => { lean.rotateOnWorldAxis(new THREE.Vector3(axis === 'x' ? 1 : 0, 0, axis === 'z' ? 1 : 0), Math.PI / 2); settle(); },
    height: (degrees) => { up = degrees; settle(); },
    close: () => {
      object.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of [m.material ?? []].flat()) { for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose(); x.dispose(); } });
      room.dispose();
      light.dispose();
      mist.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
