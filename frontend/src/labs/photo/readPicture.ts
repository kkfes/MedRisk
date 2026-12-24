import { toLines, type Piece } from '../readPdf'
import { detectionInput, findBoxes, slopeOf } from './detect'
import { cut, type Box, type Picture } from './image'
import { repairText } from './repair'

/** Runs a model on one input of three colours. */
export type Model = (
  data: Float32Array,
  width: number,
  height: number,
) => Promise<{ data: Float32Array; dims: readonly number[] }>

/** The height of a text line for the recognition model. */
const HEIGHT = 48
/** Stands for a digit that was read in two ways. The parser takes no number with it. */
export const UNCLEAR = '?'

/** The most likely sign at every step; a sign that goes on over several steps counts once. */
export function decode(data: Float32Array, steps: number, characters: string[]) {
  const size = data.length / steps
  let text = ''
  let certainty = 0
  let last = 0
  for (let step = 0; step < steps; step += 1) {
    let best = 0
    for (let sign = 1; sign < size; sign += 1) {
      if (data[step * size + sign] > data[step * size + best]) best = sign
    }
    // The first sign of the list means "nothing here"; behind the last one is the space.
    if (best !== 0 && best !== last) {
      text += characters[best] || ' '
      certainty += data[step * size + best]
    }
    last = best
  }
  return { text: text.trim(), certainty: text ? certainty / text.length : 0 }
}

/** Every number except the 10 of a unit such as "10⁹/л". */
const NUMBERS = /(?<![\d.,])(?!10\D?.{0,3}\/)\d+(?:[.,]\d+)*/g
const digits = (text: string) => text.replace(/\D/g, '')

/**
 * Reads the text lines of a photographed report. Every number is read twice, from two
 * slightly different cuts: a number that comes out differently is marked as unclear,
 * because a wrong value is worse than a missing one.
 */
export async function readPicture(
  picture: Picture,
  models: { detection: Model; recognition: Model; characters: string[] },
  onProgress: (share: number) => void = () => {},
): Promise<string[]> {
  const input = detectionInput(picture)
  const found = await models.detection(input.data, input.width, input.height)
  const boxes = findBoxes(found.data, input.width, input.height, picture)
  const slope = slopeOf(boxes)
  onProgress(0.25)

  async function recognise(box: Box, grow: number) {
    const height = box.height * grow
    const width = box.width + box.height * (grow - 1)
    const angle = box.angle ?? Math.atan(slope(box.cy))
    const steps = Math.max(24, Math.round((width * HEIGHT) / height))
    const data = cut(picture, { ...box, width, height, angle }, steps, HEIGHT, (value) => value * 2 - 1)
    const result = await models.recognition(data, steps, HEIGHT)
    return decode(result.data, result.dims[1], models.characters)
  }

  const pieces: Piece[] = []
  for (const [index, box] of boxes.entries()) {
    const { text, certainty } = await recognise(box, 1)
    onProgress(0.25 + (0.75 * (index + 1)) / boxes.length)
    if (!text || certainty < 0.5) continue
    let checked = text
    if (/\d/.test(text) && text.length <= 40) {
      const again = await recognise(box, 1.15)
      if (digits(again.text) !== digits(text)) checked = text.replace(NUMBERS, UNCLEAR)
    }
    pieces.push({
      x: box.cx - box.width / 2,
      right: box.cx + box.width / 2,
      // Straightens the lines of a tilted sheet; a PDF counts its height from below.
      y: (box.cx - picture.width / 2) * slope(box.cy) - box.cy,
      height: box.height * 0.75,
      text: checked,
    })
  }
  return toLines(pieces).map(repairText)
}
