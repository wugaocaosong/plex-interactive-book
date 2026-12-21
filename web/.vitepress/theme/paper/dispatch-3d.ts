import * as T from 'three'
import { contour } from './dispatch-art.ts'
import { chartTransform, paths, routeLights, routes, stations, waves, type DispatchState } from './dispatch-state.ts'

const ink = 0x153361, blue = 0x476797, ivory = 0xffead1, white = 0xfff7e6, gold = 0xeeae5c
const tau = Math.PI * 2

// Bake the small paper parts into one vertex-coloured mesh per observatory.
// In particular, a row of windows does not need a row of draw calls.
function observatory(index: number, material: T.Material) {
  const vertices: number[] = [], colors: number[] = []
  function part(geometry: T.BufferGeometry, tone: number, x = 0, y = 0, z = 0, angle = 0) {
    geometry.rotateZ(angle).translate(x, y, z)
    const color = new T.Color(tone)
    const p = geometry.attributes.position
    for (let i = 0; i < (geometry.index?.count ?? p.count); i++) {
      const id = geometry.index ? geometry.index.getX(i) : i
      vertices.push(p.getX(id), p.getY(id), p.getZ(id))
      colors.push(color.r, color.g, color.b)
    }
    geometry.dispose()
  }
  function drum(r: number, h: number, y: number, tone: number, x = 0, z = 0, n = 40, base = r) {
    part(new T.CylinderGeometry(r, base, h, n), tone, x, y, z)
  }
  function rim(r: number, y: number, tone: number) {
    part(new T.TorusGeometry(r, .011, 4, 56).rotateX(Math.PI / 2), tone, 0, y)
  }
  function spokes(n: number, x: number, y: number, z: number, r: number, w: number, h: number, d: number, color: number) {
    for (let i = 0; i < n; i++) {
      const a = i * tau / n
      part(new T.BoxGeometry(w, h, d).rotateY(a), color, x + r * Math.sin(a), y, z + r * Math.cos(a))
    }
  }
  function tower(x: number, z: number, h: number) {
    drum(.106, .29, .212, ivory, x, z, 8, .14)
    drum(.09, .14, .38, blue, x, z, 8)
    drum(.046, .36 * h, .45 + .18 * h, ivory, x, z, 7, .083)
    drum(.051, .04, .45 + .36 * h, gold, x, z, 7)
    drum(.008, .28 * h, .45 + .5 * h, white, x, z, 6, .033)
  }
  function dome(x: number, z: number, r: number, y: number) {
    drum(r * 1.12, .17, y - .1, ivory, x, z, 20)
    drum(r, .09, y, gold, x, z, 20)
    spokes(16, x, y, z, r, .018, .097, .012, ink)
    // Upper hemisphere with triangular seams, built from paper facets.
    const cap = new T.SphereGeometry(r, 13, 5, 0, tau, 0, Math.PI / 2)
    const p = cap.attributes.position
    const idx = cap.index!
    const facets = [white, ivory, 0xf5dcc3, 0xffedce, 0xeaceab]
    for (let i = 0; i < idx.count; i += 3) {
      const tri = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, idx.getX(i+k)))
      const center = new T.Vector3().add(tri[0]).add(tri[1]).add(tri[2]).multiplyScalar(1/3)
      const color = new T.Color(facets[(i * 13 + Math.floor(i / 7)) % facets.length])
      for (const point of tri) {
        point.lerp(center, .048)
        vertices.push(point.x + x, point.y + y + .05, point.z + z)
        colors.push(color.r, color.g, color.b)
      }
    }
    cap.dispose()
    part(new T.SphereGeometry(r * .997, 13, 5, 0, tau, 0, Math.PI / 2), 0xa38160, x, y + .05, z)
    drum(.009, .12, y + r + .095, gold, x, z, 6, .018)
  }
  drum(.9, .09, -.14, blue, 0, 0, 40, .75)
  drum(1, .105, -.05, ivory)
  spokes(32, 0, -.053, 0, 1, .014, .103, .006, ink)
  drum(.918, .025, .008, ink)
  rim(.955, .006, gold)
  rim(.87, .024, ivory)
  rim(.75, .027, blue)
  spokes(20, 0, .026, 0, .806, .011, .008, .16, ivory)
  drum(.67, .132, .079, ink)
  spokes(28, 0, .089, 0, .664, .023, .12, .024, gold)
  drum(.708, .039, .16, ivory)
  drum(.555, .026, .184, white)
  if (index === 7) {
    // Deep-space radio dish on the far dock.
    drum(.083, .455, .41, white, -.19)
    part(new T.SphereGeometry(.506, 18, 4, 0, tau, 2.25, Math.PI - 2.25), white, -.42, 1.06, 0, .49)
    part(new T.CylinderGeometry(.012, .023, .4, 6), ink, -.256, .791, 0, .49)
    dome(.3, .08, .25, .335)
  } else {
    const mirror = (index === 4 || index === 5) ? -1 : 1
    dome(mirror * .165, -.03, index === 0 ? .31 : .4, .334)
    tower(-.335 * mirror, -.034, .95 + (index % 3) * .16)
    tower(-.56 * mirror, -.164, .48)
    if ([0, 3, 4, 6].includes(index)) dome(-.386 * mirror, .32, .142, .287)
  }
  part(new T.BoxGeometry(.186, .045, .435), ivory, -.09, .135, .71, -.05)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

function printContours() {
  const canvas = document.createElement('canvas')
  canvas.width = 1400
  canvas.height = 570
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(canvas.width, canvas.height)
  for (let j = 0, k = 0; j < canvas.height; j++) {
    const v = j / canvas.height
    const margin = Math.abs(v - .5) * 2
    for (let i = 0; i < canvas.width; i++, k += 4) {
      const u = i / canvas.width
      const x = u * 29, y = v * 10
      const h = .42 * Math.sin(x + .9 * Math.sin(y - .5 * x))
        + .57 * Math.cos(y * 1.7 + .5 * Math.sin(x * 1.24 + y))
        + .14 * Math.sin(4 * x - 2 * y) + .037 * Math.cos(8 * y + 6 * x)
        + .011 * Math.sin(24 * x + 17 * y) + .008 * Math.cos(50 * y - 43 * x)
      const band = Math.abs(Math.sin((h + v * 1.7) * 13))
      const strength = Math.min(1, .09 + margin ** 3 * 1.3 + .11 * Math.cos(x))
      const glint = Math.max(0, 1 - band * 4.2) * strength
      const light = h * 11 + glint * 120 + 54 * margin ** 4 + 9 * Math.cos(x - y)
      image.data[k] = 13 + light
      image.data[k+1] = 57 + light * 1.13
      image.data[k+2] = 113 + light * 1.23
      image.data[k+3] = 91 + glint * 128 + margin ** 4 * 30
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.flipY = false
  return texture
}

function terrain(level: number, ink: T.Texture) {
  const leaf = new T.Group()
  const geo = new T.PlaneGeometry(1, 1, 115, 36)
  const edges: T.Vector3[][] = [[], []]
  for (let i = 0; i < geo.attributes.uv.count; i++) {
    const u = geo.attributes.uv.getX(i), v = geo.attributes.uv.getY(i)
    const { x, y, z } = contour(u, v, level)
    geo.attributes.position.setXYZ(i, x, 680 - y, z)
    if (v === 0 || v === 1) edges[v].push(new T.Vector3(x, 680 - y, z))
  }
  const skin = new T.Mesh(geo, new T.MeshBasicMaterial({
    map: ink, transparent: true, opacity: 1 - .22 * level,
    side: T.DoubleSide, depthWrite: false, forceSinglePass: true,
  }))
  skin.renderOrder = -8 + (2 - level) * 2
  leaf.add(skin)
  for (const side of edges) {
    const border = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(side), 115, level ? .57 : .96, 4),
      new T.MeshBasicMaterial({ color: 0xade3ff, transparent: true, depthWrite: false, opacity: level ? .6 : .92 }))
    border.renderOrder = skin.renderOrder + 1
    leaf.add(border)
  }
  return leaf
}

function plane() {
  const geo = new T.BufferGeometry()
  const folds = [[-20, 7, 1], [-37, 18, 5], [40, 0, 2], [-9, 0, 8], [-15, -9, 3], [-36, -17, 8], [-21,-19,1]]
  const faces = [[0,1,2], [0,3,2], [3,4,2], [4,5,2], [3,6,2]]
  const colors = [0xfff7eb, 0xa5b7ce, 0xf3e0cc, 0xffffff, 0xc1b2a1]
  geo.setAttribute('position', new T.Float32BufferAttribute(faces.flatMap(face => face.flatMap(i => folds[i])), 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors.flatMap(c => Array(3).fill(new T.Color(c).toArray()).flat()), 3))
  return new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
}

function supports() {
  const vertices: number[] = []
  for (const {x, y, radius: r} of stations) {
    for (const s of [-1, 1]) {
      const a = x + s * r * .6, b = 680 - y - r * .166, h = r * .95
      vertices.push(a-16,b,74, a+9,b,74, a+4,b-h,1, a+4,b-h,1, a+9,b,74, a+26,b,74)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  return new T.Mesh(geo, new T.MeshLambertMaterial({ color: 0xb0b2bd, side: T.DoubleSide }))
}

// The chart is a shallow diorama above an orthographic page. The shear on
// depth is small enough to keep every HTML focus target on its platform.
export function createChart(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setClearColor(0, 0)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(0, 1000, 680, 0, 1, 2400)
  camera.position.z = 1200
  const key = new T.DirectionalLight(0xffe8d6, 2.34)
  key.position.set(-7, 9, 4)
  const rim = new T.DirectionalLight(0xa9dcff, 1.16)
  rim.position.set(4, 3, -5)
  const chart = new T.Group()
  chart.matrixAutoUpdate = false
  scene.add(chart, key, rim, new T.HemisphereLight(0xfffcf8, 0xb1bedb, 1.76))
  const ink = printContours()
  for (const layer of [2, 1, 0]) chart.add(terrain(layer, ink))
  const struts = supports()
  chart.add(struts)
  const paper = new T.MeshStandardMaterial({ vertexColors: true, roughness: .79, side: T.DoubleSide })
  const ports = stations.map(({x, y, radius}, i) => {
    const model = observatory(i, paper)
    model.position.set(x, 680 - y, 119)
    model.scale.setScalar(radius)
    chart.add(model)
    return model
  })

  const curves = routes.map(([a, b, x1, y1, x2, y2]) => new T.CubicBezierCurve3(
    new T.Vector3(stations[a].x, 680 - stations[a].y, 87),
    new T.Vector3(x1, 680 - y1, 96), new T.Vector3(x2, 680 - y2, 96),
    new T.Vector3(stations[b].x, 680 - stations[b].y, 87)))
  const stars = new T.MeshBasicMaterial({ color: 0xf7ffff })
  const roads = curves.map(curve => {
    const line = new T.Mesh(new T.TubeGeometry(curve, 48, 1.03, 6),
      new T.MeshBasicMaterial({ color: 0xace1ff }))
    const core = new T.Mesh(new T.TubeGeometry(curve, 48, 2.12, 6), stars)
    const dot = new T.Mesh(new T.SphereGeometry(3.1, 12, 8), stars)
    dot.position.copy(curve.getPointAt(.47))
    const halo = new T.Group()
    for (const [r, opacity] of [[4,.46],[8,.21],[16,.09]]) {
      const light = new T.Mesh(new T.TubeGeometry(curve, 48, r, 6),
        new T.MeshBasicMaterial({ color: 0x22baff, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false }))
      halo.add(light)
    }
    chart.add(line, core, halo, dot)
    return { core, halo }
  })
  const flyer = plane()
  chart.add(flyer)
  const rings = stations.map(({x, y, radius}) => {
    const ring = new T.Mesh(new T.RingGeometry(.962, 1, 52),
      new T.MeshBasicMaterial({ color: 0x9aeaff, transparent: true, opacity: .85, depthWrite: false }))
    ring.position.set(x, 680 - y, 99)
    ring.scale.set(radius, radius * .45, 1)
    chart.add(ring)
    return ring
  })
  let width = 0, height = 0
  function draw(state: DispatchState, unfold: number, progress: number) {
    const dpr = Math.max(1.35, Math.min(window.devicePixelRatio || 1, 2.15))
    const w = Math.round(canvas.clientWidth * dpr)
    const h = Math.round(canvas.clientHeight * dpr)
    if (!w || !h) return
    if (w !== width || h !== height) {
      renderer.setSize(w, h, false)
      width = w
      height = h
    }
    const { a, b, c, d, e, f } = chartTransform(state.turn, state.zoom, unfold)
    const parallax = state.turn * .05
    const fold = (1 - unfold) * .44
    chart.matrix.set(
      a, -c, parallax, e + c * 680 - 119 * parallax,
      -b, d, -fold, 680 * (1 - d) - f + 119 * fold,
      0, 0, 1 - fold, 0,
      0, 0, 0, 1,
    )
    chart.matrixWorldNeedsUpdate = true
    const active = routeLights(state)
    ports.forEach((port, i) => {
      port.rotation.x = .34 * unfold
      port.rotation.y = state.turn * .21
      const ring = rings[i]
      ring.visible = state.mode === 'bfs' ? waves[state.step].includes(i) : state.selected === i
      const radius = stations[i].radius * (1.08 + progress * .37)
      ring.scale.set(radius, radius * .46, 1)
      ring.material.opacity = .97 - progress * .56
    })
    roads.forEach(({ core, halo }, i) => { core.visible = halo.visible = active[i] })
    const path = paths[state.selected]
    flyer.visible = path.length > 1 && state.mode === 'order'
    if (flyer.visible) {
      const distance = (path.length - 1) * progress
      const i = Math.min(path.length - 2, Math.floor(distance))
      const edge = routes.findIndex(([a,b]) => a === path[i] && b === path[i + 1])
      const curve = curves[edge]
      const t = i === path.length - 2 ? (distance - i) * .57 : distance - i
      flyer.position.copy(curve.getPointAt(t))
      flyer.position.y += 24
      flyer.position.z = 233
      const tangent = curve.getTangentAt(t)
      flyer.rotation.z = Math.atan2(tangent.y, tangent.x)
    }
    renderer.render(scene, camera)
  }
  return {
    draw,
    dispose() {
      const materials = new Set<T.Material>()
      scene.traverse(obj => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          materials.add(obj.material)
        }
      })
      materials.forEach(material => material.dispose())
      ink.dispose()
      renderer.dispose()
    },
  }
}
