import boldUrl from './fonts/NotoSans-Bold.ttf?url'
import regularUrl from './fonts/NotoSans-Regular.ttf?url'
import { makePdf, type OwnWords } from './pdf'
import type { DoctorSheet } from './sheet'

async function load(url: string): Promise<Uint8Array> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`The font did not load: ${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}

/** Makes the file and hands it to the browser as a download. */
export async function downloadPdf(
  sheet: DoctorSheet,
  own: OwnWords,
  options: { today: string; demo: boolean; fileName: string },
): Promise<void> {
  const [regular, bold] = await Promise.all([load(regularUrl), load(boldUrl)])
  const file = await makePdf(sheet, own, { regular, bold }, options)
  const url = URL.createObjectURL(new Blob([file as BlobPart], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.download = options.fileName
  document.body.append(link)
  link.click()
  link.remove()
  // Safari still reads the address after the click.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
