import * as T from 'three'
import { assembly, alloys } from './machining'
import { inlet } from './cowling'
import { fanModule, shaftModule, statorModule } from './rotors'
import { burner, compressorCase } from './casing'
import { hotCase, exhaust } from './nozzle'

export const sections = [
  { name: '进气罩', x: -2.57, shift: -3.534 },
  { name: '风扇', x: -2.64, shift: -1.28 },
  { name: '压气机', x: -0.896, shift: 0.04 },
  { name: '燃烧室', x: 0.62, shift: 0.86 },
  { name: '涡轮', x: 1.627, shift: 1.929 },
  { name: '喷口', x: 2.889, shift: 3.351 },
]

// The desk can supply pre-batched local geometry. Keep the same pivots,
// exhaust and pose code for the studio, desktop and compact models.
export function turbofan(compact = false, desk?: { bodies?: Map<string, T.Mesh> }) {
  const model = new T.Group()
  model.name = 'VX-07'
  const m = alloys(compact, !!desk)
  const groups = [
    '01 Inlet cowling',
    '02 Fan',
    '03 Compressor',
    '04 Combustor',
    '05 Turbine',
    '06 Exhaust',
  ].map((name) => assembly(model, name))
  const fan = assembly(groups[1], 'Fan rotor')
  const stator = assembly(groups[2], 'Stator')
  const compressor = assembly(groups[2], 'Compressor rotor')
  const casings = ['Upper half', 'Lower half'].map((name) => assembly(groups[2], name))
  const turbine = assembly(groups[4], 'Turbine rotor')
  const shield = assembly(groups[4], 'Exhaust casing')
  if (desk?.bodies) {
    for (const parent of [groups[0], fan, stator, compressor, ...casings, groups[3], turbine, shield]) {
      const body = desk.bodies.get(parent.name)
      if (!body) throw new Error('Missing VX-07 assembly ' + parent.name)
      parent.add(body)
    }
  } else {
    inlet(groups[0], m)
    fanModule(fan, m)
    statorModule(stator, m)
    shaftModule(compressor, m)
    casings.forEach((shell, i) => compressorCase(shell, m, !i))
    burner(groups[3], m)
    shaftModule(turbine, m, true)
    hotCase(shield, m)
  }
  const { petals, vector, drive, exhaustAxis, exitCenter } = exhaust(groups[5], m)
  const materialList = Object.values(m)
  m.hot.emissive.set(0xff5811)
  function pose(open: number, power: number, horizontal = 0, vertical = 0) {
    const spread = T.MathUtils.smoothstep(open, 0, 0.82)
    const split = T.MathUtils.smoothstep(open, 0.212, 1)
    groups.forEach((group, i) => (group.position.x = sections[i].shift * spread))
    stator.position.x = -0.815 * spread
    casings.forEach((shell, i) => (shell.position.y = (i ? -1 : 1) * 1.36 * split))
    shield.position.x = 1.08 * split
    drive(power, horizontal, vertical)
    m.hot.emissiveIntensity = power * 4.58
    m.hot.emissive.lerpColors(ember, blue, T.MathUtils.smoothstep(power, 0.41, 0.83))
  }
  const ember = new T.Color(0xff5811),
    blue = new T.Color(0x5396ff)
  pose(0, 0)
  return {
    model,
    finishes: m,
    fan,
    compressor,
    turbine,
    petals,
    groups,
    pose,
    exhaustAxis,
    exitCenter,
    vector,
    wireframe(active: boolean) {
      for (const mat of materialList) mat.wireframe = active
    },
  }
}
