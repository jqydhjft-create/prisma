import * as T from 'three'
import { Brush } from './brush'
import { nodes, position, roads } from './route'
import { buildLand, buildPaths } from './coast'
import { buildVillage, boat, keeper, oilSupply } from './village'

export function makeIsland() {
  const root = new T.Group(),
    land = new T.Group(),
    decor = new T.Group()
  root.name = 'Tidewatch'
  land.name = 'Landmarks and paths'
  decor.name = 'Set dressing'
  root.add(land, decor)
  buildLand(land, decor)
  const bridge = buildPaths(land, decor)
  const architecture = buildVillage(land, decor)
  const avatar = keeper()
  const oil = oilSupply(decor, avatar.figure)
  avatar.figure.position.copy(position('dock'))
  avatar.figure.rotation.y = -0.645
  const boats = [
    boat(decor, 2.31, 7.68, 0.933, -0.32, true),
    boat(decor, -10.53, 8.11, 0.731, 0.34, false),
    boat(decor, -1.75, -15.64, 1.04, 0.37, true),
    boat(decor, 14.48, 2.87, 0.6, -0.3, false),
  ]
  root.add(avatar.figure)
  return { root, land, decor, bridge, architecture, avatar, boats, oil }
}

export function graybox(world: ReturnType<typeof makeIsland>) {
  const { land, decor, root } = world
  const gray = new T.MeshStandardMaterial({ color: 0xa8b5c7, side: T.DoubleSide, roughness: 1 })
  const hover = new T.Group()
  hover.name = 'Walk graph'
  hover.visible = false
  root.add(hover)
  const clay = new Map<T.Mesh, T.Material>()
  land.traverse((o) => {
    if (o instanceof T.Mesh) clay.set(o, o.material)
  })
  function ink() {
    return new T.MeshBasicMaterial({
      vertexColors: true,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    })
  }
  const trace = new Brush(),
    gap = new Brush()
  for (const [a, b, type] of roads) {
    const brush = type === 'bridge' ? gap : trace
    brush.beam(type === 'stairs' ? 0xff9e32 : 0x13dbff, 0.081, nodes[a], nodes[b])
  }
  Object.values(nodes).forEach(([x, y, z]) => trace.ball(0xfffbda, x, y, z, 0.16))
  trace.finish('Routes', hover, ink()).renderOrder = 2
  const bridgePath = gap.finish('Crossing', hover, ink())
  bridgePath.renderOrder = 1
  return {
    set(active: boolean) {
      clay.forEach((mat, mesh) => (mesh.material = active ? gray : mat))
      decor.visible = !active
      hover.visible = active
    },
    update(down: boolean) {
      bridgePath.visible = down
    },
    dispose() {
      clay.forEach((mat, mesh) => (mesh.material = mat))
      gray.dispose()
    },
  }
}
