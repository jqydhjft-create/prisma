import * as T from 'three'
import type { turbofan } from './model'
import type { CapturedFinish } from './studio'

// Remove a quadrant from the casing only, keeping the rotating assembly intact.
// Share the section materials by finish, independent of transform or part count.
export function sectionView({ groups }: ReturnType<typeof turbofan>, renderer: T.WebGLRenderer) {
  const planes = [new T.Plane(new T.Vector3(0, -1, 0), 0), new T.Plane(new T.Vector3(0, 0, -1), 0)]
  type Finish = T.MeshStandardMaterial | CapturedFinish
  const originals = new Map<T.Mesh, Finish>()
  const cut = new Map<Finish, Finish>()
  for (const shell of [
    groups[0],
    groups[2].getObjectByName('Upper half')!,
    groups[3],
    groups[4].getObjectByName('Exhaust casing')!,
    groups[5],
  ]) {
    shell.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      originals.set(o, o.material)
    })
  }
  let enabled = false
  return {
    set(active: boolean, wire: boolean) {
      if (active !== enabled) {
        enabled = active
        renderer.localClippingEnabled = active
        originals.forEach((mat, mesh) => {
          if (!active) {
            mesh.material = mat
            return
          }
          let variant = cut.get(mat)
          if (!variant) {
            variant = mat.clone()
            // Material.clone() omits shader hooks. Both variants must read the
            // same finish maps and live throttle uniforms.
            variant.onBeforeCompile = mat.onBeforeCompile
            variant.customProgramCacheKey = mat.customProgramCacheKey
            variant.clippingPlanes = planes
            variant.clipIntersection = true
            variant.clipShadows = true
            cut.set(mat, variant)
          }
          mesh.material = variant
        })
      }
      if (active) {
        for (const [source, variant] of cut) {
          variant.wireframe = wire
          if (variant instanceof T.MeshStandardMaterial && source instanceof T.MeshStandardMaterial) {
            variant.emissive.copy(source.emissive)
            variant.emissiveIntensity = source.emissiveIntensity
          }
        }
      }
    },
    dispose() {
      originals.forEach((mat, mesh) => (mesh.material = mat))
      cut.forEach((m) => m.dispose())
    },
  }
}
