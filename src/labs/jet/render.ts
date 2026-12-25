import * as T from 'three'
import { studio, captureFinishes } from './studio'
import { afterburner } from './plume'
import { cinema } from './cinema'
import { coatings } from './coatings'
import type { turbofan } from './model'

// Interactive viewer and fixed-time film capture use the same lighting,
// exhaust and final display transform.
export function jetRenderer(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  engine: ReturnType<typeof turbofan>,
  compact = false,
  software = false,
) {
  const lights = studio(renderer, scene, software)
  const finishes = software ? captureFinishes(renderer, scene, engine.model, engine.finishes, lights) : null
  const surfaces = software ? null : coatings(engine.finishes)
  const post =
    !software && renderer.extensions.has('EXT_color_buffer_float') ? cinema(renderer, camera, compact) : null
  const exhaust = afterburner(scene, camera, compact, software, post?.depth)
  return {
    vector(horizontal: number, vertical: number) {
      exhaust.vector(horizontal, vertical)
    },
    draw(time: number, power: number, lit: number, film = true, wire = false) {
      const hdr = film && !wire && post !== null
      lights.set(film && !wire, time)
      surfaces?.update(power * lit, film && !wire)
      finishes?.update(film && !wire, power * lit, wire)
      const firing = exhaust.tick(time, power, wire ? 0 : lit * Math.sqrt(power), hdr)
      if (hdr) post.render(scene, exhaust.layer, time, firing)
      else renderer.render(scene, camera)
    },
    dispose() {
      post?.dispose()
      finishes?.dispose()
      surfaces?.dispose()
      exhaust.dispose()
      lights.dispose()
    },
  }
}
