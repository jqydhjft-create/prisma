import { Vector3 } from 'three'

// A single walk graph is used to build the stairs, draw the blockout and steer the keeper.
// x,z are the plan coordinates. Heights are the walking surface, not the character origin.
export type Point = [number, number, number]
export const nodes = {
  dock: [-2.3, 0.57, 9.25],
  landing: [-2.3, 0.57, 7.25],
  steps: [-2.3, 1.32, 6],
  square: [-2.3, 1.32, 4.02],
  oil: [-0.962, 1.32, 3.45],
  upper: [-2.39, 1.32, 2.247],
  lookout: [-4.47, 3.62, 0.98],
  bend: [-4.64, 1.32, 2.75],
  west: [-6.65, 3.62, 1.28],
  mill: [-6.65, 3.62, -1.1],
  fork: [-4.5, 3.62, -1.65],
  hinge: [-2.38, 3.62, -1.65],
  gate: [3.2, 3.62, -1.65],
  ridge: [4.65, 3.62, 0.59],
  top: [7.42, 5.46, -0.95],
  tower: [7.42, 5.46, -1.87],
} satisfies Record<string, Point>
export type Place = keyof typeof nodes
export type Stop = 'oil' | 'mill' | 'tower'
export const stations = [
  { key: 'oil', name: '渔村', goal: '取灯油', label: '油罐' },
  { key: 'mill', name: '风车', goal: '放下吊桥', label: '风车' },
  { key: 'tower', name: '灯塔', goal: '点亮灯塔', label: '灯塔' },
] as const
export type Edge = [Place, Place, 'path' | 'stairs' | 'deck' | 'bridge']
export const roads: Edge[] = [
  ['dock', 'landing', 'deck'],
  ['landing', 'steps', 'stairs'],
  ['steps', 'square', 'path'],
  ['square', 'oil', 'path'],
  ['oil', 'upper', 'path'],
  ['upper', 'lookout', 'stairs'],
  ['lookout', 'fork', 'path'],
  ['square', 'bend', 'path'],
  ['bend', 'west', 'stairs'],
  ['west', 'mill', 'path'],
  ['mill', 'fork', 'path'],
  ['fork', 'hinge', 'path'],
  ['hinge', 'gate', 'bridge'],
  ['gate', 'ridge', 'path'],
  ['ridge', 'top', 'stairs'],
  ['top', 'tower', 'path'],
]
export const position = (id: Place) => new Vector3(...nodes[id])
export const distance = (a: Place, b: Place) => position(a).distanceTo(position(b))

export function pathTo(from: Place, to: Place, bridgeDown: boolean) {
  const prev = new Map<Place, Place>()
  const costs = new Map<Place, number>([[from, 0]])
  const queue = new Set<Place>([from])
  while (queue.size) {
    const next = [...queue].sort((a, b) => costs.get(a)! - costs.get(b)!)[0]
    queue.delete(next)
    if (next === to) break
    for (const [a, b, kind] of roads) {
      if (kind === 'bridge' && !bridgeDown) continue
      const neighbor = next === a ? b : next === b ? a : null
      if (!neighbor) continue
      const cost = costs.get(next)! + distance(next, neighbor)
      if (cost < (costs.get(neighbor) ?? Infinity)) {
        costs.set(neighbor, cost)
        prev.set(neighbor, next)
        queue.add(neighbor)
      }
    }
  }
  if (!costs.has(to)) return []
  const route = [to]
  while (route[0] !== from) route.unshift(prev.get(route[0])!)
  return route
}
