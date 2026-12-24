import type { Picture } from './image'

/** Enough for small print on an A4 sheet; more only costs memory on a phone. */
const LONGEST_SIDE = 3200

/** The pixels of a drawn page or a photo, in a size that is easy to read. */
export function toPicture(image: HTMLCanvasElement | ImageBitmap): Picture {
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser has no canvas.')
  // A transparent picture would get a black sheet.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
  return { data, width: canvas.width, height: canvas.height }
}

/** The pixels of a photo, turned the way it was taken. */
export async function loadPicture(file: Blob): Promise<Picture> {
  const image = await createImageBitmap(file)
  try {
    return toPicture(image)
  } finally {
    image.close()
  }
}
