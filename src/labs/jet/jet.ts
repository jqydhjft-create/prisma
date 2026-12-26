import * as T from 'three'
import { orbit, setup } from '../stage'
import { turbofan } from './model'
import { streamlines } from './flow'
import { sectionView } from './cutaway'
import { jetRenderer } from './render'
import { instancePetals, rig, shot } from './rig'

export const initial = {
  power: 83,
  open: false,
  paused: false,
  wire: false,
  part: 0,
  show: false,
  flow: true,
  film: true,
}
export type Controls = typeof initial

export function runJet(canvas: HTMLCanvasElement, send: (state: Controls) => void, fail: () => void) {
  const stage = setup(canvas, fail)
  const { renderer, scene, camera, signal, motion } = stage
  const compact = canvas.clientWidth < 661
  const engine = turbofan()
  const sync = instancePetals(engine)
  const picture = jetRenderer(renderer, scene, camera, engine, compact, stage.software)
  const section = sectionView(engine, renderer)
  const flow = streamlines(scene)
  scene.add(engine.model)
  const frame = rig(camera)
  const state = { ...initial, paused: motion.matches }
  const view = { ...shot(false, 0) }
  let time = 0,
    power = state.power / 100,
    open = 0,
    first = true
  let playhead = 0,
    index = -1
  let active = 0
  // The pointer steers a small two-axis vectoring offset around the projected
  // nozzle hinge. Keep a separate target so the motion eases in and never
  // snaps with the cursor.
  const targetVector = new T.Vector2()
  const vector = new T.Vector2()
  const vectorPin = new T.Vector3()
  let previousPower = state.power,
    previousPause = state.paused
  function clearVector() {
    const wasActive = targetVector.lengthSq() >= 0.000001 || canvas.classList.contains('vx-vectoring')
    targetVector.set(0, 0)
    canvas.classList.remove('vx-vectoring')
    if (wasActive) stage.invalidate()
  }
  function emit() {
    send({ ...state })
    stage.invalidate()
  }
  function stopTour() {
    if (!state.show) return
    state.show = false
    state.paused = previousPause
    state.power = previousPower
    emit()
  }
  function focus(part: number) {
    state.part = part
    const pose = shot(state.open, part)
    view.yaw = pose.yaw + Math.round((view.yaw - pose.yaw) / (Math.PI * 2)) * Math.PI * 2
    view.pitch = pose.pitch
    view.zoom = pose.zoom
    emit()
  }
  function cameraView(part: number) {
    stopTour()
    clearVector()
    focus(part)
  }
  function separate() {
    stopTour()
    clearVector()
    state.open = !state.open
    focus(0)
  }
  function throttle(value: number) {
    stopTour()
    state.power = value
    emit()
  }
  function toggleWire() {
    stopTour()
    clearVector()
    state.wire = !state.wire
    engine.wireframe(state.wire)
    emit()
  }
  function lighting() {
    if (state.wire) return
    state.film = !state.film
    emit()
  }
  function pause() {
    const paused = !state.paused
    stopTour()
    state.paused = paused
    emit()
  }
  function home() {
    stopTour()
    focus(0)
  }
  // A short scripted orbit leaves control with the viewer after the last cut.
  const sequence = [
    { at: 0, part: 0, open: false, yaw: 0.126 },
    { at: 3.1, part: 1, open: false, yaw: -0.098 },
    { at: 6.1, part: 2, open: false, yaw: 0.096 },
    { at: 9.6, part: 3, open: false, yaw: -0.122 },
    { at: 13.2, part: 4, open: false, yaw: 0.074 },
    { at: 16.8, part: 0, open: true, yaw: 0.063 },
    { at: 21.7, part: 0, open: false, yaw: -0.046 },
  ]
  function tour() {
    if (state.show) {
      stopTour()
      return
    }
    state.wire = false
    clearVector()
    engine.wireframe(false)
    previousPower = state.power
    previousPause = state.paused
    state.power = 83
    state.paused = false
    state.show = true
    playhead = 0
    index = -1
    emit()
  }
  function animateTour(dt: number) {
    playhead += dt
    if (playhead > 24.74) {
      stopTour()
      focus(0)
      return
    }
    if (index + 1 < sequence.length && playhead >= sequence[index + 1].at) {
      index++
      const cut = sequence[index]
      state.open = cut.open
      state.power = [83, 24, 36, 18, 63, 0, 83][index]
      focus(cut.part)
    }
    if (index === 3) {
      const t = T.MathUtils.smoothstep(playhead, 9.74, 12.16)
      const value = Math.round(18 + 82 * t)
      if (state.power !== value) {
        state.power = value
        emit()
      }
    }
    if (!motion.matches) view.yaw += dt * sequence[index].yaw
  }
  motion.addEventListener(
    'change',
    () => {
      if (motion.matches) {
        stopTour()
        state.paused = true
        emit()
      }
    },
    { signal },
  )
  orbit(canvas, view, signal, { pitch: [-1.39, 1.39], zoom: [0.62, 2.424] }, () => {
    stopTour()
    stage.invalidate()
  })
  const steer = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.buttons !== 0) return
    if (state.open || state.wire || state.show) {
      clearVector()
      return
    }
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    engine.vector.getWorldPosition(vectorPin)
    vectorPin.project(camera)
    if (vectorPin.z < -1 || vectorPin.z > 1) {
      clearVector()
      return
    }
    const cx = (0.5 + vectorPin.x * 0.5) * rect.width
    const cy = (0.5 - vectorPin.y * 0.5) * rect.height
    const rx = Math.max(112, rect.width * 0.245)
    const ry = Math.max(96, rect.height * 0.34)
    const x = (event.clientX - rect.left - cx) / rx
    const y = (event.clientY - rect.top - cy) / ry
    if (Math.hypot(x, y) > 1.12) {
      clearVector()
      return
    }
    targetVector.set(T.MathUtils.clamp(x, -1, 1), T.MathUtils.clamp(-y, -1, 1))
    canvas.classList.add('vx-vectoring')
    stage.invalidate()
  }
  const releaseSteer = (event: PointerEvent) => {
    if (event.pointerType && event.pointerType !== 'mouse') return
    targetVector.set(0, 0)
    stage.invalidate()
  }
  canvas.addEventListener('pointermove', steer, { signal })
  canvas.addEventListener('pointerup', steer, { signal })
  canvas.addEventListener('pointerleave', releaseSteer, { signal })
  canvas.addEventListener('pointercancel', releaseSteer, { signal })
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === ' ') {
        e.preventDefault()
        pause()
      } else if (e.key === 'Home') {
        e.preventDefault()
        home()
      } else if (e.key.toLowerCase() === 'e') separate()
      else if (e.key.toLowerCase() === 'w') toggleWire()
      else if (e.key.toLowerCase() === 'l') lighting()
      else if (/^[1-7]$/.test(e.key) && +e.key <= (state.open ? 7 : 5)) cameraView(+e.key - 1)
    },
    { signal },
  )
  // World-space labels stay attached to the exploded axial positions.
  const labels = Array.from(canvas.parentElement!.querySelectorAll<HTMLElement>('[data-module]'))
  const pin = new T.Vector3()
  const anchors = [
    [-5.981, 1.775],
    [-3.921, 1.412],
    [-0.817, 2.659],
    [1.529, 1.306],
    [3.419, 1.05],
    [6.278, 1.069],
  ]
  function projectLabels() {
    const { clientWidth: w, clientHeight: h } = canvas
    const show =
      state.open &&
      state.part === 0 &&
      open > 0.85 &&
      w > 704 &&
      h > 464 &&
      Math.abs(Math.cos(view.yaw)) > 0.79 &&
      Math.abs(view.pitch) < 0.56 &&
      view.zoom <= 1.16
    labels.forEach((button, i) => {
      const [x, y] = anchors[i]
      pin.set(x, y, 0).project(camera)
      const px = (0.5 + 0.5 * pin.x) * w,
        py = (0.5 - 0.5 * pin.y) * h
      const off = !show || py < 59 || (py < 119 && px > w - 387) || px < 41 || px > w - 41
      if (button.hidden !== off) button.hidden = off
      if (!off)
        button.style.transform =
          'translate(' + Math.round(px) + 'px,' + Math.round(py) + 'px) translate(-50%,-100%)'
    })
  }
  emit()
  stage.begin((dt) => {
    if (state.show) animateTour(dt)
    const target = state.open ? 1 : 0
    open = motion.matches ? target : open + T.MathUtils.clamp(target - open, -dt * 0.78, dt * 0.78)
    const request = state.power / 100
    power = T.MathUtils.lerp(power, request, state.paused ? 1 : 1 - Math.exp(-dt * 3.38))
    if (Math.abs(power - request) < 0.0008) power = request
    const lit = 1 - T.MathUtils.smoothstep(open, 0, 0.182)
    if (!state.paused) {
      time += dt
      const speed = Math.sqrt(power)
      active = T.MathUtils.lerp(active, speed * lit, 1 - Math.exp(-dt * 3.5))
      engine.fan.rotation.x -= dt * active * 3.775
      engine.compressor.rotation.x -= dt * active * 8.321
      engine.turbine.rotation.x -= dt * active * 8.321
    }
    vector.lerp(targetVector, 1 - Math.exp(-dt * 8.4))
    engine.aim(vector.x, vector.y, true)
    picture.vector(vector.x, vector.y)
    engine.pose(open, power * lit, vector.y, vector.x)
    section.set(!state.open && state.part === 4, state.wire)
    flow(state.paused ? 0 : dt, power, state.flow && !state.wire && !state.open && state.part === 4)
    sync()
    for (const [i, part] of engine.groups.entries())
      part.visible = !state.open || !state.part || state.part === i + 1
    const moving = frame(dt, first || motion.matches, view, state.open, state.part, canvas.clientHeight)
    if (state.open || open > 0 || first || labels.some((l) => !l.hidden)) projectLabels()
    picture.draw(time, power, lit, state.film, state.wire)
    first = false
    return (
      moving ||
      state.show ||
      open !== target ||
      (!state.paused && ((power > 0 && lit > 0) || active > 0.0001 || power !== request))
      || vector.distanceToSquared(targetVector) > 0.000001
    )
  })
  return {
    cameraView,
    separate,
    throttle,
    toggleWire,
    lighting,
    pause,
    home,
    tour,
    toggleFlow() {
      state.flow = !state.flow
      emit()
    },
    suspend: stage.suspend,
    dispose() {
      section.dispose()
      picture.dispose()
      stage.dispose()
    },
  }
}
