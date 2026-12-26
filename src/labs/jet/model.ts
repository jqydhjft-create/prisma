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

export function turbofan(compact = false) {
  const model = new T.Group()
  model.name = 'VX-07'
  const m = alloys(compact)
  const groups = [
    '01 Inlet cowling',
    '02 Fan',
    '03 Compressor',
    '04 Combustor',
    '05 Turbine',
    '06 Exhaust',
  ].map((name) => assembly(model, name))
  inlet(groups[0], m)
  const fan = assembly(groups[1], 'Fan rotor')
  fanModule(fan, m)
  const stator = assembly(groups[2], 'Stator')
  statorModule(stator, m)
  const compressor = assembly(groups[2], 'Compressor rotor')
  shaftModule(compressor, m)
  const casings = ['Upper half', 'Lower half'].map((name, i) => {
    const c = assembly(groups[2], name)
    compressorCase(c, m, !i)
    return c
  })
  burner(groups[3], m)
  const turbine = assembly(groups[4], 'Turbine rotor')
  shaftModule(turbine, m, true)
  const shield = assembly(groups[4], 'Exhaust casing')
  hotCase(shield, m)
  const { petals, vector, updateActuators } = exhaust(groups[5], m)
  const materialList = Object.values(m)
  m.hot.emissive.set(0xff5811)
  // Vectoring is expressed as two small nozzle-axis deflections. The petals
  // rotate around their radial hinges with a sinusoidal offset so the throat
  // opens asymmetrically while the upstream hot section stays fixed.
  function pose(open: number, power: number, vectorY = 0, vectorZ = 0) {
    const spread = T.MathUtils.smoothstep(open, 0, 0.82)
    const split = T.MathUtils.smoothstep(open, 0.212, 1)
    groups.forEach((group, i) => (group.position.x = sections[i].shift * spread))
    stator.position.x = -0.815 * spread
    casings.forEach((shell, i) => (shell.position.y = (i ? -1 : 1) * 1.36 * split))
    shield.position.x = 1.08 * split
    const vector = T.MathUtils.clamp(vectorY, -1, 1) * 0.074
    const lateral = T.MathUtils.clamp(vectorZ, -1, 1) * 0.074
    petals.forEach((petal, i) => {
      const angle = (i * Math.PI * 2) / petals.length
      petal.rotation.y = 0.102 - 0.129 * power + vector * Math.cos(angle) + lateral * Math.sin(angle)
    })
    updateActuators()
    m.hot.emissiveIntensity = power * 4.58
    m.hot.emissive.lerpColors(ember, blue, T.MathUtils.smoothstep(power, 0.41, 0.83))
  }
  function aim(horizontal: number, vertical: number, deferActuatorUpdate = false) {
    vector.rotation.set(
      0,
      T.MathUtils.clamp(horizontal, -1, 1) * 0.14,
      T.MathUtils.clamp(vertical, -1, 1) * 0.14,
    )
    if (!deferActuatorUpdate) updateActuators()
  }
  const ember = new T.Color(0xff5811),
    blue = new T.Color(0x5396ff)
  pose(0, 0)
  aim(0, 0, true)
  return {
    model,
    finishes: m,
    fan,
    compressor,
    turbine,
    petals,
    groups,
    pose,
    aim,
    vector,
    wireframe(active: boolean) {
      for (const mat of materialList) mat.wireframe = active
    },
  }
}
