// Fixed time steps keep camera moves and shader timing independent of encoding speed.
import * as T from 'three'
import { setup, setOrbit } from '../../src/labs/stage'
import { jetRenderer } from '../../src/labs/jet/render'
import { turbofan } from '../../src/labs/jet/model'
import { instancePetals } from '../../src/labs/jet/rig'
import { explore } from '../../src/labs/island/island'
import { widescreen } from './widescreen'
import '@fontsource-variable/manrope'

const { smoothstep, lerp } = T.MathUtils
const raw = document.getElementById('source')
const frame = document.getElementById('frame')
frame.width = innerWidth
frame.height = innerHeight
const ctx = frame.getContext('2d', { alpha: false })
const factor = innerWidth / 1920
const fail = () => {
  throw Error('No WebGL 2 device')
}
const stage = setup(raw, fail, true)
const { renderer, camera, scene } = stage
stage.suspend(true)
renderer.setPixelRatio(1)
renderer.setSize(innerWidth, innerHeight, false)
camera.aspect = innerWidth / innerHeight
camera.updateProjectionMatrix()
const v = new T.Vector3()
function pose(x, y, z, d, a, b) {
  setOrbit(camera, v.set(x, y, z), d, a, b)
  if (scene.fog) {
    scene.fog.near = d + 11
    scene.fog.far = d + 42
  }
}
let intro, subtitle, chapter, cut
function title(t, name, sub) {
  cut = t
  intro = name
  subtitle = sub
}
function caption(t, duration) {
  ctx.save()
  ctx.drawImage(raw, 0, 0, innerWidth, innerHeight)
  ctx.scale(factor, factor)
  const alpha = smoothstep(t - cut, 0.01, 0.4)
  const glow = ctx.createLinearGradient(0, 750, 0, 1080)
  glow.addColorStop(0, 'rgba(3,8,18,0)')
  glow.addColorStop(1, 'rgba(3,8,18,.73)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 750, 1920, 330)
  const upper = ctx.createLinearGradient(0, 0, 0, 151)
  upper.addColorStop(0, 'rgba(3,8,18,.42)')
  upper.addColorStop(1, 'rgba(3,8,18,0)')
  ctx.fillStyle = upper
  ctx.fillRect(0, 0, 1920, 151)
  ctx.shadowBlur = 18 * factor
  ctx.shadowColor = '#020711a8'
  ctx.font = '700 25px "Manrope Variable", sans-serif'
  ctx.fillStyle = '#ffffff'
  ctx.fillText('Lvsi', 78, 78)
  ctx.font = '600 18px "Manrope Variable", sans-serif'
  ctx.fillStyle = '#d9eaff'
  ctx.fillText(' /   3D PORTFOLIO       ' + chapter + '    /    02', 139, 77)
  ctx.textAlign = 'right'
  ctx.font = '500 18px "Manrope Variable", "Microsoft YaHei", sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,.85)'
  ctx.fillText('Three.js   /   WebGL 2     ·     AI 辅助开发', 1842, 1001)
  ctx.textAlign = 'left'
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 43px "Microsoft YaHei", sans-serif'
  ctx.fillText(intro, 78, 946 + (1 - alpha) * 10)
  ctx.font = 'normal 25px "Microsoft YaHei", sans-serif'
  ctx.fillStyle = '#deedff'
  ctx.fillText(subtitle, 80, 1000 + (1 - alpha) * 10)
  ctx.shadowBlur = 0
  ctx.globalAlpha = 1
  ctx.fillStyle = '#e6eeff42'
  ctx.fillRect(78, 1032, 1764, 3)
  ctx.fillStyle = chapter === '01' ? '#629eff' : '#ffdf81'
  ctx.fillRect(78, 1032, (1764 * t) / duration, 3)
  ctx.fillStyle = '#040710'
  ctx.globalAlpha = Math.max(1 - smoothstep(t, 0, 0.41), smoothstep(t, duration - 0.49, duration))
  ctx.fillRect(0, 0, 1920, 1080)
  ctx.restore()
}

function shootJet() {
  chapter = '01'
  const model = turbofan()
  scene.add(model.model)
  const sync = instancePetals(model)
  const picture = jetRenderer(renderer, scene, camera, model)
  let rotor = 0
  return (t, dt) => {
    let power = 0.27 + 0.614 * smoothstep(t, 0.43, 3.25)
    const open = smoothstep(t, 14.62, 16.516) - smoothstep(t, 18.27, 19.99)
    if (t < 4.18) {
      title(0, 'VX-07   /   喷气式发动机', '硬表面建模   ·   机械动画   ·   实时体积特效')
      pose(0.143, -0.362, 0, 12.13 - 0.259 * t, -1.015 + t * 0.099, 0.228 - 0.027 * t)
    } else if (t < 7.29) {
      title(4.18, '扇叶与进气口', '22 片扭转叶片，前缘反光勾出后掠轮廓')
      const a = t - 4.18
      pose(-2.63, 0.04, 0, 7.952 - a * 0.282, -1.8 + 0.135 * a, 0.018 + 0.028 * a)
      power = 0.172
    } else if (t < 10.57) {
      title(7.29, '机匣与管线', '用粗糙度变化和法线扰动表现拉丝与磨损')
      const a = t - 7.29
      pose(-0.622 + 0.408 * a, 0.255, 0, 4.164 + 0.085 * a, -0.318 + 0.173 * a, 0.235 - 0.088 * a)
      power = 0.292
    } else if (t < 14.26) {
      title(10.57, '尾喷口与焰流', '推力改变喷口开度和焰色，深度图控制体积尾焰的遮挡')
      const a = t - 10.57
      pose(3.445 + 0.298 * a, 0, 0, 7.312 + 0.486 * a, 0.825 - 0.171 * a, 0.174 - 0.016 * a)
      power = 0.223 + 0.777 * smoothstep(a, 0.132, 2.421)
    } else if (t < 20.08) {
      title(14.26, '结构分解', '沿轴向分成六组，上下机匣移开后露出压气机')
      const a = t - 14.26
      const w = smoothstep(t, 14.32, 16.21) - smoothstep(t, 18.654, 20.12)
      pose(-0.334, -0.312, 0, 10.513 + w * 6.83, -0.334 + 0.075 * a, 0.179 - 0.018 * a)
      power = 1 - smoothstep(a, 0.02, 0.77)
    } else {
      title(20.08, 'VX-07   /   整机', '在网页中按 L 切换光照，按 E 拆装，按 W 查看线框')
      const a = t - 20.08
      pose(0.295, -0.287, 0, 11.73 + 0.172 * a, -0.516 - 0.107 * a, 0.124 + 0.031 * a)
      power = 0.982 * smoothstep(a, 0, 0.826)
    }
    rotor += dt * Math.sqrt(power) * 2.852
    model.fan.rotation.x = -rotor
    model.compressor.rotation.x = model.turbine.rotation.x = -rotor * 1.48
    model.pose(open, power)
    sync()
    const distance = camera.position.distanceTo(v)
    camera.focus =
      t < 4.18
        ? distance - 1.88
        : t < 7.29
          ? distance - 0.28
          : t < 10.57
            ? distance - 1.22
            : t < 14.26
              ? distance - 0.2
              : t < 20.08
                ? 0
                : distance - 1.84
    picture.draw(t, power, 1 - smoothstep(open, 0, 0.04))
    caption(t, 23)
  }
}

function shootIsland() {
  chapter = '02'
  let draw, state, angle
  const tools = {
    ...stage,
    begin(next) {
      draw = next
    },
  }
  const game = explore(
    raw,
    (s) => {
      state = s
    },
    fail,
    tools,
  )
  const render = renderer.render.bind(renderer)
  renderer.render = (scene, camera) => {
    pose(...angle)
    render(scene, camera)
  }
  const figure = scene.getObjectByName('Keeper')
  let flags = 0
  return (t, dt) => {
    if (t >= 3.48 && flags === 0) {
      game.walk('oil')
      flags++
    }
    if (t >= 6.93 && flags === 1) {
      game.setPlan(true)
      game.walk('mill')
      flags++
    }
    if (t >= 9.13 && flags === 2) {
      game.setPlan(false)
      flags++
    }
    if (t >= 12.187 && flags === 3) {
      game.walk('tower')
      flags++
    }
    if (t < 3.19) {
      title(0, '潮汐岛   /   灯塔引航', '场景搭建   ·   关卡动线   ·   昼夜灯光')
      angle = [-0.59, 3.52, 0, 41.636 - 0.26 * t, -0.056 + 0.098 * t, 0.569 - 0.026 * t]
    } else if (t < 6.93) {
      title(3.19, '码头到渔村', '沿暖色道路上岸，先去渔村取灯油')
      const a = t - 3.19
      angle = [
        -2.307 + 0.328 * a,
        1.966,
        6.274 - a * 0.817,
        15.215 - a * 1.725,
        -0.45 - 0.042 * a,
        0.45 + 0.051 * a,
      ]
    } else if (t < 9.13) {
      title(6.93, '关卡灰盒', '16 个路点共用一张通行图，台阶连接上下两层')
      angle = [-0.79, 2.16, 1.281, 44.65 - (t - 6.93) * 1.16, -0.128 + 0.058 * (t - 6.93), 1.286]
    } else if (t < 12.23) {
      title(9.13, '风车与吊桥', '两扇桥面同时落下，跨海通路接通')
      const a = t - 9.13
      angle = [-2.8 + 0.61 * a, 4.714, -1.934, 22.472 - 0.899 * a, 0.369 - 0.099 * a, 0.271 + 0.036 * a]
    } else if (t < 16.047) {
      title(12.23, '过桥登塔', '跟随守塔人从风车前往东侧高地')
      const a = t - 12.23
      const f = smoothstep(a, 0.27, 3.32)
      angle = [
        lerp(-5.57, 5.172, f),
        4.269 + 0.517 * f,
        -1.328 + 0.433 * f,
        16.9 - 3.18 * f,
        -0.292 + 0.094 * a,
        0.36 + 0.094 * f,
      ]
    } else if (t < 20.1) {
      title(16.047, '点灯引航', '照明随任务进度变化，灯束扫过近海')
      const a = t - 16.047
      angle = [7.232, 8.69, -3.009, 19.376 + a * 0.394, -0.636 + a * 0.176, 0.158]
    } else {
      title(20.1, '潮汐岛   /   暮色', '暖色灯光串起渔村、风车和灯塔')
      const a = t - 20.1
      angle = [0.21, 3.414, 0, 40.678 + 0.514 * a, 0.412 - a * 0.085, 0.502 - a * 0.014]
    }
    draw(dt)
    if (t > 20 && !state?.visited.includes('tower'))
      throw Error('Incomplete route at ' + t + ' ' + JSON.stringify(state))
    caption(t, 24)
    return [figure.position.toArray(), state?.hint]
  }
}

await document.fonts.load('700 25px "Manrope Variable"')
const which = new URLSearchParams(location.search).get('project')
const renderFrame =
  which === 'wide'
    ? widescreen(stage, pose, ctx, raw, innerWidth < 1200)
    : which === 'jet'
      ? shootJet()
      : shootIsland()
window.grabFrame = (time, dt, keep = true) => {
  const debug = renderFrame(time, dt)
  if (!keep) return ''
  return { jpg: frame.toDataURL('image/jpeg', 0.973).split(',')[1], debug }
}
