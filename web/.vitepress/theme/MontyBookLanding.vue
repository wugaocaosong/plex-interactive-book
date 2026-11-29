<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";
import * as THREE from "three";

const emit = defineEmits<{ landed: [] }>();
const SOURCE_HIDDEN = "monty-book-source-hidden";
let renderer: THREE.WebGLRenderer | undefined;
let frame = 0;
let resizeObserver: ResizeObserver | undefined;
let source: HTMLElement | undefined;
const disposables: Array<{ dispose: () => void }> = [];

function easeOutCubic(t: number) { return 1 - Math.pow(1 - t, 3); }
function rotationAt(t: number) {
  const restingAngle = -Math.PI * 0.47;
  if (t < 0.78) return restingAngle * easeOutCubic(t / 0.78);
  const settle = (t - 0.78) / 0.22;
  return restingAngle - 0.065 * Math.sin(Math.PI * settle) * (1 - settle);
}
function paintPageSpread(host: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d")!;
  const pageWidth = 800;
  const leaves = [...host.querySelectorAll<HTMLElement>(".book-leaf")].slice(0, 2);
  ctx.fillStyle = "#f3f1eb";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  leaves.forEach((leaf, index) => {
    const x = index * pageWidth;
    ctx.fillStyle = "#f6f5f0";
    ctx.fillRect(x + 3, 3, pageWidth - 4, canvas.height - 6);
    ctx.fillStyle = "#627786";
    ctx.font = "20px serif";
    ctx.fillText(leaf.querySelector(".leaf-header")?.textContent?.trim() || "PLEX · 星轨编程", x + 54, 72);
    ctx.strokeStyle = "#aebfca";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 54, 102); ctx.lineTo(x + pageWidth - 54, 102); ctx.stroke();
    const content = leaf.querySelector<HTMLElement>(".leaf-content");
    if (!content) return;
    let y = 190;
    const title = content.querySelector("h1,h2,h3")?.textContent?.trim();
    if (title) {
      ctx.fillStyle = "#142b3b";
      ctx.font = "bold 43px serif";
      y = drawWrapped(ctx, title, x + 54, y, pageWidth - 108, 58, 2);
      y += 26;
    }
    ctx.fillStyle = "#263845";
    ctx.font = "27px serif";
    for (const paragraph of [...content.querySelectorAll<HTMLElement>("p")].slice(0, 5)) {
      const text = paragraph.innerText.trim();
      if (!text) continue;
      y = drawWrapped(ctx, text, x + 54, y, pageWidth - 108, 43, 4) + 24;
      if (y > canvas.height - 90) break;
    }
    ctx.fillStyle = "#6b7d86";
    ctx.font = "16px serif";
    ctx.fillText(`${index + 1} / 3   ·   PLEX 星轨编程`, x + 300, canvas.height - 36);
  });
  const gutter = ctx.createLinearGradient(786, 0, 814, 0);
  gutter.addColorStop(0, "#15283a00"); gutter.addColorStop(.5, "#15283a38"); gutter.addColorStop(1, "#15283a00");
  ctx.fillStyle = gutter; ctx.fillRect(786, 0, 28, canvas.height);
  return canvas;
}
function drawWrapped(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) {
  let line = "";
  let lines = 0;
  for (const character of text) {
    const next = line + character;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      y += lineHeight; lines++;
      if (lines >= maxLines) return y;
      line = character;
    } else line = next;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y); y += lineHeight; }
  return y;
}

onMounted(async () => {
  const host = document.querySelector<HTMLElement>(".book-holder .book-host");
  const sourceElement = document.querySelector<HTMLElement>(".book-holder");
  if (!host || !sourceElement) { emit("landed"); return; }
  source = sourceElement;

  try {
    const snapshot = await import("html-to-image").then(({ toCanvas }) => toCanvas(host, { pixelRatio: 1, skipFonts: true, backgroundColor: "#f6f5f0" })).catch(() => paintPageSpread(host));
    // Remove the miniature door illustration from the captured spread so the full-size
    // doors can emerge from the book without a second set remaining printed underneath.
    const doorRects = [...host.querySelectorAll<HTMLElement>(".monty-door-preview .monty-preview-doors")].map((door) => {
      const r = door.getBoundingClientRect(); const h = host.getBoundingClientRect();
      return { x: (r.left-h.left)*snapshot.width/h.width, y: (r.top-h.top)*snapshot.height/h.height, w: r.width*snapshot.width/h.width, h: r.height*snapshot.height/h.height };
    });
    const ctx = snapshot.getContext("2d");
    if (ctx) doorRects.forEach((r) => { ctx.fillStyle = "#e4edf0"; ctx.fillRect(r.x, r.y, r.w, r.h); });
    const canvas = document.createElement("canvas");
    canvas.className = "monty-book-landing-canvas";
    (document.querySelector(".reader") || document.body).appendChild(canvas);
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 7.5, 20);
    camera.lookAt(0, 0.25, 0);
    scene.add(new THREE.HemisphereLight(0xe7f4ff, 0x253044, 2.15));
    const keyLight = new THREE.DirectionalLight(0xffe8c8, 2.4);
    keyLight.position.set(-5, 10, 8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const ratio = snapshot.width / snapshot.height;
    const height = Math.min(7.2, window.innerHeight / 120);
    const width = height * ratio;
    const group = new THREE.Group();
    group.position.set(0, 1.1, 0);
    scene.add(group);

    const texture = new THREE.CanvasTexture(snapshot);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    disposables.push(texture);

    const pageMaterial = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.92, metalness: 0 });
    const paperEdge = new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: 0.96 });
    disposables.push(pageMaterial, paperEdge);

    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.52),
      [paperEdge, paperEdge, paperEdge, paperEdge, pageMaterial, paperEdge],
    );
    pages.castShadow = true;
    pages.receiveShadow = true;
    group.add(pages);

    // Curved page tops and a visible center binding give the open book real page depth.
    for (const side of [0, 1]) {
      const geometry = new THREE.PlaneGeometry(width / 2, height, 24, 1);
      const position = geometry.getAttribute("position") as THREE.BufferAttribute;
      const uv = geometry.getAttribute("uv") as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) {
        const globalX = position.getX(i) + (side === 0 ? -width / 4 : width / 4);
        position.setZ(i, 0.263 + 0.06 * Math.pow(Math.abs(globalX) / (width / 2), 1.5));
        uv.setX(i, (uv.getX(i) + side) / 2);
      }
      position.needsUpdate = true; uv.needsUpdate = true; geometry.computeVertexNormals();
      const leaf = new THREE.Mesh(geometry, pageMaterial);
      leaf.position.x = side === 0 ? -width / 4 : width / 4;
      group.add(leaf); disposables.push(geometry);
    }
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.53), new THREE.MeshStandardMaterial({ color: 0xb8b3aa, roughness: 0.96 }));
    spine.position.set(0, -height / 2 - 0.013, 0); group.add(spine); disposables.push(spine.geometry, spine.material);

    const top = new THREE.Mesh(new THREE.PlaneGeometry(width, height), pageMaterial);
    top.position.z = 0.067;
    top.receiveShadow = true;
    group.add(top);

    const resize = () => {
      const widthPx = window.innerWidth;
      const heightPx = window.innerHeight;
      renderer?.setSize(widthPx, heightPx, false);
      camera.aspect = widthPx / heightPx;
      camera.updateProjectionMatrix();
    };
    resize();
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(document.documentElement);

    source.classList.add(SOURCE_HIDDEN);
    const start = performance.now();
    const duration = 1750;
    const render = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = easeOutCubic(progress);
      group.rotation.x = rotationAt(progress);
      group.position.y = 1.1 - eased * 3.3;
      group.rotation.z = Math.sin(progress * Math.PI) * -0.016;
      renderer?.render(scene, camera);
      if (progress < 1) frame = requestAnimationFrame(render);
      else emit("landed");
    };
    frame = requestAnimationFrame(render);
  } catch (error) {
    console.error("3D book landing animation could not start", error);
    emit("landed");
  }
});

onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  resizeObserver?.disconnect();
  source?.classList.remove(SOURCE_HIDDEN);
  renderer?.dispose();
  renderer?.domElement.remove();
  disposables.forEach((item) => item.dispose());
});
</script>

<template><span class="monty-book-landing-anchor" aria-hidden="true"></span></template>
