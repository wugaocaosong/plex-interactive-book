<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { graphStations } from './concept-activities';
import { createGraphWorld } from './graph-world';

const props = defineProps<{
  edges: [number, number][];
  selected?: number;
  changed?: { from: number; to: number; connected: boolean };
}>();
const emit = defineEmits<{ select: [number]; unavailable: [] }>();
const viewport = ref<HTMLElement>();
const labels = ref<{ left: string; top: string }[]>([]);
const phase = ref<'preparing' | 'lowering' | 'rising' | 'ready'>('preparing');
const stationPositions = graphStations.map(({ x, y }, i) =>
  new THREE.Vector3((x - 140) / 31, 0.36 + (i % 3) * 0.14, (y - 105) / 31)
);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
const scene = new THREE.Scene();
const routes = new THREE.Group();
const stations: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>[] = [];
const resources: { dispose(): void }[] = [];
let renderer: THREE.WebGLRenderer | undefined;
let controls: OrbitControls | undefined;
let observer: ResizeObserver | undefined;
let drawFrame = 0;
let loweringTimer: ReturnType<typeof setTimeout> | undefined;
let world: ReturnType<typeof createGraphWorld> | undefined;
let compactLayout: boolean | undefined;
let book: HTMLElement | null = null;
let initialPolar = 0;
let initialDistance = 0;

function draw() {
  if (!renderer) return;
  renderer.render(scene, camera);
  if (book && controls && initialDistance) {
    book.style.setProperty('--graph-book-pitch', `${56 + THREE.MathUtils.radToDeg(controls.getPolarAngle() - initialPolar)}deg`);
    book.style.setProperty('--graph-book-yaw', `${-controls.getAzimuthalAngle()}rad`);
    book.style.setProperty('--graph-book-zoom', String(0.8 * initialDistance / controls.getDistance()));
  }
  labels.value = stationPositions.map(position => {
    const point = position.clone().add(new THREE.Vector3(0, 0.28, 0));
    world?.exhibits.localToWorld(point);
    point.project(camera);
    return { left: `${(point.x + 1) * 50}%`, top: `${(1 - point.y) * 50}%` };
  });
}

function scheduleDraw() {
  if (drawFrame) return;
  drawFrame = requestAnimationFrame(() => {
    drawFrame = 0;
    draw();
  });
}

function updateRoutes() {
  if (!renderer) return;
  for (const child of [...routes.children]) {
    const route = child as THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
    route.geometry.dispose();
    route.material.dispose();
    routes.remove(route);
  }
  for (const [from, to] of props.edges) {
    const start = stationPositions[from], end = stationPositions[to];
    const direction = end.clone().sub(start);
    const highlighted = props.changed?.from === from && props.changed?.to === to;
    const material = new THREE.MeshStandardMaterial({
      color: highlighted ? 0xffd284 : 0x64bec2,
      emissive: highlighted ? 0x926316 : 0x245b64,
    });
    const route = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, direction.length(), 8), material);
    route.position.copy(start).lerp(end, 0.5);
    route.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    routes.add(route);
  }
  world?.updateBoards(props.edges, props.changed);
  scheduleDraw();
}

function updateSelection() {
  stations.forEach(({ material }, index) => {
    material.color.setHex(props.selected === index ? 0xe6ae57 : 0x43979c);
    material.emissive.setHex(props.selected === index ? 0x805017 : 0x123239);
  });
  scheduleDraw();
}

watch(() => [props.edges, props.changed], updateRoutes, { deep: true });
watch(() => props.selected, updateSelection);
function useFlatMap() { emit('unavailable'); }

function finishLowering(event: AnimationEvent) {
  if (event.target === book && event.animationName === 'graph-book-lower') startScene();
}

function startScene() {
  if (phase.value !== 'lowering') return;
  clearTimeout(loweringTimer);
  book?.removeEventListener('animationend', finishLowering);
  const host = viewport.value!;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    useFlatMap();
    return;
  }
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.addEventListener('webglcontextlost', useFlatMap);
  host.prepend(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  scene.add(new THREE.HemisphereLight(0xe5f8ff, 0x10222e, 2.3));
  const light = new THREE.DirectionalLight(0xc3ffff, 2.5);
  light.position.set(-3, 6, 3);
  scene.add(light);
  world = createGraphWorld(scene);
  world.exhibits.add(routes);
  const geometry = new THREE.CylinderGeometry(0.33, 0.48, 0.48, 8);
  resources.push(geometry);
  for (const position of stationPositions) {
    const material = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.28 });
    const station = new THREE.Mesh(geometry, material);
    station.position.copy(position);
    stations.push(station);
    resources.push(material);
    world.exhibits.add(station);
  }

  controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 12;
  controls.maxDistance = 42;
  controls.minAzimuthAngle = -0.62;
  controls.maxAzimuthAngle = 0.64;
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = 1.22;
  controls.addEventListener('change', scheduleDraw);
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height || !renderer || !controls) return;
    camera.aspect = width / height;
    const compact = camera.aspect < 1;
    if (compact !== compactLayout) {
      compactLayout = compact;
      world?.placeBoards(compact);
      controls.target.set(0, 1.32, -0.7);
      camera.position.set(0, compact ? 10.2 : 8.8, compact ? 22.5 : 13.2);
      controls.minDistance = compact ? 19 : 12;
      controls.update();
      controls.saveState();
      initialPolar = controls.getPolarAngle();
      initialDistance = controls.getDistance();
    }
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    scheduleDraw();
  };
  observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  updateRoutes();
  updateSelection();
  phase.value = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'ready' : 'rising';
}

onMounted(() => {
  book = document.querySelector('.book-holder');
  phase.value = 'lowering';
  if (!book || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    startScene();
    return;
  }
  book.addEventListener('animationend', finishLowering);
  loweringTimer = setTimeout(startScene, 1800);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(drawFrame);
  clearTimeout(loweringTimer);
  book?.removeEventListener('animationend', finishLowering);
  book?.style.removeProperty('--graph-book-pitch');
  book?.style.removeProperty('--graph-book-yaw');
  book?.style.removeProperty('--graph-book-zoom');
  observer?.disconnect();
  controls?.dispose();
  renderer?.domElement.removeEventListener('webglcontextlost', useFlatMap);
  for (const child of routes.children) {
    const route = child as THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
    route.geometry.dispose();
    route.material.dispose();
  }
  resources.forEach(resource => resource.dispose());
  world?.dispose();
  world = undefined;
  renderer?.dispose();
});
</script>

<template>
  <div class="graph-orbit">
    <div ref="viewport" class="graph-orbit-viewport" :data-phase="phase" aria-label="立体航线图"
      @animationend.self="phase === 'rising' && (phase = 'ready')">
      <button v-for="(label, index) in labels" v-show="phase === 'ready'" :key="index" type="button"
        class="graph-orbit-station" :style="label"
        :aria-label="'驿站 ' + graphStations[index].name" :aria-pressed="selected === index"
        @click="emit('select', index)">{{ graphStations[index].name }}</button>
    </div>
    <div v-show="phase === 'ready'" class="graph-orbit-controls">
      <span>拖动旋转 · 滚轮或双指缩放</span>
      <button type="button" @click="controls?.reset()">视角回正</button>
    </div>
  </div>
</template>

<style>
.graph-orbit-viewport{position:absolute;inset:0;overflow:hidden;user-select:none}
.graph-orbit-viewport:is([data-phase="preparing"],[data-phase="lowering"]) canvas{visibility:hidden}
.graph-orbit-viewport[data-phase="rising"]{animation:graph-exhibits-rise .32s ease-out both}
@keyframes graph-exhibits-rise{from{opacity:0;transform:translateY(45px)}to{opacity:1;transform:translateY(0)}}
.graph-orbit-viewport:not([data-phase="ready"]) canvas{pointer-events:none}
.graph-orbit-viewport canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
.graph-orbit-viewport canvas:active{cursor:grabbing}
.concept-playground .graph-orbit-station{position:absolute;transform:translate(-50%,-50%);min-width:30px;min-height:30px;margin:0;padding:0;border-radius:50%;font-weight:700;font-size:13px;background:#15404e;border-color:#97d3cd}
.graph-orbit-controls{position:absolute;z-index:2;bottom:max(85px,calc(env(safe-area-inset-bottom) + 68px));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:6px 10px 6px 14px;background:#0b2636e8;border:1px solid #4e808a;border-radius:24px;font-size:12px;color:#e2f7f8;white-space:nowrap}
.concept-playground .graph-orbit-controls button{min-height:32px;padding:3px 8px;margin:0;white-space:nowrap}
</style>
