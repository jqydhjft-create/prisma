import * as T from 'three'
import { walker, walkingInput } from './walk'
import { makeIsland, graybox } from './world'
import { ocean } from './water'
import { pathTo, position, stations, type Place, type Stop } from './route'
import { orbit, setup, setOrbit } from '../stage'

export interface Journey {
  visited: Stop[]
  moving: boolean
  night: boolean
  plan: boolean
  follow: boolean
  hint: string
  manual: boolean
  nearby: Stop | null
}
export const start: Journey = {
  visited: [],
  moving: false,
  night: false,
  plan: false,
  follow: false,
  manual: false,
  nearby: null,
  hint: '到渔村取灯油，启动风车放下吊桥',
}
const initialView = { yaw: 0.14, pitch: 0.49, zoom: 1 }
export function explore(
  canvas: HTMLCanvasElement,
  update: (state: Journey) => void,
  fail: () => void,
  stage = setup(canvas, fail),
) {
  const { scene, camera, renderer, signal, motion } = stage
  const world = makeIsland()
  const { architecture, avatar, boats } = world
  const { figure, legs } = avatar
  const { lamp, blades, glass, rotating } = architecture
  const plan = graybox(world)
  scene.add(world.root)
  const water = ocean(scene, world.decor)
  const sun = new T.DirectionalLight(0xffeed1, 2.32)
  sun.position.set(-14.5, 21.2, 9.3)
  const ambient = new T.HemisphereLight(0xfffbff, 0xd5c3ef, 1.564)
  const edge = new T.DirectionalLight(0xfaf7d1, 0.78)
  edge.position.set(3, 10, -10)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = stage.software ? T.BasicShadowMap : T.PCFSoftShadowMap
  sun.castShadow = true
  const shadowSize = stage.software ? 768 : 2048
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 0.5, far: 61 })
  sun.shadow.bias = -0.00034
  sun.shadow.normalBias = 0.029
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sun, ambient, edge)
  const haze = new T.Fog(0xa3eced, 42, 77)
  scene.fog = haze
  scene.background = haze.color
  const lampLight = new T.PointLight(0xffb339, 0, 6.5)
  lampLight.position.copy(lamp.position)
  scene.add(lampLight)
  const fireGlow = new T.Sprite(
    new T.SpriteMaterial({ blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
  )
  const disk = document.createElement('canvas')
  disk.width = disk.height = 160
  const ctx = disk.getContext('2d')!
  const grad = ctx.createRadialGradient(80, 80, 0, 80, 80, 80)
  grad.addColorStop(0, '#fff9c1')
  grad.addColorStop(0.17, '#ffcb55a4')
  grad.addColorStop(0.54, '#ff9a222b')
  grad.addColorStop(1, '#ff760000')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 160, 160)
  fireGlow.material.map = new T.CanvasTexture(disk)
  fireGlow.scale.setScalar(5)
  fireGlow.position.copy(lamp.position)
  world.decor.add(fireGlow)
  const lanternGlow = fireGlow.material.clone()
  for (const pt of architecture.lanterns) {
    const light = new T.Sprite(lanternGlow)
    light.position.copy(pt)
    light.scale.setScalar(1.82)
    world.decor.add(light)
  }

  const state = { ...start }
  const emit = () => {
    update({ ...state })
    stage.invalidate()
  }
  const has = (id: Stop) => state.visited.includes(id)
  const view = { ...initialView }
  const player = walker()
  const standing = figure.position.clone(),
    last = standing.clone()
  let offCenter = false
  const input = walkingInput(canvas.parentElement!, signal, interact, () => state.manual, stage.invalidate)
  const manualView = { yaw: 0, pitch: 0.659, zoom: 2.295 }
  function reportPosition() {
    const target = player.station(standing)
    let hint: string
    let nearby: Stop | null = null
    if (target?.key === 'tower' && !has('oil')) hint = '缺少灯油，回渔村补给'
    else if (target && !has(target.key)) {
      nearby = target.key
      hint = '已到' + target.name + '，可以' + target.goal
    } else if (player.blocked(standing) && lower < 1) {
      hint = has('mill') ? '吊桥正在放下' : '前方断桥，去风车启动绞盘'
    } else if (has('tower')) hint = '引航完成，可以继续探索'
    else if (has('oil') && has('mill')) hint = '穿过吊桥，沿山路前往灯塔'
    else if (has('mill')) hint = '吊桥已接通，去下层渔村取油'
    else if (has('oil')) hint = '沿台阶上山，去风车放下吊桥'
    else hint = '沿道路探索渔村和风车'
    if (nearby !== state.nearby || hint !== state.hint) {
      state.hint = hint
      state.nearby = nearby
      emit()
    }
  }
  function interact() {
    if (!state.manual || !state.nearby) return
    const point = state.nearby
    if (!has(point)) state.visited = [...state.visited, point]
    if (point === 'tower') revealBeacon()
    reportPosition()
  }
  function manual() {
    if (state.moving) return
    state.manual = !state.manual
    state.nearby = null
    input.clear()
    if (state.manual) {
      standing.copy(figure.position)
      state.plan = false
      plan.set(false)
      state.follow = true
      Object.assign(view, manualView)
      reportPosition()
    } else {
      location = player.nearest(standing, has('mill'))
      figure.position.copy(standing)
      offCenter = true
      state.follow = false
      if (state.plan) setPlan(false)
      Object.assign(view, initialView)
      inform()
    }
    emit()
    canvas.focus({ preventScroll: true })
  }
  function move(dt: number) {
    const x = input.x(),
      z = input.z()
    last.copy(standing)
    const d = player.move(standing, x, z, dt * 3.23, yaw, lower >= 1)
    stride += d * 3.34
    figure.position.copy(standing)
    if (d > 0.0001) {
      figure.rotation.y = Math.atan2(standing.x - last.x, standing.z - last.z)
      figure.position.y += 0.071 * Math.abs(Math.sin(stride))
    }
    legs[0].rotation.x = d > 0.0001 ? 0.567 * Math.sin(stride) : 0
    legs[1].rotation.x = -legs[0].rotation.x
    reportPosition()
  }
  let yaw = view.yaw,
    pitch = view.pitch,
    zoom = view.zoom,
    time = 0,
    dusk = 0,
    lower = 0
  let location: Place = 'dock',
    route: Place[] = [],
    destination: Stop = 'oil',
    along = 0,
    stride = 0
  const focus = new T.Vector3(0, 2.73, 0.44)
  const overview = focus.clone()
  function inform() {
    if (has('tower')) state.hint = '灯塔已点亮，归航的船只看见了灯光'
    else if (has('oil') && has('mill')) state.hint = '吊桥已放下，去点亮灯塔'
    else if (has('oil')) state.hint = '已取得灯油，去启动风车'
    else if (has('mill')) state.hint = '吊桥已放下，回渔村取灯油'
    else state.hint = start.hint
  }
  function revealBeacon() {
    state.night = true
    state.follow = false
    if (state.plan) {
      state.plan = false
      plan.set(false)
    }
    Object.assign(view, initialView)
  }
  function arrive() {
    if (!has(destination)) state.visited = [...state.visited, destination]
    state.moving = false
    if (destination === 'tower') revealBeacon()
    inform()
    emit()
  }
  function walk(target: Stop) {
    if (state.moving || state.manual) return
    if (target === 'tower' && (!has('mill') || !has('oil'))) {
      state.hint = !has('mill') ? '吊桥尚未放下，先去启动风车' : '还缺灯油，去渔村补给'
      emit()
      return
    }
    const next = pathTo(location, target, has('mill'))
    if (!next.length) return
    destination = target
    along = 0
    route = next.slice(1)
    if (offCenter && standing.distanceTo(position(location)) > 0.016) route.unshift(location)
    else offCenter = false
    if (!route.length) {
      arrive()
      return
    }
    state.moving = true
    state.hint = '正在前往' + stations.find((s) => s.key === target)!.name + '…'
    emit()
  }
  function setPlan(active: boolean) {
    state.plan = active
    plan.set(active)
    state.follow = state.manual && !active
    Object.assign(
      view,
      active ? { yaw: 0, pitch: 1.27, zoom: 0.957 } : state.manual ? manualView : initialView,
    )
    emit()
  }
  function home() {
    state.follow = state.manual
    Object.assign(view, state.manual ? manualView : initialView)
    if (state.plan) setPlan(false)
    else emit()
  }
  function reset() {
    Object.assign(state, start)
    offCenter = false
    input.clear()
    location = 'dock'
    route = []
    along = stride = lower = dusk = 0
    figure.position.copy(position('dock'))
    figure.rotation.y = -0.645
    blades.rotation.z = 0.47
    setPlan(false)
  }
  function follow() {
    if (state.plan) {
      setPlan(false)
      if (state.manual) return
    }
    state.follow = !state.follow
    Object.assign(
      view,
      state.follow ? (state.manual ? manualView : { yaw: -0.31, pitch: 0.48, zoom: 2.826 }) : initialView,
    )
    emit()
  }
  const badges = Array.from(canvas.parentElement!.querySelectorAll<HTMLElement>('[data-waypoint]'))
  const anchors = [
    new T.Vector3(-0.427, 3.732, 3.531),
    new T.Vector3(-7.58, 6.56, -2.36),
    new T.Vector3(8.09, 8.43, -2.48),
  ]
  const hit = new T.Vector3()
  function pick(u: number, v: number) {
    let best = 0.096,
      selected: Stop | undefined
    stations.forEach((site, i) => {
      hit.copy(anchors[i]).project(camera)
      const dist = Math.hypot((u - 0.5 - 0.5 * hit.x) * camera.aspect, v - 0.5 + 0.5 * hit.y)
      if (dist < best && hit.z < 1) {
        best = dist
        selected = site.key
      }
    })
    if (selected) walk(selected)
  }
  orbit(canvas, view, signal, { pitch: [0.114, 1.549], zoom: [0.785, 3.42] }, stage.invalidate, pick)
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (/^[1-3]$/.test(e.key)) walk(stations[+e.key - 1].key)
      if (e.key === 'Home') home()
    },
    { signal },
  )
  const dayLight = new T.Color(0xffeed1),
    eveningLight = new T.Color(0xffad6e)
  const sky = new T.Color(0xfffbff),
    eveningSky = new T.Color(0x81a1f4)
  const dayMist = new T.Color(0xa3eced),
    eveningMist = new T.Color(0xc489aa)
  const glowColor = new T.Color(0xff9a2b)
  const want = new T.Vector3(),
    from = new T.Vector3(),
    to = new T.Vector3()
  function step(dt: number) {
    const speed = motion.matches ? 22 : 4
    if (route.length) {
      from.copy(offCenter ? standing : position(location))
      to.copy(position(route[0]))
      const len = from.distanceTo(to)
      along += dt * speed
      stride += dt * speed * 3.3
      figure.rotation.y = Math.atan2(to.x - from.x, to.z - from.z)
      figure.position.lerpVectors(from, to, Math.min(along / len, 1))
      figure.position.y += 0.076 * Math.abs(Math.sin(stride))
      if (along >= len) {
        offCenter = false
        location = route.shift()!
        along = Math.max(0, along - len)
        if (!route.length) {
          figure.position.copy(to)
          arrive()
        }
      }
    }
    legs[0].rotation.x = route.length ? 0.58 * Math.sin(stride) : 0
    legs[1].rotation.x = -legs[0].rotation.x
    if (state.manual) move(dt)
    if (has('mill')) lower = Math.min(1, lower + dt * (motion.matches ? 10 : 0.81))
    world.bridge.setAngle((1 - T.MathUtils.smoothstep(lower, 0, 1)) * 0.685)
    plan.update(lower >= 1)
    if (!motion.matches) time += dt
    blades.rotation.z += motion.matches ? 0 : dt * (has('mill') ? -0.93 : -0.084)
    rotating.rotation.y = -time * 0.96
    rotating.visible = has('tower')
    world.oil.show(has('oil'), has('tower'))
    boats.forEach((v, i) => {
      v.position.y = 0.117 + Math.sin(time * 1.72 + i * 1.89) * 0.049
      v.rotation.z = Math.sin(time * 1.291 + i * 1.538) * 0.039
      v.rotation.x = Math.cos(time * 1.271 - i) * 0.047
    })
  }
  blades.rotation.z = 0.47
  stage.begin((dt) => {
    step(dt)
    const k = motion.matches ? 1 : 1 - Math.exp(-dt * 7)
    dusk = T.MathUtils.lerp(
      dusk,
      state.night && !state.plan ? 1 : 0,
      motion.matches ? 1 : 1 - Math.exp(-dt * 1.83),
    )
    const lit = has('tower') ? 1 : 0
    fireGlow.material.opacity = 0.061 + lit * 0.928
    lanternGlow.opacity = 0.016 + 0.92 * dusk
    lamp.material.emissiveIntensity = 0.24 + lit * 3.71
    lampLight.intensity = lit * (5 + dusk * 7)
    glass.emissive.copy(glowColor).multiplyScalar(dusk * 1.82)
    sun.color.lerpColors(dayLight, eveningLight, dusk)
    sun.intensity = 2.42 - dusk * 1.215
    ambient.color.lerpColors(sky, eveningSky, dusk)
    ambient.intensity = 1.641 - dusk * 0.811
    edge.intensity = 0.725 - dusk * 0.32
    haze.color.lerpColors(dayMist, eveningMist, dusk)
    yaw += (view.yaw - yaw) * k
    pitch += (view.pitch - pitch) * k
    zoom += (view.zoom - zoom) * k
    const aspect = camera.aspect
    const { clientWidth: w, clientHeight: h } = canvas
    const frameDistance = h < 405 ? 57.28 : w < 1124 ? 48.51 : 41.6
    const distance = Math.max(state.follow || state.plan ? 41.6 : frameDistance, 51.4 / aspect) / zoom
    want.copy(overview)
    if (h < 405) want.y += 0.89
    else if (w < 1124 && aspect > 1) want.y += 0.416
    if (state.follow) {
      want.copy(state.manual ? standing : figure.position)
      want.y += state.manual ? 0.926 : 1.3
    } else if (state.plan) want.set(0, 1.91, 2.39)
    focus.lerp(want, k)
    haze.near = distance + 11
    haze.far = distance + 42
    water.tick(time, dusk, state.plan, haze.color)
    setOrbit(camera, focus, distance, yaw, pitch)
    badges.forEach((badge, i) => {
      hit.copy(anchors[i]).project(camera)
      const x = (hit.x * 0.5 + 0.5) * w,
        y = (0.5 - hit.y * 0.5) * h
      const off = hit.z >= 1 || x < 17 || x > w - 17 || y < 43 || y > h - 95 || state.follow || state.manual
      if (badge.hidden !== off) badge.hidden = off
      const transform = 'translate(' + Math.round(x) + 'px, ' + Math.round(y) + 'px) translate(-50%, -50%)'
      if (!off && badge.style.transform !== transform) badge.style.transform = transform
    })
    renderer.render(scene, camera)
    return (
      !motion.matches ||
      (state.manual && Boolean(input.x() || input.z())) ||
      route.length > 0 ||
      (has('mill') && lower < 1)
    )
  })
  return {
    walk,
    setPlan,
    home,
    reset,
    follow,
    manual,
    interact,
    steer(x: number, y: number) {
      input.stick.set(x, y)
      stage.invalidate()
    },
    night() {
      state.night = !state.night
      emit()
    },
    suspend(hidden: boolean) {
      if (hidden) input.clear()
      stage.suspend(hidden)
    },
    dispose() {
      plan.dispose()
      water.dispose()
      stage.dispose()
    },
  }
}
