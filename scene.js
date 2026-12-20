import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { W, H } from './learn'
const canvas = document.querySelector('canvas')
export const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-9, 9, 6, -6, 0.1, 220)
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
export const controls = new OrbitControls(cam, canvas)
controls.maxPolarAngle = 1.49
controls.minZoom = 0.45
controls.maxZoom = 4
controls.mouseButtons = {
  LEFT: T.MOUSE.ROTATE,
  MIDDLE: T.MOUSE.DOLLY,
  RIGHT: T.MOUSE.PAN,
}
controls.enableDamping = true
export function home() {
  controls.target.set(0, -0.16, 0)
  cam.position.set(6, 15, 21)
  cam.zoom = 1
  cam.updateProjectionMatrix()
  controls.update()
}
home()
export function resize() {
  if (!canvas.clientHeight) return
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    ratio = w / h
  const dy = Math.max(12.35, 15.5 / ratio)
  Object.assign(cam, {
    left: (-dy * ratio) / 2,
    right: (dy * ratio) / 2,
    top: dy / 2,
    bottom: -dy / 2,
  })
  cam.updateProjectionMatrix()
  renderer.setSize(w, h, false)
}
window.onresize = resize
resize()
const sun = new T.DirectionalLight(0xfff6de, 2.15)
sun.position.set(-7, 14, 6)
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 })
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.normalBias = 0.018
sun.shadow.bias = -0.0002
scene.add(sun, new T.HemisphereLight(0xfffaff, 0xd5dfff, 2.04))
const geo = new Map(),
  materials = new Map()
function group(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
function add(p, c, x, y, z, id, make) {
  if (!geo.has(id)) geo.set(id, make())
  if (!materials.has(c))
    materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.72 }))
  const o = new T.Mesh(geo.get(id), materials.get(c))
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  p.add(o)
  return o
}
function box(p, c, x, y, z, w, h, d, r = 0.06) {
  return add(p, c, x, y, z, [w, h, d, r].join(), () =>
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
  )
}
function ball(p, c, x, y, z, r) {
  return add(p, c, x, y, z, 's' + r, () => new T.SphereGeometry(r, 16, 12))
}
function cyl(p, c, x, y, z, r, h, top = r) {
  return add(
    p,
    c,
    x,
    y,
    z,
    'c' + [r, h, top],
    () => new T.CylinderGeometry(top, r, h, 16),
  )
}
const board = group(scene),
  props = group(scene),
  sky = group(scene)
export const actors = group(scene),
  pos = (i) => [(i % W) - 5, 0, Math.floor(i / W) - 4]
const ink = '#192848',
  white = '#fffefa',
  gold = '#ffb311'
export function robot(parent, w) {
  const p = group(parent),
    c = w.color,
    face = group(p, 0, 0.58, 0)
  box(face, c, 0, 0, 0, 0.86, 0.66, 0.65, 0.17)
  box(face, ink, 0, 0, 0.28, 0.72, 0.47, 0.17, 0.115)
  for (let s of [-1, 1]) {
    box(
      face,
      w.eyeColor || '#93ffff',
      s * 0.145,
      0.02,
      0.37,
      0.077,
      0.17,
      0.04,
      0.035,
    )
    cyl(face, c, s * 0.44, 0, 0, 0.14, 0.12).rotation.z = Math.PI / 2
    if (w.eyes) ball(face, '#68ffff', s * 0.39, 0.28, 0.1, 0.1)
  }
  cyl(face, ink, 0, 0.4, 0, 0.027, 0.2)
  ball(face, '#ff5b36', 0, 0.53, 0, 0.083)
  const legs = []
  for (let s of [-1, 1]) {
    const part = group(p, s * 0.32, w.body === 'Wheels' ? 0.19 : 0.31, 0)
    legs.push(part)
    if (w.body === 'Wheels') {
      cyl(part, ink, 0, 0, 0, 0.2, 0.21).rotation.z = Math.PI / 2
      cyl(part, '#b3d4ef', s * 0.11, 0, 0, 0.105, 0.03).rotation.z = Math.PI / 2
      box(part, ink, s * 0.13, 0, 0, 0.024, 0.04, 0.16, 0.01)
    } else if (w.body === 'Legs') {
      box(part, ink, 0, -0.13, 0, 0.14, 0.28, 0.16)
      box(part, c, 0, -0.26, 0.06, 0.24, 0.13, 0.34)
    } else {
      cyl(part, ink, 0, -0.09, 0, 0.13, 0.2)
      cyl(part, '#ff752d', 0, -0.16, 0, 0.08, 0.1, 0.12)
    }
  }
  if (w.eyes)
    for (const a of [-0.42, 0, 0.42]) {
      const ray = group(p)
      ray.userData.sight = true
      ray.rotation.y = a
      for (let j = 1; j <= 7; j++)
        ball(ray, '#2e85ff', 0, 0.12, j * 0.26, 0.032)
    }
  p.userData.legs = legs
  return p
}
function bush(p) {
  ball(p, '#167c59', 0, 0.21, 0, 0.43).scale.y = 0.66
  ball(p, '#159550', -0.26, 0.29, 0.07, 0.28)
  ball(p, '#33b854', 0.24, 0.32, 0.04, 0.29)
  ball(p, '#56cc55', 0, 0.42, -0.13, 0.33)
  ball(p, '#83db50', -0.08, 0.37, 0.24, 0.21)
  for (const [x, y, z] of [
    [-0.3, 0.49, 0.27],
    [0.23, 0.53, 0.21],
    [0.12, 0.7, -0.01],
  ])
    ball(p, '#ff5071', x, y, z, 0.064)
}
function star(p) {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.19 : 0.36
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r)
  }
  const o = add(
    p,
    '#ffbf00',
    0,
    0.61,
    0,
    'star',
    () =>
      new T.ExtrudeGeometry(shape, {
        depth: 0.12,
        bevelThickness: 0.05,
        bevelSize: 0.045,
        bevelSegments: 3,
      }),
  )
  o.rotation.x = -0.52
  o.rotation.y = 0.28
  cyl(p, '#ffe78b', 0, 0.033, 0, 0.29, 0.06)
}
export function object(p, k) {
  switch (k) {
    case 1:
      box(p, '#8394b2', 0, 0.42, 0, 0.96, 0.84, 0.99, 0.09)
      box(p, '#b0bfd5', 0, 1.04, 0, 0.99, 0.48, 0.99, 0.075)
      box(p, '#d8e1eb', 0, 1.295, 0, 0.83, 0.05, 0.83, 0.035)
      break
    case 2:
      star(p)
      break
    case 3:
      box(p, '#ee4324', 0, 0.044, 0, 0.99, 0.13, 0.99)
      for (let a = -1; a <= 1; a++)
        box(p, '#ffae19', a * 0.265, 0.121, 0, 0.106, 0.025, 0.8).rotation.y =
          0.23
      break
    case 4:
      for (let x = -1; x <= 1; x++)
        for (let z = -1; z <= 1; z++)
          box(
            p,
            (x + z) % 2 ? ink : white,
            x * 0.315,
            0.045,
            z * 0.315,
            0.315,
            0.09,
            0.315,
            0.012,
          )
      cyl(p, white, -0.26, 0.86, 0, 0.05, 1.65)
      ball(p, gold, -0.26, 1.72, 0, 0.085)
      box(p, '#ff334f', 0.15, 1.34, 0, 0.8, 0.49, 0.085, 0.04)
      box(p, '#ff334f', 0.54, 1.27, -0.11, 0.32, 0.47, 0.08).rotation.y = 0.5
      break
    case 5:
      bush(p)
      break
    case 7:
      for (let j = 0; j < 3; j++)
        cyl(p, j === 2 ? '#ad65fe' : ink, 0, 0.1 + j * 0.12, 0, 0.44, 0.08)
      break
    case 8:
      box(p, '#98ecff', 0, 0.02, 0, 1, 0.09, 1)
      break
    case 9:
      for (let x of [-0.43, 0.43]) cyl(p, '#1f79ff', x, 0.56, 0, 0.05, 1.1)
      box(p, '#389aff', 0, 1.1, 0, 0.95, 0.13, 0.1)
  }
}
for (let i = 0; i < W * H; i++) {
  const t = group(board, ...pos(i))
  box(t, i % 2 ? '#8cda59' : '#98e365', 0, -0.145, 0, 1, 0.29, 1, 0.045)
  box(t, i % 3 ? '#bd7245' : '#cb8150', 0, -0.63, 0, 0.997, 0.82, 0.997, 0.085)
  if (i >= 88 || i % 11 === 0) {
    for (let j = 0; j < 3; j++)
      box(
        t,
        j % 2 ? '#995635' : '#e79a62',
        j * 0.28 - 0.3,
        -0.49 - ((i + j) % 3) * 0.15,
        0.5,
        0.15,
        0.12,
        0.025,
        0.02,
      )
  }
}
box(board, '#935137', 0, -1, 0, 10.8, 0.38, 8.8, 0.17)
for (let i = 0; i < 19; i++) {
  const a = i * 2.4,
    t = group(
      sky,
      Math.sin(a) * (13 + (i % 6)),
      -3 - (i % 5),
      Math.cos(a) * (18 + (i % 5)),
    )
  for (let j = -2; j <= 2; j++) {
    const b = ball(
      t,
      '#f6fcff',
      j * 0.88,
      0.28 * Math.cos(j * 1.5),
      0,
      1.15 - Math.abs(j) * 0.19,
    )
    b.scale.z = 1.3
  }
}
export const objects = []
export function rebuild(w) {
  mark(-1)
  props.clear()
  objects.length = 0
  w.map.forEach((k, i) => {
    const p = group(props, ...pos(i))
    objects[i] = p
    p.userData.erasable = k > 0 && k !== 4
    if (k === 0) robot(p, w).rotation.y = 0.35
    else if (k > 0) object(p, k)
    else if (i % 9 === 1 || i % 13 === 0) {
      for (let j = 0; j < 3; j++) {
        const x = 0.2 * j - 0.23,
          z = 0.17 * (j % 2)
        cyl(p, '#46a644', x, 0.09, z, 0.025, 0.18)
        ball(p, j === 1 ? '#ffb512' : white, x, 0.19, z, 0.078)
      }
    }
  })
}
const caster = new T.Raycaster(),
  base = new T.Plane(new T.Vector3(0, 1, 0), 0)
export function cameraGestures(panTool) {
  controls.mouseButtons.LEFT = panTool ? T.MOUSE.PAN : T.MOUSE.ROTATE
  controls.mouseButtons.RIGHT = T.MOUSE.PAN
  controls.touches.ONE = panTool ? T.TOUCH.PAN : T.TOUCH.ROTATE
  controls.touches.TWO = T.TOUCH.DOLLY_PAN
}
export function pick(e, groundOnly = false) {
  const r = canvas.getBoundingClientRect()
  caster.setFromCamera(
    new T.Vector2(
      (2 * (e.clientX - r.left)) / r.width - 1,
      1 - (2 * (e.clientY - r.top)) / r.height,
    ),
    cam,
  )
  const hit = !groundOnly && caster.intersectObjects(props.children, true)[0]
  if (hit) {
    let o = hit.object
    while (o.parent !== props) o = o.parent
    return objects.indexOf(o)
  }
  const pt = caster.ray.intersectPlane(base, new T.Vector3())
  if (!pt || Math.abs(pt.x) >= 5.5 || Math.abs(pt.z) >= 4.5) return -1
  return Math.round(pt.x) + 5 + W * (Math.round(pt.z) + 4)
}
const hover = new T.Mesh(
  new T.PlaneGeometry(0.96, 0.96),
  new T.MeshBasicMaterial({
    color: '#ffe928',
    transparent: true,
    opacity: 0.65,
    depthTest: false,
    depthWrite: false,
  }),
)
hover.rotation.x = -Math.PI / 2
hover.renderOrder = 30
scene.add(hover)
hover.visible = false
// A piece can contain nested groups and share materials with its neighbors.
const eraseTints = new WeakMap()
const originals = new Map()
let highlighted = null
export function mark(i, erasing = false) {
  const target = erasing && objects[i]?.userData.erasable ? objects[i] : null
  if (target !== highlighted) {
    for (const [mesh, material] of originals) mesh.material = material
    originals.clear()
    highlighted = target
    target?.traverse((mesh) => {
      if (!mesh.isMesh) return
      const source = mesh.material
      if (!eraseTints.has(source)) {
        const tint = source.clone()
        tint.color.lerp(new T.Color('#ffe11a'), 0.94)
        tint.emissive.set('#a38b00')
        eraseTints.set(source, tint)
      }
      originals.set(mesh, source)
      mesh.material = eraseTints.get(source)
    })
  }
  hover.visible = !erasing && i >= 0
  if (i >= 0) hover.position.set(...pos(i)).y = 0.005
}
const eyesCam = new T.PerspectiveCamera(78, 1, 0.04, 120)
export function render(t, bot) {
  controls.update()
  sky.rotation.y = t * 0.000009
  if (bot) {
    eyesCam.aspect = canvas.clientWidth / canvas.clientHeight
    eyesCam.updateProjectionMatrix()
    eyesCam.position.copy(bot.position)
    eyesCam.position.y += 0.84
    const dir = bot.rotation.y
    eyesCam.lookAt(
      eyesCam.position.x + Math.sin(dir),
      eyesCam.position.y - 0.18,
      eyesCam.position.z + Math.cos(dir),
    )
    bot.visible = false
    renderer.render(scene, eyesCam)
    bot.visible = true
  } else renderer.render(scene, cam)
}
export function thumbnails(w, botOnly = false) {
  const s = new T.Scene(),
    light = new T.DirectionalLight(0xfffafa, 2.1)
  light.position.set(-3, 7, 4)
  s.add(light, new T.HemisphereLight(0xffffff, 0xdddfff, 2))
  const c = new T.OrthographicCamera(-0.85, 0.85, 0.85, -0.85, 0.1, 50)
  c.position.set(2, 2.6, 5)
  c.lookAt(0, 0.5, 0)
  const images = []
  const size = botOnly ? 240 : 100
  renderer.setSize(size, size, false)
  for (let k = 0; k < (botOnly ? 1 : 10); k++) {
    const p = group(s)
    if (k) object(p, k)
    else robot(p, w)
    if (k === 4 || k === 1) {
      p.scale.setScalar(0.75)
      p.position.y = -0.25
    }
    if (k === 0 || k === 2) p.scale.setScalar(1.27)
    if (k === 0) p.position.y = -0.16
    if (k === 5) p.position.y = 0.1
    if (k === 3 || k === 8) p.position.y = 0.25
    renderer.render(s, c)
    images.push(canvas.toDataURL())
    s.remove(p)
  }
  resize()
  return images
}
export function rig(parent, config, color, eyeColor) {
  const root = group(parent),
    base = group(root)
  box(base, color, 0, 0, 0, 1.25, 0.45, 0.72, 0.1)
  box(base, ink, 0.6, 0, 0, 0.09, 0.34, 0.61)
  for (const z of [-0.15, 0.15])
    box(base, eyeColor || '#94ffff', 0.65, 0, z, 0.05, 0.14, 0.08)
  const parts = [base],
    len = config.length / 100
  for (let i = 0; i < config.pairs * 2; i++) {
    const p = group(root)
    box(p, ink, 0, 0, 0, 0.19, len, 0.18)
    cyl(p, color, 0, len / 2, 0, 0.145, 0.21).rotation.x = Math.PI / 2
    box(p, color, 0, -len / 2 + 0.07, 0, 0.23, 0.14, 0.2)
    parts.push(p)
  }
  return (frame) =>
    frame.forEach(([x, y, z, ...q], i) => {
      parts[i].position.set(x - 2.5, y, z)
      parts[i].quaternion.fromArray(q)
    })
}

// Share ghost materials across batches without changing the solid robot or world.
const faded = new WeakMap()
export function ghost(root, dim = true) {
  root.traverse((part) => {
    if (!part.isMesh) return
    part.userData.solid ??= part.material
    const solid = part.userData.solid
    if (!dim) {
      part.material = solid
      part.castShadow = part.receiveShadow = true
      return
    }
    if (!faded.has(solid)) {
      const m = solid.clone()
      m.transparent = true
      m.opacity = 0.17
      m.depthWrite = false
      faded.set(solid, m)
    }
    part.material = faded.get(solid)
    part.castShadow = part.receiveShadow = false
  })
}

let crownMaterial
export function crown(model) {
  if (!crownMaterial) {
    const art = document.createElement('canvas')
    art.width = 128
    art.height = 96
    const g = art.getContext('2d')
    g.lineJoin = 'round'
    g.strokeStyle = '#673414'
    g.lineWidth = 9
    g.fillStyle = '#ffdc26'
    g.beginPath()
    for (const [x, y] of [
      [10, 24],
      [42, 44],
      [64, 9],
      [86, 44],
      [118, 24],
      [102, 84],
      [26, 84],
    ])
      g.lineTo(x, y)
    g.closePath()
    g.fill()
    g.stroke()
    g.fillStyle = '#fff9bc'
    g.fillRect(35, 64, 58, 8)
    const map = new T.CanvasTexture(art)
    map.colorSpace = T.SRGBColorSpace
    crownMaterial = new T.SpriteMaterial({
      map,
      depthWrite: false,
      depthTest: false,
    })
  }
  const marker = new T.Sprite(crownMaterial)
  marker.scale.set(0.64, 0.48, 1)
  marker.position.y = 1.85
  marker.renderOrder = 50
  model.add(marker)
  return marker
}
