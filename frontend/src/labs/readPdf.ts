import type { PDFDocumentProxy, TextItem } from 'pdfjs-dist/types/src/display/api'
import type { Picture } from './photo/image'
import { toPicture } from './photo/loadPicture'

/** Why a file gives no text; the page has a message for each. */
export type FileProblem =
  | 'too_large'
  | 'too_many'
  | 'locked'
  | 'not_pdf'
  | 'not_picture'
  | 'no_text'
  | 'no_reader'


export class FileError extends Error {
  readonly problem: FileProblem

  constructor(problem: FileProblem) {
    super(problem)
    this.name = 'FileError'
    this.problem = problem
  }
}

export const MAX_BYTES = 20 * 1024 * 1024
const MAX_PAGES = 30
/** Recognising a scan takes several seconds a page. */
const MAX_SCANNED_PAGES = 5

export interface Piece {
  x: number
  y: number
  right: number
  height: number
  text: string
}

/** Some reports print a text twice at one place to make it bold: "24" would read as "2424". */
function isRepeated(piece: Piece, row: Piece[]): boolean {
  const near = 0.2 * piece.height
  return row.some(
    ({ text, x, y }) =>
      text === piece.text && Math.abs(x - piece.x) <= near && Math.abs(y - piece.y) <= near,
  )
}

/** Puts the pieces of a page back into lines, read from left to right. */
export function toLines(pieces: Piece[]): string[] {
  const rows: Piece[][] = []
  for (const piece of [...pieces].sort((a, b) => b.y - a.y)) {
    const row = rows.at(-1)
    if (row && Math.abs(row[0].y - piece.y) <= 0.4 * Math.min(row[0].height, piece.height)) {
      if (!isRepeated(piece, row)) row.push(piece)
    } else {
      rows.push([piece])
    }
  }
  return rows.map((row) => {
    row.sort((a, b) => a.x - b.x)
    return row.reduce((line, piece, index) => {
      const gap = index > 0 && piece.x - row[index - 1].right > 0.15 * piece.height
      return line + (gap ? ' ' : '') + piece.text
    }, '')
  })
}

/**
 * Opens a PDF inside the browser; it is never sent anywhere. The library is loaded with
 * the first file, not with the site.
 */
async function withPdf<Result>(
  file: File,
  read: (document: PDFDocumentProxy) => Promise<Result>,
): Promise<Result> {
  if (file.size > MAX_BYTES) {
    throw new FileError('too_large')
  }
  const [pdfjs, { createPdfWorker }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('./pdfWorker'),
  ])
  const port = createPdfWorker()
  const worker = port ? pdfjs.PDFWorker.create({ port }) : undefined
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), worker })
  try {
    return await read(await task.promise)
  } catch (cause) {
    if (cause instanceof FileError) throw cause
    const name = cause instanceof Error ? cause.name : ''
    throw new FileError(name === 'PasswordException' ? 'locked' : 'not_pdf')
  } finally {
    await task.destroy()
    worker?.destroy()
    port?.terminate()
  }
}

/** The text lines of a PDF. */
export function readPdfLines(file: File): Promise<string[]> {
  return withPdf(file, async (document) => {
    const lines: string[] = []
    for (let number = 1; number <= Math.min(document.numPages, MAX_PAGES); number += 1) {
      const page = await document.getPage(number)
      const { items } = await page.getTextContent()
      const pieces = items
        .filter((item): item is TextItem => 'str' in item && item.str.trim() !== '')
        .map(({ str, transform, width, height }) => ({
          x: transform[4],
          y: transform[5],
          right: transform[4] + width,
          height: height || Math.abs(transform[3]) || 10,
          text: str,
        }))
      lines.push(...toLines(pieces))
    }
    if (lines.length === 0) {
      throw new FileError('no_text')
    }
    return lines
  })
}

/** Draws the pages of a scanned PDF, one after the other. */
export function readPdfPictures(
  file: File,
  onPage: (page: Picture, preview: Blob, number: number, count: number) => Promise<void>,
): Promise<void> {
  return withPdf(file, async (document) => {
    const count = Math.min(document.numPages, MAX_SCANNED_PAGES)
    for (let number = 1; number <= count; number += 1) {
      const page = await document.getPage(number)
      const { width, height } = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: 2600 / Math.max(width, height) })
      const canvas = window.document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      await page.render({ canvas, viewport }).promise
      const preview = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', 0.85)
      })
      const picture = toPicture(canvas)
      if (preview) await onPage(picture, preview, number, count)
    }
  })
}
