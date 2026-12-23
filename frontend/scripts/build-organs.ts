/**
 * Makes the organs of the start page: `node scripts/build-organs.ts`. The result
 * is committed in src/assets/organs, so this runs only after a change here.
 *
 * No 3D model is used. Every organ is a formula, a signed distance function that
 * says how far a point is from the surface (negative inside). The cells are then
 * spread evenly over that surface.
 *
 * Axes: x to the right of the viewer, y up, z towards the viewer. An organ is
 * seen from the front, so the left side of the body is on the right.
 */
import { writeFileSync } from 'node:fs'
import {
  CELL_COUNT,
  hex,
  packCells,
  seededRandom,
  type Colour,
  type Vec,
} from '../src/scene/cells.ts'

type OrganId = 'cvd' | 't2d' | 'ckd' | 'fld'

/** A part of an organ: its distance function and the colour of its cells. */
interface Part {
  distance: (x: number, y: number, z: number) => number
  colour: Colour | ((x: number, y: number, z: number) => Colour)
}

interface Organ {
  parts: Part[]
  /** Width of the soft seam between two parts. */
  seam: number
  /** Brings the organ to the size of its box. */
  fit: number
  centre: Vec
}

function blend(from: Colour, to: Colour, share: number): Colour {
  const s = Math.min(1, share) ** 2
  return [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * s) as unknown as Colour
}

function smoothMin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

function sphere([cx, cy, cz]: Vec, r: number) {
  return (x: number, y: number, z: number) => Math.hypot(x - cx, y - cy, z - cz) - r
}

function ellipsoid([cx, cy, cz]: Vec, [rx, ry, rz]: Vec) {
  return (x: number, y: number, z: number) => {
    const px = x - cx
    const py = y - cy
    const pz = z - cz
    const outer = Math.hypot(px / rx, py / ry, pz / rz)
    const slope = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz))
    return slope === 0 ? -Math.min(rx, ry, rz) : (outer * (outer - 1)) / slope
  }
}

/** A tube through the points; the radius goes evenly from the first to the last. */
function tube(points: Vec[], from: number, to = from) {
  const last = points.length - 1
  return (x: number, y: number, z: number) => {
    let best = Infinity
    for (let i = 0; i < last; i += 1) {
      const [ax, ay, az] = points[i]
      const [bx, by, bz] = points[i + 1]
      const dx = bx - ax
      const dy = by - ay
      const dz = bz - az
      const along = Math.min(
        1,
        Math.max(
          0,
          ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz),
        ),
      )
      const r = from + ((to - from) * (i + along)) / last
      best = Math.min(best, Math.hypot(x - ax - dx * along, y - ay - dy * along, z - az - dz * along) - r)
    }
    return best
  }
}

/** A smooth curve through a few points, so that vessels bend without corners. */
function curve(points: Vec[], steps = 5): Vec[] {
  const result: Vec[] = []
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    for (let s = 0; s < steps; s += 1) {
      const u = s / steps
      const at = (k: 0 | 1 | 2) =>
        0.5 *
        (2 * p1[k] +
          (p2[k] - p0[k]) * u +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u)
      result.push([at(0), at(1), at(2)])
    }
  }
  result.push(points[points.length - 1])
  return result
}

const ARTERY = hex(0xe8415a)
const VEIN = hex(0x4a78d8)

function heart(): Organ {
  const left = tube(curve([[0.08, 0.06, -0.06], [0.22, -0.26, 0], [0.32, -0.62, 0.06]]), 0.5, 0.2)
  const right = tube(curve([[-0.24, 0.06, 0.12], [-0.12, -0.24, 0.16], [0.16, -0.52, 0.14]]), 0.38, 0.2)
  const rightAtrium = ellipsoid([-0.48, 0.24, 0.02], [0.24, 0.3, 0.26])
  const leftAtrium = sphere([0.36, 0.36, -0.14], 0.25)
  const auricle = ellipsoid([0.42, 0.36, 0.12], [0.17, 0.12, 0.12])
  // The coronary arteries run in the grooves of the muscle.
  const coronary = [
    tube(curve([[0.2, 0.36, 0.4], [0.16, 0.1, 0.5], [0.2, -0.2, 0.44], [0.3, -0.5, 0.32], [0.38, -0.78, 0.14]]), 0),
    tube(curve([[0.17, 0.16, 0.48], [0.36, 0.02, 0.42], [0.5, -0.2, 0.22], [0.52, -0.4, 0.08]]), 0),
    tube(curve([[0.18, -0.1, 0.46], [0.34, -0.24, 0.36], [0.44, -0.46, 0.2]]), 0),
    tube(curve([[-0.1, 0.4, 0.42], [-0.3, 0.24, 0.48], [-0.42, 0, 0.42], [-0.42, -0.2, 0.28]]), 0),
    tube(curve([[-0.36, 0.14, 0.46], [-0.2, -0.12, 0.52], [0, -0.4, 0.42]]), 0),
  ]
  const nearCoronary = (x: number, y: number, z: number) =>
    Math.min(...coronary.map((line) => line(x, y, z)))

  return {
    parts: [
      {
        distance: (x, y, z) => {
          let d = smoothMin(left(x, y, z), right(x, y, z), 0.1)
          d = smoothMin(d, rightAtrium(x, y, z), 0.12)
          d = smoothMin(d, leftAtrium(x, y, z), 0.12)
          d = smoothMin(d, auricle(x, y, z), 0.07)
          return z > 0 ? d - 0.03 * Math.exp(-((nearCoronary(x, y, z) / 0.045) ** 2)) : d
        },
        colour: (x, y, z) =>
          z > 0 && nearCoronary(x, y, z) < 0.04 ? hex(0xffa691) : hex(0xcf2f50),
      },
      {
        distance: tube(curve([[-0.04, 0.3, 0.02], [-0.12, 0.62, 0.06], [-0.02, 0.86, 0], [0.2, 0.92, -0.08], [0.4, 0.78, -0.18], [0.46, 0.5, -0.28]]), 0.135, 0.105),
        colour: ARTERY,
      },
      { distance: tube([[-0.04, 0.88, 0], [-0.12, 1.1, 0]], 0.055), colour: ARTERY },
      { distance: tube([[0.1, 0.96, -0.04], [0.09, 1.16, -0.04]], 0.05), colour: ARTERY },
      { distance: tube([[0.26, 0.94, -0.1], [0.33, 1.12, -0.1]], 0.05), colour: ARTERY },
      {
        distance: tube(curve([[0.04, 0.26, 0.34], [0.14, 0.48, 0.28], [0.3, 0.62, 0.12], [0.62, 0.66, 0]]), 0.135, 0.085),
        colour: VEIN,
      },
      { distance: tube([[-0.34, 0.54, -0.14], [-0.68, 0.58, -0.16]], 0.065), colour: VEIN },
      { distance: tube([[-0.4, 0.3, 0], [-0.37, 0.96, -0.02]], 0.09, 0.08), colour: VEIN },
      { distance: tube([[-0.4, 0.1, -0.12], [-0.36, -0.52, -0.14]], 0.085), colour: VEIN },
    ],
    seam: 0.05,
    fit: 0.98,
    centre: [0, 0.15, 0],
  }
}

/** Beta-D-glucose, the sugar of the blood: six carbon, six oxygen, twelve hydrogen atoms. */
function glucose(): Organ {
  const carbon = hex(0x1f6fc4)
  const oxygen = hex(0xf0605c)
  const hydrogen = hex(0xdcecfb)
  const parts: Part[] = []
  const bond = (a: Vec, b: Vec) =>
    parts.push({ distance: tube([a, b], 0.055), colour: hex(0x9cc4ee) })
  const atom = (at: Vec, r: number, colour: Colour) => parts.push({ distance: sphere(at, r), colour })
  const outwards = (angle: number, r: number, z: number): Vec => [
    r * Math.cos(angle),
    r * Math.sin(angle),
    z,
  ]

  // The ring is a chair: its atoms are by turns a little above and below the plane.
  const ring = Array.from({ length: 6 }, (_, i) =>
    outwards((i * Math.PI) / 3 + Math.PI / 6, 0.5, i % 2 ? -0.1 : 0.1),
  )
  ring.forEach((at, i) => {
    bond(at, ring[(i + 1) % 6])
    const angle = (i * Math.PI) / 3 + Math.PI / 6
    const up = i % 2 ? -1 : 1
    if (i === 0) {
      atom(at, 0.175, oxygen)
      return
    }
    atom(at, 0.18, carbon)
    const axial: Vec = [at[0], at[1], at[2] + up * 0.32]
    bond(at, axial)
    atom(axial, 0.1, hydrogen)

    const next = outwards(angle, 0.86, -up * 0.04)
    bond(at, next)
    if (i !== 1) {
      atom(next, 0.165, oxygen)
      const h = outwards(angle + 0.24, 1.0, up * 0.06)
      bond(next, h)
      atom(h, 0.1, hydrogen)
      return
    }
    // The sixth carbon stands outside the ring.
    atom(next, 0.175, carbon)
    const o = outwards(angle - 0.27, 1.12, 0.12)
    bond(next, o)
    atom(o, 0.16, oxygen)
    const oh = outwards(angle - 0.42, 1.18, 0.22)
    bond(o, oh)
    atom(oh, 0.1, hydrogen)
    for (const [turn, z] of [[0.2, 0.2], [0.14, -0.24]] as const) {
      const h = outwards(angle + turn, 1.0, z)
      bond(next, h)
      atom(h, 0.1, hydrogen)
    }
  })
  return { parts, seam: 0.03, fit: 0.88, centre: [0, 0.05, 0] }
}

function kidneys(): Organ {
  const parts: Part[] = []
  for (const side of [-1, 1]) {
    // The right kidney of the body lies a little lower than the left one.
    const y = side === 1 ? 0.24 : 0.14
    const bean = tube(
      curve([
        [side * 0.5, y + 0.33, 0],
        [side * 0.65, y + 0.2, 0],
        [side * 0.71, y, 0],
        [side * 0.68, y - 0.2, 0],
        [side * 0.56, y - 0.34, 0],
      ]),
      0.235,
      0.225,
    )
    parts.push(
      {
        distance: (x, py, z) => bean(x, py, z * 1.25) * 0.85,
        colour: (x, py) => blend(hex(0xd3b8f2), hex(0x8650c2), Math.hypot(Math.abs(x) - 0.4, py - y) / 0.26),
      },
      { distance: tube(curve([[0.09, y + 0.12, 0.02], [side * 0.3, y + 0.1, 0.05], [side * 0.55, y + 0.04, 0.02]]), 0.05, 0.04), colour: ARTERY },
      { distance: tube(curve([[-0.09, y + 0.0, 0.06], [side * 0.3, y - 0.03, 0.1], [side * 0.55, y - 0.04, 0.05]]), 0.058, 0.045), colour: VEIN },
      {
        distance: tube(curve([[side * 0.5, y - 0.08, 0.02], [side * 0.36, y - 0.22, 0.02], [side * 0.29, y - 0.55, 0.04], [side * 0.24, -0.9, 0.06]]), 0.06, 0.036),
        colour: hex(0xf2c46b),
      },
    )
  }
  parts.push(
    { distance: tube([[0.09, 0.95, 0], [0.09, -0.62, 0]], 0.085), colour: ARTERY },
    { distance: tube([[-0.1, 0.95, 0], [-0.1, -0.62, 0]], 0.092), colour: VEIN },
    { distance: tube(curve([[0.09, -0.6, 0], [0.13, -0.78, 0], [0.18, -0.98, 0]]), 0.066), colour: ARTERY },
    { distance: tube(curve([[-0.1, -0.6, 0], [-0.13, -0.78, 0], [-0.18, -0.98, 0]]), 0.07), colour: VEIN },
  )
  return { parts, seam: 0.03, fit: 1.0, centre: [0, 0, 0] }
}

function liver(): Organ {
  const right = ellipsoid([-0.36, 0.08, 0], [0.66, 0.56, 0.44])
  const left = ellipsoid([0.42, 0.24, 0.06], [0.62, 0.3, 0.28])
  return {
    parts: [
      {
        distance: (x, y, z) => {
          let d = smoothMin(right(x, y, z), left(x, y, z), 0.22)
          // The lower edge is sharp and rises towards the left lobe.
          const edge = (-0.3 + 0.34 * (x + 0.36) - y + 0.25 * (z - 0.2)) / 1.09
          d = -smoothMin(-d, -edge, 0.09)
          // The ligament divides the two lobes at the front.
          const groove = Math.abs(x - 0.1 - 0.12 * (y - 0.2))
          return z > 0 ? d + 0.045 * Math.exp(-((groove / 0.045) ** 2)) : d
        },
        colour: (x, y, z) =>
          z > 0 && Math.abs(x - 0.1 - 0.12 * (y - 0.2)) < 0.035 ? hex(0xf3d9a8) : hex(0xb8692b),
      },
      {
        distance: tube(curve([[-0.2, -0.16, 0.16], [-0.27, -0.36, 0.26], [-0.33, -0.5, 0.3]]), 0.07, 0.13),
        colour: hex(0x5fa86a),
      },
      { distance: tube(curve([[0.06, -0.1, -0.02], [0.04, -0.42, 0.02], [0.08, -0.8, 0.02]]), 0.07), colour: VEIN },
      { distance: tube(curve([[0.18, -0.06, 0.04], [0.2, -0.42, 0.06], [0.26, -0.8, 0.04]]), 0.05), colour: ARTERY },
      { distance: tube(curve([[-0.18, -0.2, 0.16], [-0.06, -0.42, 0.12], [-0.06, -0.8, 0.06]]), 0.042), colour: hex(0x5fa86a) },
    ],
    seam: 0.03,
    fit: 0.98,
    centre: [0, -0.06, 0],
  }
}

const ORGANS: Record<OrganId, () => Organ> = { cvd: heart, t2d: glucose, ckd: kidneys, fld: liver }

const HALF = 1.3
/** Candidates per cell: more give a more even skin. */
const CANDIDATES = 8

/** Spreads the cells evenly over the surface of an organ. */
function buildOrgan(id: OrganId, count = CELL_COUNT): ArrayBuffer {
  const organ = ORGANS[id]()
  const random = seededRandom(7)
  const distance = (x: number, y: number, z: number) => {
    let d = organ.parts[0].distance(x, y, z)
    for (let i = 1; i < organ.parts.length; i += 1) {
      d = smoothMin(d, organ.parts[i].distance(x, y, z), organ.seam)
    }
    return d
  }
  const gradient = (x: number, y: number, z: number): [number, number, number] => {
    const e = 0.004
    const a = distance(x + e, y - e, z - e)
    const b = distance(x - e, y - e, z + e)
    const c = distance(x - e, y + e, z - e)
    const d = distance(x + e, y + e, z + e)
    const gx = a - b - c + d
    const gy = -a - b + c + d
    const gz = -a + b - c + d
    const length = Math.hypot(gx, gy, gz) || 1
    return [gx / length, gy / length, gz / length]
  }

  // 1. Random points in a thin layer around the surface, moved onto it.
  const band = 0.06
  const wanted = count * CANDIDATES
  const found = new Float32Array(wanted * 3)
  let size = 0
  let tries = 0
  while (size < wanted && tries < wanted * 60) {
    tries += 1
    let x = (random() * 2 - 1) * HALF
    let y = (random() * 2 - 1) * HALF
    let z = (random() * 2 - 1) * 0.75
    let d = distance(x, y, z)
    if (Math.abs(d) > band) continue
    for (let step = 0; step < 2; step += 1) {
      const [nx, ny, nz] = gradient(x, y, z)
      x -= nx * d
      y -= ny * d
      z -= nz * d
      d = distance(x, y, z)
    }
    if (Math.abs(d) > 0.01) continue
    found.set([x, y, z], size * 3)
    size += 1
  }

  // 2. Cells that keep a distance from each other. The volume of the layer gives
  //    the area of the surface and so a first distance, which then shrinks until
  //    every cell has a place.
  const area = ((size / tries) * (2 * HALF) ** 2 * 1.5) / (2 * band)
  let gap = Math.sqrt(area / count)
  let kept = spread(found, size, gap)
  while (kept.length < count) {
    gap *= 0.985
    kept = spread(found, size, gap)
  }

  // 3. The normal, the colour of the nearest part and the shade in the folds.
  return packCells(count, (index) => {
    // The points were found in a random order, so cutting the list off leaves no hole.
    const at = kept[index] * 3
    const [x, y, z] = [found[at], found[at + 1], found[at + 2]]
    const normal = gradient(x, y, z)
    let nearest = organ.parts[0]
    let best = Infinity
    for (const part of organ.parts) {
      const d = part.distance(x, y, z)
      if (d < best) {
        best = d
        nearest = part
      }
    }
    const colour =
      typeof nearest.colour === 'function' ? nearest.colour(x, y, z) : nearest.colour
    const tone = 0.93 + random() * 0.14
    let shade = 1
    for (const reach of [0.05, 0.12, 0.24]) {
      const open = distance(x + normal[0] * reach, y + normal[1] * reach, z + normal[2] * reach)
      shade -= Math.max(0, 1 - open / reach) * 0.3
    }
    return {
      position: [
        (x - organ.centre[0]) * organ.fit,
        (y - organ.centre[1]) * organ.fit,
        (z - organ.centre[2]) * organ.fit,
      ],
      normal,
      colour: [colour[0] * tone, colour[1] * tone, colour[2] * tone],
      shade: Math.max(0.2, shade),
      radius: gap * organ.fit * (0.82 + random() * 0.16),
    }
  })
}

/** The numbers of the points that are at least `gap` away from every point before them. */
function spread(points: Float32Array, size: number, gap: number): number[] {
  const grid = new Map<number, number[]>()
  const box = (value: number) => Math.floor((value + 2) / gap)
  const key = (i: number, j: number, k: number) => (i * 1024 + j) * 1024 + k
  const kept: number[] = []
  for (let n = 0; n < size; n += 1) {
    const [x, y, z] = points.subarray(n * 3, n * 3 + 3)
    const [bi, bj, bk] = [box(x), box(y), box(z)]
    let free = true
    for (let i = bi - 1; free && i <= bi + 1; i += 1) {
      for (let j = bj - 1; free && j <= bj + 1; j += 1) {
        for (let k = bk - 1; free && k <= bk + 1; k += 1) {
          free = !grid
            .get(key(i, j, k))
            ?.some((m) => Math.hypot(points[m * 3] - x, points[m * 3 + 1] - y, points[m * 3 + 2] - z) < gap)
        }
      }
    }
    if (!free) continue
    kept.push(n)
    const home = key(bi, bj, bk)
    const list = grid.get(home)
    if (list) list.push(n)
    else grid.set(home, [n])
  }
  return kept
}

const chosen = process.argv.slice(2)
for (const id of Object.keys(ORGANS) as OrganId[]) {
  if (chosen.length > 0 && !chosen.includes(id)) continue
  const file = new URL(`../src/assets/organs/${id}.bin`, import.meta.url)
  writeFileSync(file, new Uint8Array(buildOrgan(id)))
  console.log(`${id}: ${CELL_COUNT} cells`)
}
