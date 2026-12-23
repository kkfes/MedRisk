/**
 * The cells of the start page: how one shape is kept in memory, and the two
 * shapes that depend on the page, the cloud around the text and the circles of
 * the report. The organs are made beforehand by scripts/build-organs.ts.
 */

/** Number of cells in every shape. A cell has a place in each of them. */
export const CELL_COUNT = 8000

/**
 * One cell takes 16 bytes, in the form in which the graphics card reads them:
 * position (3 x int16) and radius (uint16), normal and shade (4 x int8), colour (4 x uint8).
 */
export const CELL_BYTES = 16
/** The largest position and the largest radius that this form can hold. */
export const POSITION_RANGE = 5
export const RADIUS_RANGE = 0.25

export type Vec = readonly [number, number, number]
/** Red, green and blue from 0 to 1. */
export type Colour = readonly [number, number, number]

export interface Cell {
  position: Vec
  radius: number
  normal: Vec
  /** 1 in the open, less in a fold. */
  shade: number
  colour: Colour
}

export function packCells(count: number, cellAt: (index: number) => Cell): ArrayBuffer {
  const buffer = new ArrayBuffer(count * CELL_BYTES)
  const view = new DataView(buffer)
  const part = (value: number, most: number) => Math.round(Math.min(1, Math.max(-1, value)) * most)
  for (let index = 0; index < count; index += 1) {
    const { position, radius, normal, shade, colour } = cellAt(index)
    const at = index * CELL_BYTES
    for (let axis = 0; axis < 3; axis += 1) {
      view.setInt16(at + axis * 2, part(position[axis] / POSITION_RANGE, 32767), true)
      view.setInt8(at + 8 + axis, part(normal[axis], 127))
      view.setUint8(at + 12 + axis, part(Math.max(0, colour[axis]), 255))
    }
    view.setUint16(at + 6, part(radius / RADIUS_RANGE, 65535), true)
    view.setInt8(at + 11, part(shade, 127))
  }
  return buffer
}

export function hex(value: number): Colour {
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}

/** A repeatable random number from 0 to 1: the organs look the same on every visit. */
export function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let v = Math.imul(state ^ (state >>> 15), 1 | state)
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}

/** Cells that float around the text, with an empty middle. Each corner has the colour of one organ. */
export function buildCloud(aspect: number, count = CELL_COUNT): ArrayBuffer {
  const random = seededRandom(11)
  // Counter-clockwise from the top right: sugar, heart, kidneys, liver.
  const colours = [0x1f6fc4, 0xcf2f50, 0x8650c2, 0xc98a45].map(hex)
  const wide = Math.max(1, aspect)
  const tall = Math.max(1, 1 / aspect)
  return packCells(count, () => {
    const angle = random() * Math.PI * 2
    const r = 1.08 + random() * 0.8
    return {
      position: [Math.cos(angle) * r * wide, Math.sin(angle) * r * tall, (random() - 0.6) * 1.4],
      normal: [0, 0, 1],
      colour: colours[Math.floor((angle / Math.PI) * 2 + (random() - 0.5) * 0.7 + 4) % 4],
      shade: 1,
      radius: 0.005 + random() ** 12 * 0.045,
    }
  })
}

/** A circle of the report: the middle and the radius in units of the box, the share, the colour. */
export interface RingPlace {
  x: number
  y: number
  radius: number
  share: number
  colour: Colour
}

const TRACK = hex(0x9fbac5)

/** The circles of the report. Like the drawn ones they start at the top and fill clockwise. */
export function buildRings(rings: RingPlace[], count = CELL_COUNT): ArrayBuffer {
  const random = seededRandom(23)
  return packCells(count, (index) => {
    const ring = rings[index % rings.length]
    const turn = random()
    const angle = Math.PI / 2 - turn * Math.PI * 2
    const filled = turn < ring.share
    // Around the tube, on the side that faces the viewer.
    const around = (random() - 0.5) * Math.PI
    const thick = ring.radius * (filled ? 0.125 : 0.07)
    const side = Math.sin(around)
    const front = Math.cos(around)
    const r = ring.radius + side * thick
    return {
      position: [ring.x + Math.cos(angle) * r, ring.y + Math.sin(angle) * r, front * thick],
      normal: [Math.cos(angle) * side, Math.sin(angle) * side, front],
      colour: filled ? ring.colour : TRACK,
      shade: 1,
      radius: ring.radius * (filled ? 0.044 : 0.03) * (0.8 + random() * 0.4),
    }
  })
}
