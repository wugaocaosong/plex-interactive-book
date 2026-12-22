<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  LatheGeometry,
  Vector2,
  Mesh,
  MeshPhysicalMaterial,
  TextureLoader,
  SRGBColorSpace,
  EquirectangularReflectionMapping,
  DirectionalLight,
  Group,
  BoxGeometry,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three'
const surface = ref<HTMLCanvasElement>()
let dispose: () => void
onBeforeUnmount(() => dispose?.())
onMounted(() => {
  const canvas = surface.value!
  if (
    matchMedia('(prefers-reduced-motion:reduce), (max-width:740px)').matches ||
    navigator.hardwareConcurrency <= 2
  )
    return
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) return
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new Scene(),
    camera = new OrthographicCamera(-2, 2, 0.5, -0.5, 0.01, 10)
  camera.position.z = 4
  const env = new TextureLoader().load('/assets/lab/deck.webp')
  env.mapping = EquirectangularReflectionMapping
  env.colorSpace = SRGBColorSpace
  scene.environment = env
  const light = new DirectionalLight(0xffffff, 3)
  light.position.set(2, 4, 3)
  scene.add(light)
  const profile = [
    [0, -0.398],
    [0.24, -0.398],
    [0.3, -0.36],
    [0.318, -0.28],
    [0.318, 0.02],
    [0.305, 0.11],
    [0.25, 0.2],
    [0.13, 0.27],
    [0.12, 0.34],
    [0.14, 0.36],
    [0.14, 0.38],
  ]
  const geometry = new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    48,
  )
  const glass = new MeshPhysicalMaterial({
    roughness: 0.09,
    transparent: true,
    opacity: 0.12,
    metalness: 0.4,
    clearcoat: 1,
    envMapIntensity: 3,
    depthWrite: false,
  })
  const gold = new MeshStandardMaterial({ color: 0xffd57c, emissive: 0xa85912 })
  const glow = new MeshStandardMaterial({ emissive: 0x61fff4 })
  const sphere = new SphereGeometry(0.009, 12, 8),
    body = new BoxGeometry(0.046, 0.018, 0.016)
  const groups = Array.from({ length: 4 }, (_, i) => {
    const g = new Group()
    g.position.x = i - 1.5
    g.add(new Mesh(geometry, glass))
    const orbit = new Group()
    orbit.add(new Mesh(i === 2 ? body : sphere, i === 1 || i === 3 ? gold : glow))
    if (i === 2) {
      const engine = new Mesh(sphere, glow)
      engine.position.x = -0.025
      orbit.add(engine)
    }
    g.add(orbit)
    scene.add(g)
    return { g, orbit }
  })
  renderer.setSize(1440, 360, false)
  let frame = 0,
    last = 0,
    x = 0
  function track(e: PointerEvent) {
    x = e.clientX / innerWidth - 0.5
  }
  function tick(t: number) {
    frame = requestAnimationFrame(tick)
    if (t - last < 40) return
    last = t
    light.position.x = 2 + 6 * x
    groups.forEach(({ g, orbit }, i) => {
      const a = t * 0.001 + i
      g.scale.setScalar(1.17)
      g.rotation.z = [0.07, -0.065, -0.09, 0.07][i]
      g.position.y = 0.017 * Math.sin(a)
      orbit.position.set(0.17 * Math.cos(a), -0.08 + 0.11 * Math.sin(a), 0.38)
      orbit.rotation.z = a + Math.PI / 2
    })
    renderer.render(scene, camera)
  }
  canvas.parentElement?.addEventListener('pointermove', track)
  frame = requestAnimationFrame(tick)
  dispose = () => {
    cancelAnimationFrame(frame)
    canvas.parentElement?.removeEventListener('pointermove', track)
    for (const resource of [geometry, glass, env, gold, glow, sphere, body, renderer]) resource.dispose()
  }
})
</script>
<template><canvas ref="surface" class="ar-glass" aria-hidden="true" /></template>
