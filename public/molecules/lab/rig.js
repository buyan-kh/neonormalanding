import * as T from 'three'
import { OrbitControls } from '/lab/vendor/OrbitControls.js'
import load from '/lab/vendor/mujoco.js'

const V = (...xyz) => new T.Vector3(...xyz)
const mix = (a, b, t) => a + (b - a) * t
function ease(t, a, b) {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return u * u * u * (10 + u * (-15 + 6 * u))
}
const lane = [1.13, 2.48],
  docks = [0.22, 3.81],
  home = -2.25
const slot = (i) => [-4.74 + (i % 2) * 1.04, 1.07, -1.26 + Math.floor(i / 2) * 0.88]
// Dispatch ticks 1,2,4,5. Unload, return and lift occur 3,2,1 ticks before storage.
function phase(t, d) {
  const left = d - t
  return Math.min(
    t,
    left <= 1 ? left : left <= 2 ? 1 + 3 * (left - 1) : left <= 3 ? 4 + left - 2 : 5 + left - 3,
  )
}
const idle = [home, home, -4.18, 2.28, 0.1]
async function drives() {
  const mj = await load()
  // Dynamic slide actuators for two shuttles and the three gantry axes.
  const axes = ['1 0 0', '1 0 0', '1 0 0', '0 0 1', '0 1 0']
  const xml =
    '<mujoco><option timestep=".01" gravity="0 0 0" integrator="implicitfast"/><worldbody>' +
    axes
      .map(
        (axis, i) =>
          `<body><joint type="slide" name="d${i}" axis="${axis}"/><inertial pos="0 0 0" mass="1" diaginertia="1 1 1"/></body>`,
      )
      .join('') +
    '</worldbody><actuator>' +
    axes.map((_, i) => `<position joint="d${i}" kp="6400" kv="160"/>`).join('') +
    '</actuator></mujoco>'
  const model = mj.MjModel.from_xml_string(xml),
    data = new mj.MjData(model)
  const cache = new Map()
  return (i, k, d, t) => {
    const key = [i, k, d].join('/')
    if (!cache.has(key)) {
      mj.mj_resetData(model, data)
      data.qpos.set(idle)
      const frames = []
      const [x, y, z] = slot(i)
      for (let f = 0; f <= d * 100; f++) {
        const time = f / 100,
          left = d - time

        const ctrl = idle.slice()
        const liftTime = Math.min(
          time,
          left <= 1 ? left : left <= 1.5 ? 1 + 2 * (left - 1) : 2 + (left - 1.5) * 2,
        )
        const get = ease(liftTime, 0, 0.43),
          travel = ease(liftTime, 1.22, 1.72)
        const park = ease(liftTime, 2.25, 2.8)
        ctrl[2] = mix(mix(mix(idle[2], x, get), home, travel), idle[2], park)
        ctrl[4] = mix(mix(mix(idle[4], z, get), lane[k], travel), idle[4], park)
        ctrl[3] =
          2.28 -
          (2.28 - y) * (ease(liftTime, 0.42, 0.87) - ease(liftTime, 1, 1.22)) -
          1.6 * (ease(liftTime, 1.69, 1.92) - ease(liftTime, 2, 2.23))
        ctrl[k] = mix(home, docks[k], ease(Math.min(time, 2 + (left - 1.5) * 4), 2.18, 3.82))
        data.ctrl.set(ctrl)
        mj.mj_step(model, data)
        frames.push(Array.from(data.qpos))
      }
      cache.set(key, frames)
    }
    return cache.get(key)[Math.round(t * 100)]
  }
}

export async function rig(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 100)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.enablePan = false
  controls.maxPolarAngle = 1.48
  controls.minZoom = 0.7
  controls.maxZoom = 3
  let dirty = true,
    lastEvent,
    lastTime,
    lastLight
  controls.addEventListener('change', () => {
    dirty = true
  })
  const reset = () => {
    dirty = true
    camera.position.set(6.8, 10.1, 18)
    camera.zoom = 1
    controls.target.set(0, 1.1, 0)
    camera.updateProjectionMatrix()
    controls.update()
  }
  reset()
  const sun = new T.DirectionalLight(0xfff7e5, 2.35)
  sun.position.set(-6, 12, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -10, right: 10, bottom: -10, top: 10, near: 1, far: 35 })
  sun.shadow.normalBias = 0.015
  sun.shadow.bias = -0.00025
  scene.add(new T.HemisphereLight(0xe5f2ff, 0xffebd6, 1.8), sun)
  const light = new T.DirectionalLight(0xb8ddff, 1.4)
  light.position.set(1, 4, -6)
  scene.add(light)
  const cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(1, 1, 1, 24)
  const ink = 0x203047,
    white = 0xf5f6f4,
    grey = 0x92a3b4,
    metal = 0x536375,
    blue = 0x205fe4,
    readyLight = 0x409fff,
    orange = 0xfb803a
  const glass = new T.MeshPhysicalMaterial({
    color: 0x77cced,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    roughness: 0.2,
    side: T.DoubleSide,
  })
  const mats = new Map()
  function mat(c) {
    if (c.isMaterial) return c
    if (!mats.has(c))
      mats.set(
        c,
        new T.MeshStandardMaterial({ color: c, roughness: 0.48, metalness: c === metal ? 0.45 : 0.09 }),
      )
    return mats.get(c)
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    return g
  }
  function box(p, x, y, z, w, h, d, c, shape = cube) {
    const obj = new T.Mesh(shape, mat(c))
    obj.scale.set(w, h, d)
    obj.position.set(x, y, z)
    p.add(obj)
    obj.castShadow = c !== glass && h > 0.04
    obj.receiveShadow = c !== glass
    return obj
  }
  const tube = (p, x, y, z, r, h, c) => box(p, x, y, z, r, h, r, c, cyl)
  function text(p, str, x, y, z, w, h, bg = '#15283d', color = 'white', flat = false) {
    const cv = document.createElement('canvas')
    cv.width = 512
    cv.height = 128
    const ctx = cv.getContext('2d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 128)
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.font = 'bold 66px monospace'
    ctx.fillText(str, 256, 87, 487)
    const map = new T.CanvasTexture(cv)
    map.colorSpace = T.SRGBColorSpace
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
    p.add(m)
    m.position.set(x, y, z)
    if (flat) m.rotation.x = -Math.PI / 2
    return m
  }
  // Raised floor, power trenches and rear service gallery.
  const floor = box(scene, 0, -0.32, 0, 70, 0.04, 70, new T.ShadowMaterial({ opacity: 0.14 }))
  floor.castShadow = false
  box(scene, 0, -0.16, 0, 12.7, 0.27, 7.68, ink)
  box(scene, 0, -0.06, 0, 12.8, 0.12, 7.8, grey)
  for (let x = -6; x < 6; x++)
    for (let z = -4; z < 4; z++)
      box(scene, (x + 0.5) * 1.06, 0.01, (z + 0.5) * 0.97, 1.05, 0.02, 0.958, 0xd7dfe5)
  for (const x of [-6.24, 6.24]) box(scene, x, 0.09, -0.05, 0.08, 0.14, 7.6, white)
  box(scene, 0, 1.54, -3.76, 12.68, 3.05, 0.14, white)
  for (let j = 0; j < 14; j++) {
    const x = -5.85 + j * 0.9
    box(scene, x, 1.6, -3.66, 0.877, 2.8, 0.06, j % 4 === 0 ? 0xb7c8d6 : 0xdbe2e6)
    box(scene, x, 0.65, -3.37, 0.87, 1.21, 0.53, white)
    for (let i = 0; i < 4; i++) box(scene, x, 0.37 + i * 0.2, -3.096, 0.55, 0.032, 0.022, grey)
    box(scene, x, 1.33, -3.35, 0.898, 0.11, 0.68, ink)
    if (j % 3 === 0) {
      box(scene, x, 2.15, -3.53, 0.66, 0.79, 0.21, metal)
      box(scene, x, 2.16, -3.41, 0.54, 0.6, 0.045, ink)
      for (let i = 0; i < 5; i++)
        box(
          scene,
          x - 0.07,
          1.97 + i * 0.092,
          -3.38,
          0.23 + i * 0.031,
          0.019,
          0.018,
          i === 1 ? orange : 0x71baff,
        )
    }
  }
  for (let j = 0; j < 3; j++)
    tube(scene, 0, 2.79 + j * 0.102, -3.48, 0.037, 12.4, [metal, blue, grey][j]).rotation.z = Math.PI / 2
  for (const x of [-5.9, -2.25, 1.55, 5.85]) {
    box(scene, x, 1.64, -3.39, 0.13, 3.22, 0.14, metal)
    box(scene, x, 2.76, -3.37, 0.18, 0.08, 0.28, orange)
  }
  box(scene, 0, 3.18, -3.65, 12.8, 0.2, 0.44, white)
  text(scene, 'N / 01', -4.12, 2.18, -3.38, 1.35, 0.42)
  const plates = []
  for (let i = 0; i < 8; i++) {
    const [x, y, z] = slot(i)
    box(scene, x, 0.52, z, 1, 0.94, 0.83, white)
    box(scene, x, 0.99, z, 0.94, 0.1, 0.77, ink)
    for (let j = 0; j < 4; j++) box(scene, x, 0.22 + j * 0.19, z + 0.42, 0.88, 0.154, 0.04, grey)
    const p = group(scene, x, y, z)
    plates.push(p)
    box(p, 0, 0, 0, 0.77, 0.09, 0.54, orange)
    box(p, 0, 0.06, 0, 0.69, 0.04, 0.48, ink)
    for (let a = -2; a <= 2; a++)
      for (let b = -1; b <= 1; b++) tube(p, a * 0.125, 0.092, b * 0.128, 0.049, 0.048, 0xaad9ff)
    text(p, 'N0' + (i + 1), 0, 0.01, 0.274, 0.38, 0.09)
  }
  // Archive bridge with dual guide beams, moving trolley and telescoping fork.
  for (const x of [-5.69, -1.6])
    for (const z of [-2.06, 3.06]) {
      box(scene, x, 1.56, z, 0.105, 3.05, 0.105, metal)
      box(scene, x, 0.23, z, 0.24, 0.41, 0.24, white)
      box(scene, x, 2.86, z, 0.19, 0.26, 0.21, blue)
    }
  for (const x of [-5.69, -1.6]) box(scene, x, 3.04, 0.5, 0.19, 0.16, 5.3, white)
  for (const z of [-2.06, 3.06]) box(scene, -3.64, 3.06, z, 4.26, 0.17, 0.17, white)
  text(scene, '01  ARCHIVE', -3.68, 3.064, 3.151, 1.61, 0.197)
  const bridge = group(scene),
    lift = group(scene)
  box(bridge, -3.64, 2.92, 0, 4.16, 0.14, 0.16, metal)
  box(bridge, -3.64, 2.86, 0.086, 4.15, 0.055, 0.02, orange)
  const shaft = box(scene, 0, 0, 0, 0.098, 1, 0.095, metal)
  box(lift, 0, 0.245, 0, 0.38, 0.24, 0.35, blue)
  for (const a of [-1, 1]) box(lift, a * 0.39, 0.088, 0, 0.052, 0.22, 0.39, ink)
  const carts = [],
    arms = [],
    beams = [],
    lamps = []
  function rod(r, c) {
    const m = tube(scene, 0, 0, 0, r, 1, c)
    return (a, b) => {
      m.position.lerpVectors(a, b, 0.5)
      m.scale.y = a.distanceTo(b)
      m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
    }
  }
  for (let k = 0; k < 2; k++) {
    const x = docks[k],
      z = lane[k],
      accent = k ? orange : blue
    const cart = group(scene, home, 0, z)
    carts.push(cart)
    box(cart, 0, 0.24, 0, 1.13, 0.32, 0.84, ink)
    box(cart, 0, 0.43, 0, 1.17, 0.26, 0.89, white)
    box(cart, 0, 0.59, 0, 0.95, 0.1, 0.73, metal)
    box(cart, 0, 0.49, 0.454, 1.13, 0.065, 0.02, accent)
    text(cart, k ? 'C 02' : 'C 01', 0, 0.28, 0.43, 0.41, 0.147)
    for (const side of [-1, 1]) {
      for (const dx of [-0.36, 0.36])
        tube(cart, dx, 0.17, side * 0.4, 0.145, 0.08, metal).rotation.x = Math.PI / 2
      box(scene, (home + x) / 2, 0.027, z + side * 0.55, x - home + 1.55, 0.012, 0.042, accent)
    }
    for (let i = home; i <= x; i += 0.55) box(scene, i, 0.027, z, 0.28, 0.01, 0.045, white)
    const cab = group(scene, x, 0, -1.68)
    box(cab, 0, 0.51, 0, 2.94, 0.96, 2.08, white)
    box(cab, 0, 0.12, 0, 2.88, 0.16, 2.04, ink)
    for (let j = -1; j <= 1; j++) {
      box(cab, j * 0.95, 0.58, 1.05, 0.924, 0.7, 0.03, 0xc8d3dc)
      box(cab, j * 0.95, 0.76, 1.09, 0.34, 0.047, 0.03, metal)
    }
    box(cab, 0, 1.02, 0, 3.05, 0.1, 2.17, metal)
    for (const s of [-1, 1]) {
      box(cab, s * 1.45, 1.9, 0, 0.06, 1.64, 2.06, glass)
      for (const d of [-1, 1]) box(cab, s * 1.45, 1.87, d * 0.99, 0.073, 1.67, 0.09, white)
      box(cab, s * 1.12, 1.87, 1.0, 0.59, 1.53, 0.044, glass)
    }
    // Open transfer slot between the two glass safety panels.
    box(cab, 0, 2.69, 0, 3.07, 0.2, 2.2, white)
    box(cab, 0, 2.59, 1.1, 3.08, 0.066, 0.042, accent)
    text(cab, k ? '03  SPECTRA' : '02  OPTICS', 0, 2.71, 1.106, 1.48, 0.22)
    box(cab, 0, 1.14, 0.53, 1.2, 0.14, 0.88, ink)
    box(cab, 0, 1.87, -0.48, 1.64, 1.3, 0.58, white)
    box(cab, 0, 1.98, -0.14, 1.37, 0.38, 0.36, metal)
    const beam = box(
      cab,
      0,
      1.52,
      0.55,
      0.82,
      0.55,
      0.028,
      new T.MeshBasicMaterial({ color: 0x65bfff, transparent: true, opacity: 0.65 }),
    )
    beams.push(beam)
    const lamp = tube(cab, 1.22, 2.99, 0.74, 0.075, 0.26, new T.MeshBasicMaterial({ color: readyLight }))
    lamps.push(lamp)
    box(cab, -1.08, 1.77, 1.1, 0.68, 0.51, 0.09, ink)
    text(cab, k ? 'B / ±0' : 'A / ±1', -1.08, 1.83, 1.16, 0.59, 0.21, '#123145', '#91caff')
    for (let j = 0; j < 5; j++)
      box(cab, -1.29 + j * 0.1, 1.63, 1.155, 0.052, 0.04, 0.02, j === 0 ? orange : blue)
    const base = V(x + 1.12, 1.04, 0.48)
    tube(scene, base.x, 0.45, base.z, 0.37, 0.85, white)
    tube(scene, base.x, 0.9, base.z, 0.32, 0.18, ink)
    const upper = rod(0.142, white),
      lower = rod(0.119, accent)
    const joints = [0.23, 0.208, 0.15].map((r) => tube(scene, 0, 0, 0, r, 0.28, ink))
    const hand = group(scene)
    box(hand, 0, 0.26, 0, 0.51, 0.23, 0.28, white)
    const fingers = [-1, 1].map((sign) => box(hand, sign * 0.401, 0.08, 0, 0.045, 0.22, 0.28, metal))
    box(hand, 0, 0.2, 0, 0.94, 0.072, 0.19, ink)
    const cable = rod(0.024, ink)
    const trim = rod(0.152, accent)
    arms.push((target, open) => {
      const end = target.clone().add(V(0, 0.42, 0)),
        dir = end.clone().sub(base).normalize()
      const up = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize()
      const elbow = base
        .clone()
        .lerp(end, 0.5)
        .addScaledVector(up, Math.sqrt(Math.max(0, 1.42 ** 2 - base.distanceToSquared(end) / 4)))
      upper(base, elbow)
      lower(elbow, end)
      trim(base.clone().lerp(elbow, 0.2), base.clone().lerp(elbow, 0.33))
      cable(elbow.clone().add(V(0, 0.144, 0)), end.clone().add(V(0, 0.144, 0)))
      fingers.forEach((f, n) => (f.position.x = (n ? 1 : -1) * (0.411 + open * 0.1)))
      const axis = V(-dir.z, 0, dir.x).normalize()
      ;[base, elbow, end].forEach((v, i) => {
        joints[i].position.copy(v)
        joints[i].quaternion.setFromUnitVectors(V(0, 1, 0), axis)
      })
      hand.position.copy(target)
    })
  }
  const sim = await drives()
  const resize = () => {
    dirty = true
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      aspect = w / h
    renderer.setSize(w, h, false)
    const half = Math.max(5.35, 7.55 / aspect)
    Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half })
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  function draw(e, elapsed, ready = []) {
    controls.update()
    const light = ready.join()
    if (!dirty && lastEvent === e && lastTime === elapsed && light === lastLight) return
    lastLight = light
    lastEvent = e
    lastTime = elapsed
    dirty = false
    const k = e?.station === 'B' ? 1 : 0,
      i = e ? Number(e.plate.slice(1)) - 1 : -1
    const d = e ? e.end - e.start : 10,
      t = Math.min(d, Math.max(0, elapsed)),
      a = phase(t, d)
    const q = e ? sim(i, k, d, t) : idle
    bridge.position.z = q[4]
    lift.position.set(q[2], q[3], q[4])
    shaft.position.set(q[2], (q[3] + 3.1) / 2, q[4])
    shaft.scale.y = 3.1 - q[3]
    plates.forEach((p, j) => p.position.set(...slot(j)))
    carts.forEach((cart, j) => {
      cart.position.x = q[j]
      const active = e && j === k
      const move = active ? ease(a, 4.15, 4.83) : 0
      const grab = active ? ease(a, 3.65, 4) : 0
      const y =
        mix(1.54, 0.68, grab) +
        0.93 * (active ? ease(a, 4, 4.24) : 0) -
        0.36 * (active ? ease(a, 4.79, 5) : 0)
      const target = V(docks[j], y, mix(lane[j], -1.15, move))
      const release = active ? ease(a, 5, 5.35) : 0
      const hand = target.clone().add(V(0, 0.21 * release, 0.58 * release))
      arms[j](hand, active ? 1 - ease(a, 3.93, 4) + release : 1)
      beams[j].visible = !!active && a >= 5
      beams[j].position.z = 0.53 + Math.sin(t * 6) * 0.25
      lamps[j].material.color.set(
        active ? (e.value === null && t >= d - 4 ? 0xff4433 : 0xffb52f) : ready[j] ? 0xd26d35 : readyLight,
      )
      if (active && a >= 1) {
        const plate = plates[i]
        if (t < 2 || d - t <= 1.5) plate.position.copy(lift.position)
        else if (t < 4 || d - t <= 2) plate.position.set(q[j], 0.68, lane[j])
        else plate.position.copy(target)
      }
    })
    renderer.render(scene, camera)
  }
  function focus(name) {
    if (name === 'Overview') return reset()
    const target = name === 'Archive' ? V(-3.72, 1.5, 0.5) : V(docks[name === 'Scanner A' ? 0 : 1], 1.35, 0)
    camera.position.copy(target).add(V(-5, 8, 17))
    controls.target.copy(target)
    camera.zoom = 1.78
    camera.updateProjectionMatrix()
    controls.update()
    dirty = true
  }
  return {
    draw,
    reset,
    focus,
    zoom: (v) => {
      dirty = true
      camera.zoom = Math.min(3, Math.max(0.7, camera.zoom * v))
      camera.updateProjectionMatrix()
    },
  }
}
