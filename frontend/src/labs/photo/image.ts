/** Pixels in RGBA order, the way a canvas gives them. */
export interface Picture {
  data: Uint8ClampedArray
  width: number
  height: number
}

/** A line of text on the picture: its middle, its size and its slope in radians. */
export interface Box {
  cx: number
  cy: number
  width: number
  height: number
  /** `null` when the text is too short to have a slope of its own. */
  angle: number | null
}

/** The colour of a point between the pixels. */
function colourAt({ data, width, height }: Picture, px: number, py: number, channel: number): number {
  const x = Math.min(Math.max(px, 0), width - 1.001)
  const y = Math.min(Math.max(py, 0), height - 1.001)
  const left = Math.floor(x)
  const top = Math.floor(y)
  const u = x - left
  const v = y - top
  const at = (top * width + left) * 4 + channel
  const below = at + width * 4
  return (data[at] * (1 - u) + data[at + 4] * u) * (1 - v) + (data[below] * (1 - u) + data[below + 4] * u) * v
}

/**
 * Cuts a turned rectangle out and scales it to `width` x `height`. The result has the
 * shape the models expect: all blue values, then green, then red.
 */
export function cut(
  picture: Picture,
  box: { cx: number; cy: number; width: number; height: number; angle: number },
  width: number,
  height: number,
  normalise: (value: number, channel: number) => number,
): Float32Array {
  const output = new Float32Array(3 * width * height)
  const cos = Math.cos(box.angle)
  const sin = Math.sin(box.angle)
  const stepX = box.width / width
  const stepY = box.height / height
  // Several samples for every pixel when the picture gets smaller, or thin strokes vanish.
  const samples = Math.max(1, Math.round(Math.max(stepX, stepY)))
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      const sum = [0, 0, 0]
      for (let i = 0; i < samples; i += 1) {
        for (let j = 0; j < samples; j += 1) {
          const u = (column + (j + 0.5) / samples - width / 2) * stepX
          const v = (row + (i + 0.5) / samples - height / 2) * stepY
          const x = box.cx + u * cos - v * sin - 0.5
          const y = box.cy + u * sin + v * cos - 0.5
          for (let channel = 0; channel < 3; channel += 1) {
            sum[channel] += colourAt(picture, x, y, 2 - channel)
          }
        }
      }
      for (let channel = 0; channel < 3; channel += 1) {
        const value = sum[channel] / (samples * samples * 255)
        output[(channel * height + row) * width + column] = normalise(value, channel)
      }
    }
  }
  return output
}
