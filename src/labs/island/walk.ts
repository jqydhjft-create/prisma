import * as T from 'three'
import { roads, position, stations, type Place } from './route'

const lanes = roads.map(([a, b, kind]) => {
  const start = position(a),
    end = position(b)
  const dx = end.x - start.x,
    dz = end.z - start.z
  return {
    a,
    b,
    kind,
    start,
    end,
    dx,
    dz,
    lengthSq: dx * dx + dz * dz,
    radius: kind === 'deck' || kind === 'bridge' ? 0.448 : 0.351,
  }
})
const stops = stations.map((info) => ({ ...info, at: position(info.key) }))

// Walkable strips are measured in plan view. Recover elevation from the same
// segment used to build the steps. A closed bridge has no traversable strip.
export function walker() {
  const candidate = new T.Vector3(),
    foot = new T.Vector3(),
    center = new T.Vector3()
  function project(point: T.Vector3, connected: boolean) {
    let min = Infinity,
      nearest = lanes[0],
      fraction = 0
    for (const lane of lanes) {
      if (!connected && lane.kind === 'bridge') continue
      const { start, end, dx, dz, lengthSq } = lane
      const t = T.MathUtils.clamp(((point.x - start.x) * dx + (point.z - start.z) * dz) / lengthSq, 0, 1)
      center.lerpVectors(start, end, t)
      const d = (point.x - center.x) ** 2 + (point.z - center.z) ** 2
      if (d < min) {
        min = d
        nearest = lane
        fraction = t
        foot.copy(center)
      }
    }
    return { lane: nearest, offset: Math.sqrt(min), fraction }
  }
  const station = (p: T.Vector3) => stops.find((s) => s.at.distanceToSquared(p) < 0.94 ** 2)
  const pivot = position('hinge')
  return {
    station,
    blocked: (p: T.Vector3) => pivot.distanceToSquared(p) < 1.18,
    nearest(point: T.Vector3, connected: boolean): Place {
      const { lane, fraction } = project(point, connected)
      return fraction <= 0.5 ? lane.a : lane.b
    },
    move(point: T.Vector3, x: number, z: number, step: number, angle: number, connected: boolean) {
      const k = step / Math.max(1, Math.hypot(x, z))
      const c = Math.cos(angle),
        s = Math.sin(angle)
      candidate.copy(point)
      candidate.x += k * (c * x + s * z)
      candidate.z += k * (c * z - s * x)
      const { lane, offset } = project(candidate, connected)
      candidate.y = foot.y
      if (offset > lane.radius) candidate.lerp(foot, 1 - lane.radius / offset)
      const distance = point.distanceTo(candidate)
      point.copy(candidate)
      return distance
    },
  }
}

export function walkingInput(
  parent: HTMLElement,
  signal: AbortSignal,
  onUse: () => void,
  enabled: () => boolean,
  wake: () => void,
) {
  const stick = new T.Vector2()
  const keys = new Set<string>()
  const active = (k: string) => Number(keys.has(k))
  const clear = () => {
    keys.clear()
    stick.set(0, 0)
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!enabled() || parent.closest('[inert]') || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.target instanceof HTMLElement && e.target.matches('input,textarea,[contenteditable]')) return
      const key = e.key.toLowerCase()
      if (!['w', 'a', 's', 'd', 'e'].includes(key)) return
      e.preventDefault()
      if (key === 'e') {
        if (!e.repeat) onUse()
      } else keys.add(key)
      wake()
    },
    { signal },
  )
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), { signal })
  window.addEventListener('blur', clear, { signal })
  document.addEventListener('visibilitychange', clear, { signal })
  return {
    stick,
    clear,
    x: () => stick.x + active('d') - active('a'),
    z: () => stick.y + active('s') - active('w'),
  }
}
