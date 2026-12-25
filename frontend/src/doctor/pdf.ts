import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces'
import { getLocale, t } from '../i18n'
import type { DoctorSheet, LabCell } from './sheet'

/** What the person adds on the page. It goes into the file only. */
export interface OwnWords {
  name: string
  note: string
  questions: string[]
}

export interface PdfFonts {
  regular: Uint8Array
  bold: Uint8Array
}

/** From roomy to dense: the first one that fits on a single page is used. */
const LAYOUTS = [
  { size: 10, gap: 9, answerLines: true },
  { size: 10, gap: 8, answerLines: false },
  { size: 9, gap: 7, answerLines: false },
  { size: 8, gap: 5, answerLines: false },
  { size: 7, gap: 4, answerLines: false },
  { size: 6, gap: 3, answerLines: false },
]

const PAGE_MARGIN = 36
const WIDTH = 595.28 - 2 * PAGE_MARGIN
const TEAL = '#0a7668'
const RED = '#8c1f1f'
const MUTED = '#49616b'
const LINE = '#c3d2d7'

/** The font has no such signs; a laboratory can print them. */
const printable = (text: string) => text.replaceAll('≤', '<=').replaceAll('≥', '>=')

function definition(
  sheet: DoctorSheet,
  own: OwnWords,
  { size, gap, answerLines }: (typeof LAYOUTS)[number],
  { today, demo }: { today: string; demo: boolean },
): TDocumentDefinitions {
  const text = (value: string, style: object = {}): Content => ({ text: printable(value), ...style })
  const heading = (value: string): Content =>
    text(value, { bold: true, color: TEAL, fontSize: size + 2, margin: [0, gap, 0, gap / 3] })
  const small = (value: string): Content =>
    text(value, { color: MUTED, fontSize: size - 1, margin: [0, gap / 4, 0, 0] })
  const labelled = (label: string, value: string): Content => ({
    text: [{ text: `${label}: `, bold: true }, printable(value)],
    margin: [0, gap / 4, 0, 0],
  })
  const value = (cell: LabCell | null, bold = false): Content =>
    cell
      ? {
          text: [
            { text: printable(cell.text), bold },
            { text: `\n${cell.date}`, color: MUTED, fontSize: size - 1.5 },
          ],
        }
      : text('–', { color: MUTED })

  const content: Content[] = [
    {
      columns: [
        text(t('doctor.title'), { bold: true, fontSize: size + 8 }),
        text(t('doctor.made_on', { date: today }), {
          alignment: 'right',
          color: MUTED,
          margin: [0, size / 1.5, 0, 0],
        }),
      ],
    },
  ]
  if (own.name) content.push(text(own.name, { bold: true, fontSize: size + 2 }))
  if (sheet.person) content.push(text(sheet.person))
  if (sheet.urgent.length > 0) {
    content.push({
      table: {
        widths: ['*'],
        body: [[{ text: printable(`${t('doctor.urgent_print')} ${sheet.urgent.join('; ')}`), bold: true, color: RED }]],
      },
      layout: { hLineColor: () => RED, vLineColor: () => RED },
      margin: [0, gap, 0, 0],
    })
  }
  if (own.note) content.push(heading(t('doctor.note_print')), text(own.note))

  content.push(heading(t('doctor.labs_title')))
  if (!sheet.hasLabs) content.push(text(t('doctor.labs_none')))
  else if (sheet.labs.length === 0) content.push(text(t('doctor.labs_fine')))
  else {
    content.push({
      table: {
        headerRows: 1,
        widths: size < 9 ? ['24%', '15%', '15%', '11%', '35%'] : ['26%', '16%', '16%', '14%', '28%'],
        body: [
          (['test', 'before', 'last', 'range', 'change'] as const).map((column) =>
            text(t(`doctor.column_${column}`), { bold: true, color: MUTED, fontSize: size - 1 }),
          ),
          ...sheet.labs.map((row) => [
            text(row.name, { bold: true }),
            value(row.before),
            value(row.last, true),
            text(row.range || '–'),
            text(row.comment, row.outside ? { color: RED } : {}),
          ]),
        ],
      },
      layout: {
        hLineWidth: (index, node) => (index === 0 || index === node.table.body.length ? 0 : 0.5),
        vLineWidth: () => 0,
        hLineColor: () => LINE,
        paddingLeft: () => 0,
        paddingRight: () => 6,
        paddingTop: () => gap / 4,
        paddingBottom: () => gap / 4,
      },
    })
  }
  if (sheet.signs.length > 0) {
    content.push(labelled(t('doctor.signs_title'), ''), { ul: sheet.signs.map((item) => printable(item)) })
  }
  if (sheet.moreOutside) content.push(labelled(t('doctor.labs_more'), sheet.moreOutside))
  if (sheet.normal) content.push(labelled(t('doctor.labs_normal'), sheet.normal))
  if (sheet.unjudged) content.push(labelled(t('doctor.labs_unjudged'), sheet.unjudged))
  if (sheet.hasLabs) content.push(small(t('doctor.labs_note')))

  content.push(heading(t('doctor.factors_title')))
  if (!sheet.assessedOn) content.push(text(t('doctor.factors_none')))
  else {
    if (sheet.factors.length > 0) {
      // A dense sheet has no room for one line each.
      content.push(size < 9 ? text(sheet.factors.join('; ')) : { ul: sheet.factors.map((item) => printable(item)) })
    } else content.push(text(t('doctor.factors_fine')))
    if (sheet.answers.length > 0) {
      content.push(labelled(t('doctor.answers_title'), sheet.answers.join('; ')))
    }
    content.push(
      labelled(t('doctor.estimates_title'), `${demo ? `${t('doctor.demo')} ` : ''}${sheet.estimates.join('; ')}`),
      small(`${t('doctor.answers_from', { date: sheet.assessedOn })} ${t('doctor.estimates_note')}`),
    )
  }

  if (own.questions.length > 0) {
    content.push(heading(t('doctor.questions_title')), {
      ol: own.questions.map((question): Content => {
        const words = text(question, { margin: [0, 0, 0, gap / 3] })
        const line: Content = {
          canvas: [{ type: 'line', x1: 0, y1: 0, x2: WIDTH - 20, y2: 0, lineWidth: 0.5, lineColor: LINE }],
          margin: [0, size * 1.4, 0, gap / 2],
        }
        return answerLines ? { stack: [words, line] } : words
      }),
    })
  }

  return {
    pageSize: 'A4',
    pageMargins: [PAGE_MARGIN, PAGE_MARGIN - 6, PAGE_MARGIN, PAGE_MARGIN + 14],
    info: { title: t('doctor.title'), creator: 'MedRisk' },
    language: getLocale(),
    defaultStyle: { font: 'NotoSans', fontSize: size, lineHeight: 1.1, color: '#17292f' },
    content,
    footer: text(t('doctor.footer'), {
      color: MUTED,
      fontSize: 7.5,
      margin: [PAGE_MARGIN, 12, PAGE_MARGIN, 0],
    }),
  }
}

/** The number of pages stands uncompressed in the page tree of the file. */
export function countPages(file: Uint8Array): number {
  const source = new TextDecoder('latin1').decode(file)
  return (source.match(/\/Type\s*\/Page\b/g) ?? []).length
}

/**
 * Makes the sheet as a PDF file in the browser: nothing is sent. The program that writes PDF
 * files is large, so it is loaded only here.
 */
export async function makePdf(
  sheet: DoctorSheet,
  own: OwnWords,
  fonts: PdfFonts,
  options: { today: string; demo: boolean },
): Promise<Uint8Array> {
  const { default: pdfMake } = await import('pdfmake/build/pdfmake')
  pdfMake.addVirtualFileSystem({
    'NotoSans-Regular.ttf': base64(fonts.regular),
    'NotoSans-Bold.ttf': base64(fonts.bold),
  })
  pdfMake.addFonts({ NotoSans: { normal: 'NotoSans-Regular.ttf', bold: 'NotoSans-Bold.ttf' } })

  let file: Uint8Array = new Uint8Array()
  for (const layout of LAYOUTS) {
    file = await pdfMake.createPdf(definition(sheet, own, layout, options)).getBuffer()
    if (countPages(file) === 1) break
  }
  return file
}

function base64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}
