import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from './route'

export const tau = 2 * Math.PI
export function stream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const wood = 0x9b5037,
  timber = 0x623947,
  pale = 0xfff0cc,
  navy = 0x1f3a53,
  red = 0xdd4231,
  copper = 0xff8034,
  slate = 0x436081,
  teal = 0x227475,
  gold = 0xffbe3d

// Batch static pieces by semantic layer instead of issuing a draw per twig or roof tile.
export class Brush {
  private parts: T.BufferGeometry[] = []
  private pose = new T.Matrix4()
  private rand = stream(98765)
  frame(x: number, y: number, z: number, angle: number, draw: () => void, scale = 1) {
    const saved = this.pose
    this.pose = saved.clone().multiply(
      new T.Matrix4()
        .makeRotationY(angle)
        .scale(new T.Vector3(scale, scale, scale))
        .setPosition(x, y, z),
    )
    draw()
    this.pose = saved
  }
  paint(
    geo: T.BufferGeometry,
    color: number,
    x = 0,
    y = 0,
    z = 0,
    tilt = 0,
    yaw = 0,
    roll = 0,
    gradient = 0,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo
    g.deleteAttribute('uv')
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    const p = g.getAttribute('position')
    const rgb = new Float32Array(p.count * 3)
    const c = new T.Color(color)
    let ymin = 0,
      dy = 1
    if (gradient) {
      g.computeBoundingBox()
      const bb = g.boundingBox!
      ymin = bb.min.y
      dy = Math.max(0.0001, bb.max.y - ymin)
    }
    for (let i = 0; i < p.count; i++) {
      const k = gradient ? 1 - gradient * (1 - (p.getY(i) - ymin) / dy) : 1
      rgb[3 * i] = k * c.r
      rgb[3 * i + 1] = k * c.g
      rgb[3 * i + 2] = (k * 0.63 + 0.37) * c.b
    }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    g.applyMatrix4(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, yaw, roll, 'YXZ')).setPosition(x, y, z),
    )
    g.applyMatrix4(this.pose)
    this.parts.push(g)
  }
  box(
    color: number,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    tilt = 0,
    yaw = 0,
    roll = 0,
    gradient = 0,
  ) {
    this.paint(new T.BoxGeometry(w, h, d), color, x, y, z, tilt, yaw, roll, gradient)
  }
  round(
    color: number,
    top: number,
    bottom: number,
    h: number,
    x: number,
    y: number,
    z: number,
    sides = 10,
    gradient = 0.16,
  ) {
    this.paint(new T.CylinderGeometry(top, bottom, h, sides), color, x, y, z, 0, 0, 0, gradient)
  }
  ball(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    detail = 0,
    gradient = 0.39,
  ) {
    const g = new T.IcosahedronGeometry(1, detail)
    g.rotateY(this.rand() * tau)
      .rotateZ(this.rand() * 0.6)
      .scale(w, h, d)
    this.paint(g, color, x, y, z, 0, 0, 0, gradient)
  }
  beam(color: number, r: number, a: Point, b: Point, sides = 6, top = r) {
    const v = new T.Vector3(...a),
      w = new T.Vector3(...b)
    const dir = w.clone().sub(v)
    const geometry = new T.CylinderGeometry(top, r, dir.length(), sides).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()),
    )
    v.lerp(w, 0.5)
    this.paint(geometry, color, v.x, v.y, v.z)
  }
  face(color: number, points: Point[]) {
    const data: number[] = []
    for (let i = 1; i < points.length - 1; i++) data.push(...points[0], ...points[i], ...points[i + 1])
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(data, 3))
    this.paint(g, color)
  }
  finish(name: string, parent: T.Object3D, mat?: T.Material) {
    if (!this.parts.length) throw Error('Empty geometry layer ' + name)
    const g = mergeGeometries(this.parts)
    this.parts = []
    const mesh = new T.Mesh(
      g,
      mat ?? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide }),
    )
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}
