<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import observatory from './observatory.webp'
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
} from 'three'
const surface = ref<HTMLCanvasElement>()
let dispose: () => void
onBeforeUnmount(() => dispose?.())
onMounted(() => {
  const canvas = surface.value!
  if (
    matchMedia('(prefers-reduced-motion:reduce), (max-width:740px), (max-aspect-ratio:11/10)').matches ||
    navigator.hardwareConcurrency <= 2
  )
    return
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) return
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new Scene(),
    camera = new OrthographicCamera(-2, 2, 2/3, -2/3, 0.01, 10)
  camera.position.z = 4
  const env = new TextureLoader().load(observatory)
  env.mapping = EquirectangularReflectionMapping
  env.colorSpace = SRGBColorSpace
  scene.environment = env
  const light = new DirectionalLight(0xffffff, 3)
  light.position.set(2, 4, 3)
  scene.add(light)
  const profile = [
    [0, -0.52],[0.28,-0.5],[0.38,-0.47],[0.39,-0.44],
    [0.39,0.2],[0.375,.28],[0.34,.34],[0.28,.4],[0.13,.46],
    [0.13,.52],[0.155,.54],[0.155,.56],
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
  const bottles = Array.from({ length: 4 }, (_, i) => {
    const bottle = new Mesh(geometry, glass)
    bottle.position.x = i - 1.5
    scene.add(bottle)
    return bottle
  })
  renderer.setSize(1440, 480, false)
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
    bottles.forEach((bottle,i) => {
      const button=canvas.parentElement?.children[i]
      const active=button?.matches(':hover,:focus-visible,.approaching')
      bottle.scale.setScalar(bottle.scale.x+((active?1.06:1)-bottle.scale.x)*.27)
      bottle.position.y=(bottle.scale.x-1)*.88
    })
    renderer.render(scene, camera)
  }
  canvas.parentElement?.addEventListener('pointermove', track)
  frame = requestAnimationFrame(tick)
  dispose = () => {
    cancelAnimationFrame(frame)
    canvas.parentElement?.removeEventListener('pointermove', track)
    for (const resource of [geometry, glass, env, renderer]) resource.dispose()
  }
})
</script>
<template><canvas ref="surface" class="ar-glass" aria-hidden="true" /></template>
