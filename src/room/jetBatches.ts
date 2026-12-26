import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { turbofan } from '../labs/jet/model'

// Preserve each moving assembly and the emissive liner. Bake the remaining
// finishes into two tiny palette textures so each assembly draws in one call.
export function batchEngine(engine: ReturnType<typeof turbofan>, coat: T.MeshPhysicalMaterial) {
  const finishes = Object.values(engine.finishes)
  const palette = (pixels: number[]) => {
    const map = new T.DataTexture(new Uint8Array(pixels), finishes.length, 1)
    map.needsUpdate = true
    return map
  }
  const albedo = palette(
    finishes.flatMap((m) => {
      const rgb = m.color.getHex()
      return [rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255]
    }),
  )
  albedo.colorSpace = T.SRGBColorSpace
  const surface = palette(
    finishes.flatMap((m) => [m.clearcoat, m.roughness, m.metalness, 1].map((v) => Math.round(v * 255))),
  )
  coat.setValues({
    map: albedo,
    side: T.DoubleSide,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    metalness: 1,
    roughness: 1,
    metalnessMap: surface,
    roughnessMap: surface,
    clearcoatMap: surface,
  })
  const bodies = new Map<T.Object3D, T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>[]>()
  engine.model.traverseVisible((node) => {
    if (
      !(node instanceof T.Mesh) ||
      node instanceof T.InstancedMesh ||
      !node.parent ||
      node.material === engine.finishes.hot ||
      !finishes.includes(node.material)
    )
      return
    const parts = bodies.get(node.parent) ?? []
    parts.push(node)
    bodies.set(node.parent, parts)
  })
  bodies.forEach((parts, parent) => {
    const geometries = parts.map((node) => {
      node.updateMatrix()
      const g = node.geometry.applyMatrix4(node.matrix)
      const index = finishes.indexOf(node.material)
      const u = Math.round((255 * (index + 0.5)) / finishes.length)
      const uv = new Uint8Array(2 * g.attributes.position.count).fill(u)
      g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
      return g
    })
    parent.remove(...parts)
    parent.add(new T.Mesh(mergeGeometries(geometries), coat))
    geometries.forEach((g) => g.dispose())
  })
}

// The static parts are surfaces of revolution and repeated radial features.
// Cylindrical coordinates let deflate reuse the same profile all around the
// shaft. Each block has seven 16-bit planes and a delta-coded triangle list.
export function readBodies(data: ArrayBuffer, coat: T.Material) {
  const words = new Int16Array(data)
  const view = new DataView(data)
  const parts = new Map<string, T.Mesh>()
  let offset = 0
  while (offset < words.length) {
    const name = new TextDecoder().decode(new Uint8Array(data, offset * 2, 32)).replace(/\0+$/, '')
    const count = view.getUint32(offset * 2 + 32, true)
    const length = view.getUint32(offset * 2 + 36, true)
    offset += 20
    if (!count || !length || offset + 7 * count + length > words.length) throw Error('Invalid VX-07 batch')
    const position = new Float32Array(count * 3)
    const normal = new Float32Array(count * 3)
    const uv = new Uint8Array(count * 2)
    let angle = 0
    for (let i = 0; i < count; i++) {
      const v = offset + i
      const r = words[v + count] / 16384
      angle += words[v + 2 * count]
      const a = (angle * Math.PI) / 32768
      const sin = Math.sin(a)
      const cos = Math.cos(a)
      const tangent = words[v + 4 * count] / 32767
      const radial = words[v + 5 * count] / 32767
      position[3 * i] = words[v] / 8192
      position[3 * i + 1] = -r * sin
      position[3 * i + 2] = r * cos
      normal[3 * i] = words[v + 3 * count] / 32767
      normal[3 * i + 1] = tangent * cos - radial * sin
      normal[3 * i + 2] = tangent * sin + radial * cos
      uv[2 * i] = uv[2 * i + 1] = words[v + 6 * count]
    }
    offset += 7 * count
    const indices = count >= 65536 ? new Uint32Array(length) : new Uint16Array(length)
    let index = 0
    for (let i = 0; i < length; i++) {
      index += words[offset++]
      indices[i] = index
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(position, 3))
    geometry.setAttribute('normal', new T.BufferAttribute(normal, 3))
    geometry.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
    geometry.setIndex(new T.BufferAttribute(indices, 1))
    parts.set(name, new T.Mesh(geometry, coat))
  }
  return parts
}
