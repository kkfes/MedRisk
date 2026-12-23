/** The names of the months by their first letters, in Russian and English. */
const MONTHS: RegExp[] = [
  /^(?:янв|jan)/, /^(?:фев|feb)/, /^(?:мар|mar)/, /^(?:апр|apr)/, /^(?:ма[йя]|may)/, /^(?:июн|jun)/,
  /^(?:июл|jul)/, /^(?:авг|aug)/, /^(?:сен|sep)/, /^(?:окт|oct)/, /^(?:ноя|nov)/, /^(?:дек|dec)/,
]

const TAKEN =
  /(?<!\p{L})(?:взят\p{L}*|забор\p{L}*|забран\p{L}*|отбор\p{L}*|collected|collection|drawn|date taken|sampling date|sample date)(?!\p{L})/gu
/** The next heading of a line: a date behind it is another date. */
const OTHER_DATE =
  /дат[аы]|(?<!\p{L})(?:date|dob|born|received|reported|printed|birth)(?!\p{L})|рожд|результ|выдач|печат|готов|регистр|поступ|выполн/u
const DATE =
  /(?<!\d)(?:(\d{4})-(\d{2})-(\d{2})|(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})(?!\d)|(\d{1,2})\/(\d{1,2})\/(\d{4})|(\d{1,2})[ -](\p{L}{3,9})\.?,?[ -](\d{4})|(?<!\p{L})(\p{L}{3,9})\.? (\d{1,2}),? (\d{4}))/u

/** The date of today where the person is, as `YYYY-MM-DD`. */
export function today(): string {
  const now = new Date()
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

/** The first day the service accepts. */
export const EARLIEST_DATE = '1950-01-01'

export function isPossibleDate(date: string): boolean {
  return date >= EARLIEST_DATE && date <= today()
}

function toIso(year: number, month: number, day: number): string {
  return [String(year).padStart(4, '0'), ...[month, day].map((part) => String(part).padStart(2, '0'))].join('-')
}

function monthOf(name: string): number {
  return MONTHS.findIndex((pattern) => pattern.test(name)) + 1
}

/** `null` when the text begins with no date, or with one that can be read in two ways. */
function readDate(match: RegExpMatchArray): string | null {
  const [, y1, m1, d1, d2, m2, y2, a, b, y3, d4, m4, y4, m5, d5, y5] = match
  let year: number, month: number, day: number
  if (y1) [year, month, day] = [Number(y1), Number(m1), Number(d1)]
  else if (y2) [year, month, day] = [Number(y2.length === 2 ? `20${y2}` : y2), Number(m2), Number(d2)]
  else if (y3) {
    // 03/04/2026 is March in one country and April in another.
    if (Number(a) <= 12 && Number(b) <= 12 && a !== b) return null
    ;[year, month, day] =
      Number(a) > 12 ? [Number(y3), Number(b), Number(a)] : [Number(y3), Number(a), Number(b)]
  } else if (y4) [year, month, day] = [Number(y4), monthOf(m4), Number(d4)]
  else [year, month, day] = [Number(y5), monthOf(m5), Number(d5)]

  const isReal = month >= 1 && month <= 12 && day >= 1 && day <= new Date(year, month, 0).getDate()
  const iso = toIso(year, month, day)
  return isReal && isPossibleDate(iso) ? iso : null
}

/**
 * The day the sample was taken. A report holds other dates too: of the birth, of the
 * order, of the print. So only a date that stands right behind such a heading counts,
 * and two different ones give an empty text: the person then enters the date.
 */
export function findTakenOn(rawLines: string[]): string {
  const lines = rawLines.map((line) => line.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim())
  const found = new Set<string | null>()
  lines.forEach((line, index) => {
    for (const heading of line.matchAll(TAKEN)) {
      const rest = line.slice(heading.index + heading[0].length)
      const match = rest.match(DATE)
      if (match) {
        const between = rest.slice(0, match.index)
        if (between.length <= 40 && !/\d/.test(between) && !OTHER_DATE.test(between)) {
          found.add(readDate(match))
        }
        continue
      }
      // The date may stand in the line below, if this line has no other heading.
      const others = line.slice(0, heading.index).replace(/дат[аы]|date/u, '') + rest
      const below = lines[index + 1]?.match(DATE)
      if (below?.index === 0 && !OTHER_DATE.test(others)) found.add(readDate(below))
    }
  })
  return found.size === 1 ? ([...found][0] ?? '') : ''
}
