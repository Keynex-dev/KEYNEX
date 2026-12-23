/* KEYNEX — 3D logo in the home page hero (plain JavaScript, no build step).
 *
 * three.js comes from assets/vendor/three-logo.min.js (only the parts used
 * here). If WebGL is missing, the device is low-powered, or anything fails to
 * load, the flat logo stays in place and gently floats instead.
 *
 * Motion, kept deliberately simple:
 *   1. entrance: rises, scales up and turns into place, fading in
 *   2. idle: a slow float and sway
 *   3. pointer: a gentle, smoothed tilt toward the mouse
 */
;(function () {
  'use strict'

  const THREE_URL = new URL('../vendor/three-logo.min.js?v=170', document.currentScript.src).href

  const stage = document.getElementById('hero-mark')
  if (!stage) return
  const flat = stage.querySelector('.hero-mark-flat')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const floatFlat = () => flat && flat.classList.add('is-floating')

  // Brand mark outline in a 640 × 320 design space (same as the SVG logo).
  const POINTS = [
    [0, 0], [253, 165], [253, 115], [300, 47], [300, 157], [320, 179], [340, 157],
    [340, 47], [387, 115], [387, 165], [640, 0], [510, 175], [477, 175], [360, 320],
    [280, 320], [163, 175], [130, 175],
  ]
  const INTRO = 1.8 // seconds
  const CAMERA_Z = 11
  const easeOut = (t) => 1 - Math.pow(1 - t, 3)
  const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt))

  function hasWebGL() {
    try {
      const c = document.createElement('canvas')
      return !!(c.getContext('webgl2') || c.getContext('webgl'))
    } catch (e) {
      return false
    }
  }
  // Few cores or data-saver: skip the 3D scene and use the flat mark instead.
  function isLowPower() {
    const conn = navigator.connection
    return (navigator.hardwareConcurrency || 8) <= 2 || !!(conn && conn.saveData)
  }

  // Window-level pointer in normalised device coords (-1..1).
  const pointer = { x: 0, y: 0 }
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    },
    { passive: true },
  )

  // Procedural studio lighting for reflections (three.js RoomEnvironment), so
  // no HDR file is needed.
  function roomEnvironment(T) {
    const scene = new T.Scene()
    const geometry = new T.BoxGeometry()
    geometry.deleteAttribute('uv')
    const roomMaterial = new T.MeshStandardMaterial({ side: T.BackSide })
    const boxMaterial = new T.MeshStandardMaterial()
    const add = (material, position, rotationY, scale) => {
      const mesh = new T.Mesh(geometry, material)
      mesh.position.set(...position)
      mesh.rotation.set(0, rotationY, 0)
      mesh.scale.set(...scale)
      scene.add(mesh)
    }
    const areaLight = (intensity) => {
      const m = new T.MeshBasicMaterial()
      m.color.setScalar(intensity)
      return m
    }
    const mainLight = new T.PointLight(0xffffff, 900, 28, 2)
    mainLight.position.set(0.418, 16.199, 0.3)
    scene.add(mainLight)
    add(roomMaterial, [-0.757, 13.219, 0.717], 0, [31.713, 28.305, 28.591])
    add(boxMaterial, [-10.906, 2.009, 1.846], -0.195, [2.328, 7.905, 4.651])
    add(boxMaterial, [-5.607, -0.754, -0.758], 0.994, [1.97, 1.534, 3.955])
    add(boxMaterial, [6.167, 0.857, 7.803], 0.561, [3.927, 6.285, 3.687])
    add(boxMaterial, [-2.017, 0.018, 6.124], 0.333, [2.002, 4.566, 2.064])
    add(boxMaterial, [2.291, -0.756, -2.621], -0.286, [1.546, 1.552, 1.496])
    add(boxMaterial, [-2.193, -0.369, -5.547], 0.516, [3.875, 3.487, 2.986])
    add(areaLight(50), [-16.116, 14.37, 8.208], 0, [0.1, 2.428, 2.739])
    add(areaLight(50), [-16.109, 18.021, -8.207], 0, [0.1, 2.425, 2.751])
    add(areaLight(17), [14.904, 12.198, -1.832], 0, [0.15, 4.265, 6.331])
    add(areaLight(43), [-0.462, 8.89, 14.52], 0, [4.38, 5.441, 0.088])
    add(areaLight(20), [3.235, 11.486, -12.541], 0, [2.5, 2.0, 0.1])
    add(areaLight(100), [0.0, 20.0, 0.0], 0, [1.0, 0.1, 1.0])
    scene.dispose = () => {
      const resources = new Set()
      scene.traverse((o) => {
        if (o.isMesh) {
          resources.add(o.geometry)
          resources.add(o.material)
        }
      })
      resources.forEach((r) => r.dispose())
    }
    return scene
  }

  function start(T) {
    const wrap = document.createElement('div')
    wrap.className = 'logo-canvas'
    wrap.style.cssText = 'position: relative; width: 100%; height: 100%; overflow: hidden; pointer-events: none'
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'display: block; width: 100%; height: 100%'
    wrap.appendChild(canvas)

    let renderer
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch (e) {
      floatFlat()
      return
    }
    stage.appendChild(wrap)
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.75))
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.ACESFilmicToneMapping

    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(30, 1, 0.1, 1000)
    camera.position.set(0, 0, CAMERA_Z)

    const lightRoom = () => {
      const pmrem = new T.PMREMGenerator(renderer)
      const room = roomEnvironment(T)
      if (scene.environment) scene.environment.dispose()
      scene.environment = pmrem.fromScene(room, 0.04).texture
      room.dispose()
      pmrem.dispose()
    }
    lightRoom()

    // Phones can take the graphics memory away while the page is in the
    // background: show the flat logo meanwhile, and rebuild when it is back.
    canvas.addEventListener('webglcontextlost', () => {
      wrap.style.visibility = 'hidden'
      if (flat) flat.classList.remove('is-hidden')
    })
    canvas.addEventListener('webglcontextrestored', () => {
      lightRoom()
      wrap.style.visibility = ''
      if (flat) flat.classList.add('is-hidden')
    })

    scene.add(new T.AmbientLight(0xffffff, 0.35))
    const sun = new T.DirectionalLight(0xffffff, 1.3)
    sun.position.set(3, 4, 6)
    scene.add(sun)
    // A soft green light drifts slowly across the mark so its bevels catch colour.
    const drift = new T.PointLight('#3fa266', 22, 11)
    scene.add(drift)

    // The KEYNEX mark, extruded from the traced outline.
    const shape = new T.Shape()
    POINTS.forEach(([x, y], i) => {
      const px = (x - 320) / 160
      const py = -(y - 160) / 160
      if (i === 0) shape.moveTo(px, py)
      else shape.lineTo(px, py)
    })
    const geometry = new T.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 6 })
    geometry.center()
    const material = new T.MeshStandardMaterial({ color: '#f2f2ee', metalness: 0.3, roughness: 0.28, envMapIntensity: 1.1, transparent: true, opacity: 0 })
    const group = new T.Group()
    group.visible = false
    group.add(new T.Mesh(geometry, material))
    scene.add(group)

    // Visible width (world units) at the logo's depth; the mark is 4 units wide
    // and the canvas bleeds past its box, so this fills ~80% of the box.
    let viewWidth = 1
    const resize = () => {
      const w = wrap.offsetWidth
      const h = wrap.offsetHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      viewWidth = 2 * Math.tan((camera.fov * Math.PI) / 360) * CAMERA_Z * camera.aspect
    }
    resize()
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(wrap)
    else window.addEventListener('resize', resize)

    // Hold the entrance until the page is uncovered (after the curtain lifts).
    let play = false
    if (window.KX) window.KX.onReady(() => (play = true))
    else play = true

    const clock = new T.Clock()
    const tilt = { x: 0, y: 0 }
    let startTime = null
    let raf = 0

    const frame = () => {
      raf = requestAnimationFrame(frame)
      const dt = clock.getDelta()
      const t = clock.elapsedTime

      const lt = reduced ? 1.2 : t * 0.35
      drift.position.set(Math.cos(lt) * 4, -1.4 + Math.sin(lt * 0.7) * 0.7, 2.5)

      if (!play) {
        group.visible = false
      } else {
        group.visible = true
        if (startTime === null) startTime = t
        const p = reduced ? 1 : Math.min(1, (t - startTime) / INTRO)
        const e = easeOut(p)
        material.opacity = Math.min(1, p * 2.2)
        if (p >= 1 && material.transparent) {
          material.transparent = false
          material.needsUpdate = true
        }
        const idle = reduced ? 0 : e
        tilt.x = damp(tilt.x, pointer.y * 0.18, 2.5, dt)
        tilt.y = damp(tilt.y, pointer.x * 0.32, 2.5, dt)
        group.position.y = (1 - e) * -0.6 + idle * Math.sin(t * 0.8) * 0.05
        group.rotation.x = -tilt.x + idle * Math.sin(t * 0.55) * 0.05
        group.rotation.y = (1 - e) * -0.9 + tilt.y + idle * Math.sin(t * 0.4) * 0.14
        group.scale.setScalar(((viewWidth * 0.5) / 4) * (0.86 + 0.14 * e))
      }
      renderer.render(scene, camera)
    }

    // Only render while the hero is (nearly) on screen.
    const run = (on) => {
      cancelAnimationFrame(raf)
      if (!on) return
      clock.getDelta() // drop the paused gap
      raf = requestAnimationFrame(frame)
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => run(entry.isIntersecting), { rootMargin: '10% 0px' }).observe(stage)
    } else {
      run(true)
    }

    // The scene is ready: fade the flat placeholder out.
    if (flat) flat.classList.add('is-hidden')
  }

  function loadThree() {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = THREE_URL
      s.onload = () => (window.KXThree ? resolve(window.KXThree) : reject(new Error('three.js did not load')))
      s.onerror = () => reject(new Error('three.js did not load'))
      document.head.appendChild(s)
    })
  }

  if (!hasWebGL() || isLowPower()) {
    floatFlat()
    return
  }
  // On the first visit the loading screen waits for the page to finish loading, so
  // the 3D library must not hold that up: fetch it once everything else is in.
  const pageLoaded = new Promise((resolve) => {
    if (document.readyState === 'complete' || document.documentElement.classList.contains('no-preload')) resolve()
    else window.addEventListener('load', resolve, { once: true })
  })
  pageLoaded.then(loadThree).then(start).catch(floatFlat)
})()
