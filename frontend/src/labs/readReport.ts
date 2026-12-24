import { createPhotoWorker } from './photo/createWorker'
import type { Picture } from './photo/image'
import { loadPicture } from './photo/loadPicture'
import type { PhotoAnswer } from './photo/worker'
import { FileError, MAX_BYTES, readPdfLines, readPdfPictures } from './readPdf'

export interface ReportText {
  lines: string[]
  /** The addresses of the pictures the lines were recognised on; empty for a PDF with text. */
  photos: string[]
}

export const MAX_FILES = 5

const isPdf = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
const isPhoto = (file: File) => file.type.startsWith('image/') || /\.(?:jpe?g|png|webp|hei[cf])$/i.test(file.name)

/**
 * The text lines of a report: a PDF or photos of its pages. A PDF without text is a scan
 * and is read like a photo. Everything happens inside the browser, no file is sent.
 */
export async function readReport(
  files: File[],
  onProgress: (share: number) => void = () => {},
): Promise<ReportText> {
  if (files.length > MAX_FILES) throw new FileError('too_many')
  const lines: string[] = []
  const photos: string[] = []
  let worker: Worker | null = null

  async function recognise(picture: Picture, preview: Blob, start: number, share: number) {
    worker ??= createPhotoWorker()
    lines.push(...(await askWorker(worker, picture, (done) => onProgress(start + share * done))))
    photos.push(URL.createObjectURL(preview))
  }

  try {
    for (const [index, file] of files.entries()) {
      const start = index / files.length
      const share = 1 / files.length
      if (file.size > MAX_BYTES) throw new FileError('too_large')
      if (isPhoto(file)) {
        const picture = await loadPicture(file).catch(() => {
          throw new FileError('not_picture')
        })
        await recognise(picture, file, start, share)
      } else if (!isPdf(file) && file.type !== '') {
        throw new FileError('not_pdf')
      } else {
        try {
          lines.push(...(await readPdfLines(file)))
        } catch (cause) {
          if (!(cause instanceof FileError) || cause.problem !== 'no_text') throw cause
          await readPdfPictures(file, (page, preview, number, count) =>
            recognise(page, preview, start + (share * (number - 1)) / count, share / count),
          )
        }
      }
    }
    return { lines, photos }
  } catch (cause) {
    releasePhotos(photos)
    throw cause
  } finally {
    // The type checker does not see that `recognise` sets it.
    ;(worker as Worker | null)?.terminate()
  }
}

/** Frees the memory of the pictures that were shown for comparison. */
export function releasePhotos(photos: string[]): void {
  photos.forEach((address) => URL.revokeObjectURL(address))
}

function askWorker(worker: Worker, picture: Picture, onProgress: (share: number) => void): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const fail = () => reject(new FileError('no_reader'))
    worker.onerror = fail
    worker.onmessage = ({ data }: MessageEvent<PhotoAnswer>) => {
      if ('progress' in data) onProgress(data.progress)
      else if ('lines' in data) resolve(data.lines)
      else fail()
    }
    worker.postMessage(picture, [picture.data.buffer])
  })
}
