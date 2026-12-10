<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import * as THREE from 'three';

const canvas = ref<HTMLCanvasElement>();
let renderer: THREE.WebGLRenderer | undefined;
let observer: ResizeObserver | undefined;
let dragging = false;
let lastX = 0;
let lastY = 0;
let yaw = 0;
let pitch = .52;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
const deck = new THREE.Group();
scene.add(deck);
scene.add(new THREE.HemisphereLight(0xd9eef0, 0x0d1b25, 2.6));
const light = new THREE.DirectionalLight(0xfff3de, 2.1);
light.position.set(-4, 8, 5);
scene.add(light);
const floorMat = new THREE.MeshStandardMaterial({ color: 0x263b4a, metalness: .12, roughness: .82 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0x79949c, metalness: .4, roughness: .5 });
const markMat = new THREE.MeshStandardMaterial({ color: 0xc1d5d3, metalness: .18, roughness: .62 });
const cyan = new THREE.MeshStandardMaterial({ color: 0x54d3df, emissive: 0x25869b, emissiveIntensity: .55 });
const centerMat = new THREE.MeshStandardMaterial({ color: 0x122b3b, metalness: .35, roughness: .55 });
const platform = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.8, .28, 96), floorMat);
platform.position.y = -.2;
deck.add(platform);
const edge = new THREE.Mesh(new THREE.CylinderGeometry(4.75, 4.8, .13, 96, 1, true), rimMat);
edge.position.y = -.3;
deck.add(edge);
const rim = new THREE.Mesh(new THREE.TorusGeometry(4.47, .022, 8, 128), rimMat);
rim.rotation.x = Math.PI / 2;
rim.position.y = -.035;
deck.add(rim);
const inner = new THREE.Mesh(new THREE.TorusGeometry(3.72, .013, 6, 128), cyan);
inner.rotation.x = Math.PI / 2;
inner.position.y = -.04;
deck.add(inner);
const center = new THREE.Mesh(new THREE.CylinderGeometry(1.17, 1.22, .055, 64), centerMat);
center.position.y = -.005;
deck.add(center);
const centerRing = new THREE.Mesh(new THREE.TorusGeometry(.9, .018, 6, 96), rimMat);
centerRing.rotation.x = Math.PI / 2;
centerRing.position.y = .03;
deck.add(centerRing);
const centerDot = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .015, 32), cyan);
centerDot.position.y = .035;
deck.add(centerDot);
for (let i = 0; i < 7; i++) {
  const angle = 2 * Math.PI * i / 7;
  const marker = new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, .025, 16), markMat);
  marker.position.set(Math.cos(angle) * 4.12, -.025, Math.sin(angle) * 4.12);
  marker.rotation.y = -angle;
  deck.add(marker);
}
const counter = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 16), cyan);
counter.position.set(0, .13, 4.12);
deck.add(counter);
const astronauts: THREE.Group[] = [];
const countText = ref('');
const activePerson = ref(-1);
const promptPosition = ref({ left: '50%', top: '8%' });
const numberPositions = ref<{ left: string; top: string }[]>([]);
const exited = ref<number[]>([]);
const running = ref(false);
const finished = ref(false);
const alive = new Set(Array.from({ length: 7 }, (_, i) => i));
let cursor = 0, count = 0, countingTimer: ReturnType<typeof setTimeout> | undefined, exitFrame = 0;
const suitColors = [0x61c9c5, 0xf2a594, 0xf3cf73, 0xb7a1e2, 0x91cfad, 0x92bce9, 0xe9b092];
const hairColors = [0x46332d, 0x633f36, 0x8b5c3c, 0x453342, 0x363b3e, 0x514039, 0x624431];
function makeAstronaut(index: number) {
  const figure = new THREE.Group();
  const suit = new THREE.MeshStandardMaterial({ color: suitColors[index], roughness: .62 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: .78 });
  const hair = new THREE.MeshStandardMaterial({ color: hairColors[index], roughness: .86 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf5f8f7, roughness: .55 });
  const ink = new THREE.MeshStandardMaterial({ color: 0x243947, roughness: .45 });
  const blush = new THREE.MeshStandardMaterial({ color: 0xf3a8a1, roughness: .9 });
  const visor = new THREE.MeshStandardMaterial({ color: 0xbbe7ed, metalness: .32, roughness: .22 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xffedc8, metalness: .28, roughness: .35 });
  const sphere = (parent: THREE.Group, material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), material);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); parent.add(mesh);
    return mesh;
  };
  sphere(figure, suit, 0, .48, 0, .34, .39, .25);
  sphere(figure, white, 0, .49, .21, .2, .23, .055);
  sphere(figure, visor, 0, .5, .27, .07, .07, .025);
  sphere(figure, trim, 0, .5, .294, .027, .027, .01);
  for (const side of [-1, 1]) {
    sphere(figure, suit, side * .38, .56, 0, .13, .24, .15);
    sphere(figure, white, side * .39, .36, .1, .14, .14, .13);
    sphere(figure, visor, side * .39, .35, .212, .07, .034, .014);
    sphere(figure, suit, side * .18, .14, 0, .14, .22, .16);
    sphere(figure, white, side * .18, .045, .08, .16, .1, .22);
    sphere(figure, trim, side * .18, .035, .257, .09, .024, .012);
  }
  sphere(figure, white, 0, 1.16, 0, .52, .52, .42);
  sphere(figure, skin, 0, 1.15, .23, .39, .39, .28);
  sphere(figure, hair, 0, 1.46, .16, .37, .17, .28);
  sphere(figure, hair, -.21, 1.4, .35, .16, .1, .13);
  sphere(figure, hair, .22, 1.41, .34, .15, .1, .13);
  sphere(figure, trim, 0, 1.64, .02, .13, .045, .11);
  for (const side of [-1, 1]) {
    if (index === 2 || index === 5) {
      const wink = new THREE.Mesh(new THREE.TorusGeometry(.07, .014, 6, 16, Math.PI), ink);
      wink.position.set(side * .15, 1.15, .49); wink.rotation.z = side < 0 ? 0 : Math.PI; figure.add(wink);
    } else {
      sphere(figure, ink, side * .15, 1.16, .48, .055, index === 3 ? .085 : .073, .035);
      sphere(figure, white, side * .135, 1.19, .51, .018, .022, .012);
      sphere(figure, white, side * .17, 1.135, .512, .009, .011, .009);
    }
    sphere(figure, blush, side * .28, 1.04, .43, .067, .034, .018);
    sphere(figure, visor, side * .5, 1.17, 0, .1, .22, .23);
  }
  if (index === 1 || index === 4) sphere(figure, ink, 0, 1.025, .49, .05, .07, .018);
  else {
    const smile = new THREE.Mesh(new THREE.TorusGeometry(index === 3 ? .14 : .095, .012, 6, 16, Math.PI), ink);
    smile.position.set(0, 1.035, .49); smile.rotation.z = Math.PI; figure.add(smile);
  }
  const helmetRim = new THREE.Mesh(new THREE.TorusGeometry(.43, .046, 8, 32), visor);
  helmetRim.position.set(0, 1.16, .3); figure.add(helmetRim);
  const helmetHighlight = new THREE.Mesh(new THREE.TorusGeometry(.47, .018, 8, 40, Math.PI * .7), trim);
  helmetHighlight.position.set(0, 1.16, .28); helmetHighlight.rotation.z = .15; figure.add(helmetHighlight);
  const angle = 2 * Math.PI * index / 7 - Math.PI / 2;
  figure.position.set(Math.cos(angle) * 3.92, .02, Math.sin(angle) * 3.92);
  deck.add(figure); astronauts.push(figure);
}
for (let i = 0; i < 7; i++) makeAstronaut(i);

function paint() {
  if (!renderer) return;
  camera.position.set(Math.sin(yaw) * 13.2 * Math.cos(pitch), 13.2 * Math.sin(pitch), Math.cos(yaw) * 13.2 * Math.cos(pitch));
  camera.lookAt(0, .35, 0);
  astronauts.forEach(figure => { figure.rotation.y = Math.atan2(camera.position.x - figure.position.x, camera.position.z - figure.position.z); });
  numberPositions.value = astronauts.map(figure => {
    const point = new THREE.Vector3(figure.position.x, figure.position.y + 1.75, figure.position.z).project(camera);
    return { left: `${(point.x + 1) * 50}%`, top: `${(1 - point.y) * 50}%` };
  });
  if (activePerson.value >= 0 && canvas.value) {
    const figure = astronauts[activePerson.value];
    const point = new THREE.Vector3(figure.position.x, figure.position.y + 2.25, figure.position.z).project(camera);
    promptPosition.value = { left: `${(point.x + 1) * 50}%`, top: `${(1 - point.y) * 50}%` };
  }
  renderer.render(scene, camera);
}
function down(event: PointerEvent) {
  dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
  canvas.value?.setPointerCapture(event.pointerId);
}
function move(event: PointerEvent) {
  if (!dragging) return;
  yaw -= (event.clientX - lastX) * .008;
  pitch = THREE.MathUtils.clamp(pitch + (event.clientY - lastY) * .006, .12, 1.33);
  lastX = event.clientX;
  lastY = event.clientY;
  paint();
}
function up() { dragging = false; }
function nextCount() {
  if (!running.value) return;
  while (!alive.has(cursor)) cursor = (cursor + 1) % 7;
  const person = cursor;
  activePerson.value = person;
  count = count % 3 + 1;
  countText.value = String(count);
  const figure = astronauts[person];
  figure.scale.setScalar(1.2);
  paint();
  countingTimer = setTimeout(() => {
    figure.scale.setScalar(1);
    if (count === 3) {
      countText.value = '3';
      alive.delete(person);
      exited.value.push(person + 1);
      const start = performance.now();
      const x = figure.position.x, z = figure.position.z;
      const exit = (now: number) => {
        const t = Math.min(1, (now - start) / 650);
        figure.position.set(x * (1 + t * .42), .02 - t * 1.7, z * (1 + t * .42));
        figure.scale.setScalar(1 - t * .35);
        paint();
        if (t < 1) exitFrame = requestAnimationFrame(exit);
        else {
          figure.visible = false;
          if (alive.size === 1) {
            running.value = false; finished.value = true; activePerson.value = -1;
            countText.value = '';
            paint();
          } else countingTimer = setTimeout(nextCount, 450);
        }
      };
      exitFrame = requestAnimationFrame(exit);
    } else { cursor = (cursor + 1) % 7; nextCount(); }
  }, 580);
  if (count === 3) cursor = (cursor + 1) % 7;
}
function startCounting() {
  clearTimeout(countingTimer); cancelAnimationFrame(exitFrame);
  alive.clear(); for (let i = 0; i < 7; i++) alive.add(i);
  astronauts.forEach((figure, i) => {
    const angle = 2 * Math.PI * i / 7 - Math.PI / 2;
    figure.position.set(Math.cos(angle) * 3.92, .02, Math.sin(angle) * 3.92);
    figure.scale.setScalar(1); figure.visible = true;
  });
  cursor = 0; count = 0; exited.value = []; running.value = true; finished.value = false;
  nextCount();
}
onMounted(() => {
  const element = canvas.value;
  if (!element) return;
  renderer = new THREE.WebGLRenderer({ canvas: element, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  observer = new ResizeObserver(() => {
    if (!renderer || !element) return;
    const width = element.clientWidth, height = element.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    paint();
  });
  observer.observe(element);
  paint();
});
onBeforeUnmount(() => {
  clearTimeout(countingTimer); cancelAnimationFrame(exitFrame);
  observer?.disconnect();
  renderer?.dispose();
  deck.traverse(child => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      if (!Object.values({floorMat,rimMat,markMat,cyan,centerMat}).includes(child.material)) child.material.dispose();
    }
  });
  [floorMat, rimMat, markMat, cyan, centerMat].forEach(material => material.dispose());
});
</script>

<template>
  <div class="josephus-play">
    <canvas ref="canvas" class="josephus-canvas" aria-label="可拖动视角的环形星舰甲板，7 个探险员站位" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" />
    <span v-for="(position, index) in numberPositions" v-show="alive.has(index)" :key="index" class="josephus-number-tag" :style="position">{{ index + 1 }}</span>
    <span v-if="activePerson >= 0" class="josephus-count-prompt" :style="promptPosition" role="status">{{ countText }}</span>
    <div class="josephus-exit-log" aria-live="polite"><small>退出顺序</small><span>{{ exited.length ? exited.join(' → ') : '—' }}</span></div>
    <div v-if="finished" class="josephus-final-result" role="status">
      <small>本轮结果</small>
      <div class="josephus-final-order">退出顺序 <strong>{{ exited.join(' → ') }}</strong></div>
      <div class="josephus-final-survivor">最后留下 <strong>{{ [...alive][0] + 1 }} 号</strong></div>
    </div>
    <div class="josephus-play-controls"><button type="button" :disabled="running" @click="startCounting">{{ finished ? '再玩一次' : '开始报数' }}</button></div>
  </div>
</template>
