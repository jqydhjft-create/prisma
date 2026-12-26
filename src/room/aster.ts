import { MathUtils, Quaternion, type Object3D } from 'three'
import poses from './aster-fist.json' with { type: 'json' }

// BedroomDesk/aster-fist.py exports the same poses used in ASTER_02-Fist.blend.
// joint -> [start, end, x, y, z, w] in the compressed model's local coordinates.
const tracks: Record<string, number[][]> = poses
function readRig(root: Object3D) {
  const joints: {
    node: Object3D
    open: Quaternion
    keys: { start: number; end: number; target: Quaternion }[]
  }[] = []
  root.traverse((node) => {
    const closed = node.userData.asterClosed
    // The authored clip is a wide grasp. Reuse its wrist motion only.
    const frames =
      tracks[node.name] ?? (Array.isArray(closed) && closed.length === 4 ? [[0, 1, ...closed]] : undefined)
    if (!frames) return
    const keys = frames.map(([start, end, ...q]) => ({
      start,
      end,
      target: new Quaternion().fromArray(q).normalize(),
    }))
    joints.push({ node, open: node.quaternion.clone(), keys })
  })
  return {
    joints,
    roll: root.getObjectByName('WristRoll'),
    flex: root.getObjectByName('WristFlex'),
  }
}

const rigs = new WeakMap<Object3D, ReturnType<typeof readRig>>()

/** Normalized pointer coordinates (-1..1, positive up), grip (0..1). */
export function poseAster(root: Object3D, x: number, y: number, grip: number) {
  let rig = rigs.get(root)
  if (!rig) {
    rig = readRig(root)
    rigs.set(root, rig)
  }

  const amount = MathUtils.clamp(grip, 0, 1)
  for (const { node, open, keys } of rig.joints) {
    node.quaternion.copy(open)
    // Stagger the knuckles, then bring the thumb across the curled fingers.
    for (const { start, end, target } of keys) {
      if (amount <= start) break
      node.quaternion.slerp(target, MathUtils.smoothstep(amount, start, end))
    }
  }
  // Keep both controls inside the Blender joint limits across the grasp.
  rig.roll?.rotateY(MathUtils.clamp(x, -1, 1) * 1.05)
  rig.flex?.rotateX(-MathUtils.clamp(y, -1, 1) * 0.31)
}
