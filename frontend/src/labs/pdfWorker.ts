import PdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker'

/** Vite bundles the worker as a .js file: nginx serves .mjs with a type that browsers refuse. */
export function createPdfWorker(): Worker | null {
  return new PdfWorker()
}
