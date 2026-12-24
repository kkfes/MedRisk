import { cut, type Box, type Picture } from './image'

/** The longer side of the picture for the detection model. */
const SIDE = 2048
const MEAN = [0.485, 0.456, 0.406]
const DEVIATION = [0.229, 0.224, 0.225]

/** The input of the detection model; its sides are multiples of 32. */
export function detectionInput(picture: Picture) {
  const { width: w, height: h } = picture
  const scale = Math.min(SIDE / Math.max(w, h), 2)
  const [width, height] = [w, h].map((side) => Math.max(32, Math.round((side * scale) / 32) * 32))
  const whole = { cx: w / 2, cy: h / 2, width: w, height: h, angle: 0 }
  const data = cut(picture, whole, width, height, (value, c) => (value - MEAN[c]) / DEVIATION[c])
  return { data, width, height }
}

/** The model answers for every pixel how likely it belongs to text; every patch is one box. */
export function findBoxes(text: Float32Array, width: number, height: number, picture: Picture): Box[] {
  const scaleX = picture.width / width
  const scaleY = picture.height / height
  const seen = new Uint8Array(width * height)
  const boxes: Box[] = []
  for (let start = 0; start < text.length; start += 1) {
    if (seen[start] || text[start] < 0.3) continue
    seen[start] = 1
    const patch = [start]
    for (let next = 0; next < patch.length; next += 1) {
      const at = patch[next]
      const x = at % width
      const neighbours = [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]
      for (const other of neighbours) {
        if (other >= 0 && other < text.length && !seen[other] && text[other] >= 0.3) {
          seen[other] = 1
          patch.push(other)
        }
      }
    }
    const mean = patch.reduce((sum, at) => sum + text[at], 0) / patch.length
    if (patch.length >= 12 && mean >= 0.5) boxes.push(boxAround(patch, width, scaleX, scaleY))
  }
  return joinParts(boxes)
}

const usualHeight = (boxes: Box[]) =>
  boxes.map(({ height }) => height).sort((a, b) => a - b)[boxes.length >> 1]

/**
 * A box much lower than the others holds a part of a number, for example the 4 of "14".
 * It joins the box it touches, or grows until the whole number fits in.
 */
function joinParts(boxes: Box[]): Box[] {
  const usual = usualHeight(boxes)
  const whole = boxes.filter(({ height }) => height >= 0.7 * usual).map((box) => ({ ...box }))
  for (const part of boxes.filter(({ height }) => height < 0.7 * usual)) {
    const grown = { ...part, height: usual, width: part.width + 1.5 * (usual - part.height) }
    const neighbour = whole.find(
      ({ cx, cy, width }) =>
        Math.abs(cy - part.cy) < 0.5 * usual && Math.abs(cx - part.cx) < (width + grown.width) / 2,
    )
    if (neighbour) {
      const left = Math.min(neighbour.cx - neighbour.width / 2, part.cx - part.width / 2)
      const right = Math.max(neighbour.cx + neighbour.width / 2, part.cx + part.width / 2)
      neighbour.cx = (left + right) / 2
      neighbour.width = right - left
    } else {
      whole.push(grown)
    }
  }
  return whole
}

function boxAround(patch: number[], width: number, scaleX: number, scaleY: number): Box {
  const xs = patch.map((at) => (at % width) + 0.5)
  const ys = patch.map((at) => Math.floor(at / width) + 0.5)
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length
  let spread = 0
  let shared = 0
  xs.forEach((x, index) => {
    spread += (x - meanX) ** 2
    shared += (x - meanX) * (ys[index] - meanY)
  })
  const slope = spread > 0 ? shared / spread : 0
  const isLong = Math.sqrt((12 * spread) / xs.length) >= 30 && Math.abs(slope) <= 0.3
  const angle = isLong ? Math.atan(slope) : 0
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity]
  xs.forEach((x, index) => {
    const u = (x - meanX) * cos + (ys[index] - meanY) * sin
    const v = (ys[index] - meanY) * cos - (x - meanX) * sin
    left = Math.min(left, u)
    right = Math.max(right, u)
    top = Math.min(top, v)
    bottom = Math.max(bottom, v)
  })
  const w = right - left + 1
  const h = bottom - top + 1
  // The model marks the inner part of a line. A short number needs more room at its
  // sides: without it the 1 of "14" is cut off.
  const margin = (0.8 * w * h) / (w + h)
  const side = Math.max(margin, 0.6 * h)
  const u = (left + right) / 2
  const v = (top + bottom) / 2
  return {
    cx: (meanX + u * cos - v * sin) * scaleX,
    cy: (meanY + u * sin + v * cos) * scaleY,
    width: (w + 2 * side) * scaleX,
    height: (h + 2 * margin) * scaleY,
    angle: isLong ? angle : null,
  }
}

/**
 * How steep a printed line is at a height of the picture. A sheet that was photographed
 * from the side has another slope at its top than at its bottom.
 */
export function slopeOf(boxes: Box[]): (y: number) => number {
  const lines = boxes.flatMap(({ angle, cy, width, height }) =>
    angle !== null && width > 4 * height ? [{ slope: Math.tan(angle), y: cy, weight: width }] : [],
  )
  if (lines.length === 0) return () => 0
  const middle = lines.map(({ slope }) => slope).sort((a, b) => a - b)[lines.length >> 1]
  const used = lines.filter(({ slope }) => Math.abs(slope - middle) < 0.05)
  const total = used.reduce((sum, { weight }) => sum + weight, 0)
  const y = used.reduce((sum, line) => sum + line.weight * line.y, 0) / total
  const slope = used.reduce((sum, line) => sum + line.weight * line.slope, 0) / total
  const spread = used.reduce((sum, line) => sum + line.weight * (line.y - y) ** 2, 0)
  const shared = used.reduce((sum, line) => sum + line.weight * (line.y - y) * (line.slope - slope), 0)
  const change = used.length > 5 && spread > 0 ? shared / spread : 0
  return (at) => slope + change * (at - y)
}
