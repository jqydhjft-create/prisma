import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const tau = Math.PI * 2
export type XRA = [number, number, number]
export type Profile = [number, number][]
export type Finish = T.MeshStandardMaterial

// Each engine owns its materials. The desk preview can reduce radial
// subdivisions without affecting the full-size lab or the Blender export.
export function alloys(compact = false, radialHarness = false) {
  // A thin clear coat gives painted shells and polished machined edges a
  // second, tighter highlight. The base metal response remains in the
  // standard PBR layer, so the finish still reads correctly when the model
  // is moved between the studio and cinematic environments.
  function surface(
    name: string,
    color: number,
    metalness: number,
    roughness: number,
    clearcoat = 0,
    clearcoatRoughness = 0.18,
  ) {
    const finish = new T.MeshPhysicalMaterial({
      color,
      metalness,
      roughness,
      clearcoat,
      clearcoatRoughness,
      side: T.DoubleSide,
    })
    if (compact) finish.userData.compact = true
    if (radialHarness) finish.userData.radialHarness = true
    finish.name = name
    return finish
  }
  return {
    bright: surface('Polished steel', 0xc7d6e2, 0.93, 0.211, 0.14, 0.12),
    satin: surface('Satin titanium', 0x99a8bf, 0.88, 0.342, 0.08, 0.2),
    fin: surface('Cold rolled vanes', 0x617183, 0.86, 0.37, 0.05, 0.24),
    carbon: surface('Graphite composite', 0x182431, 0.47, 0.37, 0.28, 0.2),
    dark: surface('Blued steel', 0x394453, 0.83, 0.325, 0.1, 0.18),
    black: surface('Recesses and gaskets', 0x090e16, 0.13, 0.618, 0.08, 0.32),
    bronze: surface('Hot section alloy', 0xa17b5a, 0.94, 0.333, 0.06, 0.25),
    brass: surface('Anodized fittings', 0xe6a45f, 0.88, 0.266, 0.1, 0.16),
    white: surface('Ceramic pearl', 0xc4cfda, 0.36, 0.279, 0.35, 0.16),
    blue: surface('Petrol lacquer', 0x1f5164, 0.58, 0.253, 0.32, 0.14),
    paint: surface('Safety vermilion', 0xff5616, 0.28, 0.337, 0.42, 0.12),
    hot: surface('Ignition liner', 0x582b1a, 0.63, 0.42, 0.04, 0.3),
  }
}
export type Alloys = ReturnType<typeof alloys>
export function assembly(parent: T.Object3D, name: string) {
  const g = new T.Group()
  g.name = name
  parent.add(g)
  return g
}
// Local +X points aft. The angular datum is +Z, so a positive angle runs towards -Y.
export function polar(x: number, r: number, a: number) {
  return new T.Vector3(x, -r * Math.sin(a), r * Math.cos(a))
}
export function grid(cols: number, rows: number, point: (u: number, v: number) => T.Vector3) {
  const p: number[] = [],
    index: number[] = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      p.push(...point(i / cols, j / rows).toArray())
      const a = (cols + 1) * j + i,
        b = a + cols + 1
      if (i < cols && j < rows) index.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Keep an editable hierarchy by module and finish. Repeated pieces share their draw call.
export class Mill {
  private batches = new Map<Finish, T.BufferGeometry[]>()
  add(m: Finish, geom: T.BufferGeometry) {
    geom.deleteAttribute('uv')
    if (!geom.index) geom.setIndex(Array.from({ length: geom.getAttribute('position').count }, (_, i) => i))
    let geos = this.batches.get(m)
    if (!geos) {
      geos = []
      this.batches.set(m, geos)
    }
    geos.push(geom)
  }
  turn(m: Finish, profile: Profile, n = 104, start = 0, sweep = tau) {
    if (m.userData.compact && n >= 24) n = Math.round(n * 0.46)
    const points = profile.map(([x, r]) => new T.Vector2(r, x))
    this.add(m, new T.LatheGeometry(points, n, start, sweep).rotateZ(-Math.PI / 2))
    if (sweep < tau - 0.00001) {
      const shape = profile.map(([x, r]) => new T.Vector2(x, r))
      for (const a of [start, start + sweep]) {
        const g = new T.ShapeGeometry(new T.Shape(shape)).rotateX(Math.PI / 2 + a)
        this.add(m, g)
      }
    }
  }
  ring(
    m: Finish,
    x: number,
    r: number,
    w: number,
    depth: number,
    bevel = 0.012,
    n = 96,
    start = 0,
    sweep = tau,
  ) {
    const a = x - w / 2,
      b = x + w / 2,
      h = r - depth,
      d = Math.min(bevel, depth * 0.43, w * 0.43)
    this.turn(
      m,
      [
        [a, h + d],
        [a, r - d],
        [a + d * 0.34, r - d * 0.34],
        [a + d, r],
        [b - d, r],
        [b - d * 0.34, r - d * 0.34],
        [b, r - d],
        [b, h + d],
        [b - d, h],
        [a + d, h],
        [a, h + d],
      ],
      n,
      start,
      sweep,
    )
  }
  box(m: Finish, x: number, r: number, a: number, w: number, h: number, d: number, bevel = 0, tilt = 0) {
    const geo = bevel && !m.userData.compact ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new T.BoxGeometry(w, h, d)
    this.add(m, geo.rotateZ(tilt).translate(x, 0, r).rotateX(a))
  }
  bolt(m: Finish, x: number, r: number, a: number, size: number, height: number, axial = false, sides = 6) {
    const geo = new T.CylinderGeometry(size * 0.91, size, height, sides)
    if (axial) geo.rotateZ(-Math.PI / 2)
    else geo.rotateX(Math.PI / 2)
    this.add(m, geo.translate(x, 0, r).rotateX(a))
  }
  tube(m: Finish, size: number, points: XRA[], segments = 26, sides = 12) {
    if (m.userData.compact) {
      segments = Math.max(5, Math.ceil(segments * 0.56))
      sides = Math.min(sides, 7)
    }
    // For the desk bake, align each harness to its own radial plane before
    // sweeping. Rotated copies then share the same tube and collar profiles.
    const angle = m.userData.radialHarness ? points[0][2] : 0
    const path = new T.CatmullRomCurve3(
      points.map(([x, r, a]) => polar(x, r, a - angle)),
      false,
      'centripetal',
    )
    const tube = new T.TubeGeometry(path, segments, size, sides, false)
    this.add(m, angle ? tube.rotateX(angle) : tube)
    return { path, angle }
  }
  collar(m: Finish, line: ReturnType<Mill['tube']>, t: number, r: number, length: number, sides = 12) {
    const { path, angle } = line
    if (m.userData.compact) sides = Math.min(sides, 7)
    const rot = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), path.getTangentAt(t))
    const collar = new T.CylinderGeometry(r, r, length, sides)
      .applyQuaternion(rot)
      .translate(...path.getPointAt(t).toArray())
    this.add(m, angle ? collar.rotateX(angle) : collar)
  }
  finish(parent: T.Object3D, name: string) {
    for (const [material, parts] of this.batches) {
      const geometry = parts.length > 1 ? mergeGeometries(parts) : parts[0]
      const mesh = new T.Mesh(geometry, material)
      mesh.name = name + ' | ' + material.name
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
    }
    this.batches.clear()
  }
}
