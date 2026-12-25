import { MathUtils } from 'three'
import { turbofan } from '../../src/labs/jet/model'
import { instancePetals } from '../../src/labs/jet/rig'
import { jetRenderer } from '../../src/labs/jet/render'

// Six shots on 24 fps frame boundaries, with no UI or captions.
// Integrate a short shutter interval in one shot, never across an edit.
export function widescreen({ scene, camera, renderer }, pose, ctx, raw, draft) {
  const model = turbofan()
  const sync = instancePetals(model)
  const picture = jetRenderer(renderer, scene, camera, model)
  scene.add(model.model)
  const { smoothstep } = MathUtils
  const samples = draft ? 1 : 5
  const cut = [0, 3.25, 6.5, 9, 12.25, 15.25, 20]
  function draw(t) {
    const shot = cut.findIndex((s) => s > t) - 1
    const a = (t - cut[shot]) / (cut[shot + 1] - cut[shot])
    const power =
      0.29 * smoothstep(t, 1.25, 4.67) +
      0.071 * smoothstep(t, 5.1, 8.32) +
      0.639 * smoothstep(t, 10.38, 12.81)
    let roll = 0
    switch (shot) {
      case 0:
        pose(
          -2.49 + 0.587 * a,
          0.296 + 0.047 * a,
          1.22,
          2.33 + 0.96 * a,
          -0.682 + 0.37 * a,
          0.253 - 0.091 * a,
        )
        camera.focus = 1.89 + 1.04 * a
        roll = -0.162 + 0.126 * a
        break
      case 1:
        pose(-2.67, 0.11 - 0.164 * a, 0.13 - 0.13 * a, 5.13 + 3.44 * a, -1.303 - 0.503 * a, 0.127 - 0.159 * a)
        camera.focus = 4.72 + 3.51 * a
        roll = -0.15 + 0.26 * a
        break
      case 2:
        pose(-0.826 + 2.04 * a, 0.203 - 0.081 * a, 1.13, 2.49 + 0.41 * a, 0.341 - 0.538 * a, 0.11 + 0.143 * a)
        camera.focus = 2.12 + 0.52 * a
        roll = 0.113 - 0.193 * a
        break
      case 3:
        pose(3.21 + 0.71 * a, -0.043, 0.083, 5.59 + 1.584 * a, 1.281 - 0.56 * a, -0.106 + 0.278 * a)
        camera.focus = 5.28 + 1.38 * a
        roll = 0.156 - 0.101 * a
        break
      case 4:
        pose(4.62 - 0.312 * a, 0.037, 0, 5.39 + 1.32 * a, 0.312 - 0.364 * a, 0.103 - 0.179 * a)
        camera.focus = 4.91 + 1.048 * a
        roll = 0.053 - 0.136 * a
        break
      default:
        pose(0.92 - 0.641 * a, -0.18 - 0.178 * a, 0, 10.08 + 0.94 * a, -0.374 - 0.594 * a, 0.11 + 0.174 * a)
        camera.focus = 8.38 + 0.631 * a
        roll = -0.086 + 0.127 * a
    }
    camera.rotateZ(roll)
    camera.updateMatrixWorld()
    // Integral of the eased spin-up stays continuous across camera cuts.
    function revolutions(start, end) {
      const span = end - start
      const u = MathUtils.clamp((t - start) / span, 0, 1)
      return span * (u * u * u - 0.5 * u * u * u * u) + Math.max(0, t - end)
    }
    const spin = 1.61 * revolutions(1.3, 4.75) + 2.37 * revolutions(10.29, 13)
    model.fan.rotation.x = -spin
    model.turbine.rotation.x = model.compressor.rotation.x = -spin * 2.06
    model.pose(0, power)
    sync()
    picture.draw(t, power, 1)
  }
  return (t) => {
    ctx.save()
    for (let s = 0; s < samples; s++) {
      draw(t + s / (samples * 48))
      ctx.globalAlpha = 1 / (1 + s)
      ctx.drawImage(raw, 0, 0)
    }
    ctx.globalAlpha = Math.max(1 - smoothstep(t, 0, 0.58), smoothstep(t, 19.21, 19.98))
    ctx.fillStyle = '#010308'
    ctx.fillRect(0, 0, raw.width, raw.height)
    ctx.restore()
  }
}
