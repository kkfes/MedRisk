import type { Sex } from '../api/types'
import type { LabEntry } from './interpret'
import { LAB_TESTS, labTest, type LabTest, type LabTestId, type Range } from './tests'

/**
 * Finds blood test results in the text lines of a laboratory report, in Russian
 * or English.
 *
 * A wrong value is worse than a missing one, so a line is used only when its
 * test, value and unit are clear. The rest is reported as `unread`, and the
 * person types it in.
 */
export interface ParsedReport {
  entries: LabEntry[]
  /** Tests that were recognised without a clear value. */
  unread: LabTestId[]
  sex: Sex | ''
}

/** The first match wins: "glycated haemoglobin" stands before "haemoglobin". */
const NAMES: Array<[LabTestId, RegExp]> = [
  ['hba1c', /гликированн|гликозилир|гликогемоглоб|glycated|glycosylated|a1c/],
  ['hdl', /лпвп|высокой плотности|hdl|high.density/],
  ['ldl', /лпнп|низкой плотности|ldl|low.density/],
  ['total_cholesterol', /холестерин|холестерол|cholesterol/],
  ['triglycerides', /триглицерид|triglyceride/],
  ['glucose', /глюкоз|glucose|сахар крови/],
  ['hemoglobin', /гемоглобин|ha?emoglobin|(?<!\p{L})(?:hgb|hb)(?!\p{L})/u],
  ['hematocrit', /гематокрит|ha?ematocrit|(?<!\p{L})hct(?!\p{L})/u],
  ['erythrocytes', /эритроцит|erythrocyte|red blood cell|(?<!\p{L})rbc(?!\p{L})/u],
  ['leukocytes', /лейкоцит|leu[kc]ocyte|white blood cell|(?<!\p{L})wbc(?!\p{L})/u],
  ['platelets', /тромбоцит|platelet|(?<!\p{L})plt(?!\p{L})/u],
  ['esr', /(?<!\p{L})[сc][оo][эe](?!\p{L})|скорость оседания|(?<!\p{L})esr(?!\p{L})|sedimentation/u],
  ['crp', /[сc].?реактивн|(?<!\p{L})срб(?!\p{L})|(?<!\p{L})(?:hs.?)?crp(?!\p{L})|c.reactive/u],
  ['alt', /аланинаминотрансфераз|аланин.аминотрансфераз|(?<!\p{L})(?:алт|алат|alt|alat|sgpt)(?!\p{L})|alanine/u],
  ['ast', /аспартатаминотрансфераз|аспартат.аминотрансфераз|(?<!\p{L})(?:аст|асат|ast|asat|sgot)(?!\p{L})|aspartate/u],
  ['bilirubin', /билирубин|bilirubin/],
  ['total_protein', /общий белок|белок общий|total protein|protein,? total/],
  ['creatinine', /креатинин|creatinine/],
  ['uric_acid', /мочевая кислота|uric acid|(?<!\p{L})urate/u],
  ['urea', /мочевина|(?<!\p{L})urea(?!\p{L})/u],
  ['potassium', /(?<!\p{L})калий|potassium/u],
  ['ferritin', /ферритин|ferritin/],
  ['iron', /железо|(?<!\p{L})iron(?!\p{L})/u],
  ['vitamin_d', /витамин d|витамин д(?!\p{L})|vitamin d|гидроксивитамин|hydroxyvitamin/u],
  ['tsh', /(?<!\p{L})(?:ттг|tsh)(?!\p{L})|тиреотропн|thyroid.stimulating/u],
]

/** Tests that share a word with one of the above but measure something else. */
const OTHER_TESTS = new RegExp(
  [
    'средн', 'mean', 'ширина', 'width', 'распредел', 'distribution', 'индекс', 'index',
    'соотнош', 'отношен', 'ratio', 'коэфф', 'атероген', 'mch', 'mcv', 'mpv', 'rdw', 'pdw', 'p-lcr',
    'нагрузк', 'через', 'после', '\\d ?h(?!\\p{L})', 'postprandial', 'tolerance',
    'связыва', 'binding', 'ожсс', 'tibc', 'антител', 'antibod', 'незрел', 'immature',
    'скф', 'gfr', 'nitrogen', '(?<!\\p{L})bun(?!\\p{L})',
    'ретикулоцит', 'reticulocyte', 'дельта', 'гаптоглобин', 'haptoglobin', 'гипохром', 'hypochrom', 'клиренс', 'clearance', 'прям', 'direct', 'связанн', 'conjugated',
    'не.?лпвп', 'non.?hdl', 'очень низкой', 'very low', 'лпонп', 'vldl', 'остаточн', 'remnant',
    '(?<!\\p{L})моч[аеиу](?!\\p{L})', 'urin',
  ].join('|'),
  'u',
)
/** A direct measurement of HDL or LDL is still HDL or LDL. */
const DIRECT_METHOD = /прям\S*|direct/g

const URINE_SECTION = /(?<!\p{L})моч[аеиу](?!\p{L})|urin(?:e|alysis)/u
const BLOOD_SECTION = /кров|сыворот|плазм|гематолог|биохими|липид|blood|serum|plasma|h(?:a?)ematology|biochemistry|lipid/

const UNIT_PATTERNS: Array<[string, string]> = [
  ['10⁹/L', '(?:[xх×*]\\s*)?10\\s*[*^e]{0,2}\\s*9\\s*(?:кл\\.?|cells)?/[лl]'],
  ['10¹²/L', '(?:[xх×*]\\s*)?10\\s*[*^e]{0,2}\\s*12\\s*(?:кл\\.?|cells)?/[лl]'],
  ['10⁹/L', '(?:тыс\\.?|thousand|(?:[xх×*]\\s*)?10\\s*[*^e]{0,2}\\s*3|k)/(?:мкл|мм3|[μu]l|mm3)'],
  ['10¹²/L', '(?:млн\\.?|million|(?:[xх×*]\\s*)?10\\s*[*^e]{0,2}\\s*6|m|т)/(?:мкл|мм3|[μu]l|mm3|л)'],
  ['µmol/L', '(?:мкмоль|[μu]mol)/[лl]'],
  ['nmol/L', '(?:нмоль|nmol)/[лl]'],
  ['mmol/L', '(?:ммоль|mmol|мэкв|meq)/[лl]'],
  ['mg/dL', '(?:мг|mg)/(?:дл|dl)'],
  ['µg/dL', '(?:мкг|[μu]g|mcg)/(?:дл|dl)'],
  ['g/dL', '(?:г|g)/(?:дл|dl)'],
  ['mg/L', '(?:мг|mg)/[лl]'],
  ['µg/L', '(?:мкг|[μu]g|mcg)/[лl]'],
  ['g/L', '(?:г|g)/[лl]'],
  ['ng/mL', '(?:нг|ng)/(?:мл|ml)'],
  ['mIU/L', '(?:мкме|мкмед|мкед|[μu]i?u|mciu)/(?:мл|ml)|(?:мме|ммед|мед|mi?u)/[лl]'],
  ['U/L', '(?:ед\\.?|ме|е|i?u)/[лl]'],
  ['mm/h', '(?:мм|mm)/(?:час|ч|hr|h)'],
  ['%', '%'],
  // A superscript may land on a line of its own: the size of the value then tells the unit.
  ['', '(?:[xх×*]\\s*)?10\\s*\\^?\\s*(?:кл\\.?|cells)?/[лl]'],
]
const UNITS = UNIT_PATTERNS.map(
  ([label, source]) => [label, new RegExp(`(?<![\\p{L}])(?:${source})(?![\\p{L}\\d])`, 'u')] as const,
)

const NUMBER = '\\d+(?:\\.\\d+)?'
const BOUNDARY_BEFORE = '(?<![\\p{L}\\d.])'
const BOUNDARY_AFTER = '(?![\\p{L}\\d]|\\.\\d)'
const RANGES = new RegExp(
  `(?<!\\p{L})(?:от|from)\\s*(${NUMBER})\\s*(?:до|to)\\s*(${NUMBER})${BOUNDARY_AFTER}` +
    `|${BOUNDARY_BEFORE}(${NUMBER})\\s*(?:-|\\.{2,}|÷)\\s*(${NUMBER})${BOUNDARY_AFTER}` +
    `|(<=|>=|<|>|≤|≥|(?<!\\p{L})(?:не более|не менее|менее|более|до|от|up to|below|above|less than|more than))\\s*(${NUMBER})${BOUNDARY_AFTER}`,
  'gu',
)
/** "01" is the code of a laboratory, not a value. */
const FREE_NUMBER = new RegExp(`(?<![\\p{L}\\d.\\-])(?!0\\d)${NUMBER}(?![\\p{L}\\d\\-]|\\.\\d)`, 'u')
const LOWER_LIMIT = /^(?:>|≥|не менее|более|от|above|more)/
/** Flags and headings that may stand between a value and its range. */
const FLAGS = /(?<!\p{L})(?:hh?|ll?|вн|в|н|n|high|low|выше|ниже|повышен\S*|понижен\S*|норм\S*|normal|ref\S*|реф\S*)(?!\p{L})|[↑↓▲▼*+!()[\]:;|,.\-\s]/gu
/** A range with such a word is one step of a scale, for example "< 20 deficiency". */
const SCALE = /дефицит|недостат|погран|желат|оптим|риск|высок|низк|умерен|defici|insuff|border|desir|optim|risk|moderate|высш/

function normalise(line: string): string {
  return (
    line
      .normalize('NFKC')
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/[\u00b5\u03bc]/g, 'μ')
      .replace(/[‐‑‒–—−]/g, '-')
      .replace(/(\d),(?=\d)/g, '$1.')
      .replace(/\s*\/\s*/g, '/')
      .replace(/([<>])\s*or\s*=/g, '$1=')
      .replace(/\b\d{1,2}\.\d{1,2}\.\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
      // 25-OH vitamin D: the number is a part of the name.
      .replace(/25\s*[-(]*\s*(?:oh|он|о[hн]|гидрокси|hydroxy)\)?/g, ' oh')
      .replace(/^\s*\d+[.)]?\s+(?=\p{L})/u, '')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

interface Line {
  text: string
  /** The words before the first number. */
  label: string
  hasNumber: boolean
  /** Starts with a small letter: the end of a name that began one line above. */
  continues: boolean
}

function readLine(raw: string): Line {
  const text = normalise(raw)
  const unitless = UNITS.reduce((rest, [, pattern]) => rest.replace(pattern, ' '), text)
  const start = unitless.search(
    new RegExp(`${FREE_NUMBER.source}|[<>≤≥]|${BOUNDARY_BEFORE}${NUMBER}\\s*-\\s*\\d`, 'u'),
  )
  return {
    text,
    label: (start < 0 ? unitless : unitless.slice(0, start)).trim(),
    hasNumber: start >= 0,
    continues: /^\s*\p{Ll}/u.test(raw.normalize('NFKC')),
  }
}

function findTest(label: string): LabTestId | null {
  const id = NAMES.find(([, pattern]) => pattern.test(label))?.[0] ?? null
  const checked = id === 'hdl' || id === 'ldl' ? label.replace(DIRECT_METHOD, '') : label
  return id && !OTHER_TESTS.test(checked) ? id : null
}

/** A long name is often broken over the lines above and below its value. */
function fullLabel(lines: Line[], index: number): string {
  const line = lines[index]
  const wordsAt = (other: Line | undefined) => (other && !other.hasNumber ? other.label : '')
  const before = wordsAt(lines[index - 1])
  const after = wordsAt(lines[index + 1])
  let label = line.label
  if (!/\p{L}{2}/u.test(label)) {
    return `${before} ${after}`
  }
  if (line.continues || !NAMES.some(([, pattern]) => pattern.test(label))) {
    label = `${before} ${label}`
  }
  // "Cholesterol" alone may go on with "HDL" on the next line, "bilirubin" with "direct".
  if (/холест|cholest|липопрот|lipoprot|билируб|bilirub/.test(label)) {
    label = `${label} ${after}`
  }
  return label
}

function toRange(match: RegExpMatchArray): Range | null {
  const [, fromLow, toHigh, low = fromLow, high = toHigh, sign, bound] = match
  if (low !== undefined) {
    return Number(low) < Number(high) ? { low: Number(low), high: Number(high) } : null
  }
  const limit = Number(bound)
  return LOWER_LIMIT.test(sign) ? { low: limit, high: null } : { low: null, high: limit }
}

/** A normal range overlaps the general one; "5.2 - 6.2 borderline" lies beside it. */
function isNormalRange(test: LabTest, range: Range, factor: number): boolean {
  const general = 'low' in test.range ? [test.range] : Object.values(test.range)
  return general.some(
    ({ low, high }) =>
      (range.low === null || high === null || range.low * factor < high) &&
      (range.high === null || low === null || range.high * factor > low),
  )
}

/** A line beside the value that holds another step of a scale or another range. */
function continuesScale(line: Line | undefined): boolean {
  if (!line || NAMES.some(([, pattern]) => pattern.test(line.label))) return false
  const words = /\p{L}{3}/u.test(line.label)
  return SCALE.test(line.text) || (!words && [...line.text.matchAll(RANGES)].length > 0)
}

function readRange(tail: string): Range | undefined {
  const ranges = [...tail.matchAll(RANGES)]
  if (ranges.length !== 1 || SCALE.test(tail)) {
    return undefined
  }
  const before = tail.slice(0, ranges[0].index).replace(FLAGS, '')
  return before === '' ? (toRange(ranges[0]) ?? undefined) : undefined
}

/** Without a printed unit the size of the value has to leave only one possible. */
function guessUnit(test: LabTest, value: number): string | null {
  const possible = test.units.filter((unit) => isPlausible(test, value * unit.factor))
  const factors = new Set(possible.map((unit) => unit.factor))
  return factors.size === 1 ? possible[0].label : null
}

function isPlausible(test: LabTest, value: number): boolean {
  return value >= test.plausible[0] && value <= test.plausible[1]
}

/** The value, the unit and the range of a line, after the name of the test. */
function readResult(test: LabTest, text: string): LabEntry | null {
  const units = UNITS.filter(([, pattern]) => pattern.test(text)).map(([label]) => label)
  const rest = UNITS.reduce((line, [, pattern]) => line.replace(pattern, ' '), text)
    // "(WBC)" and "(25-OH)" belong to the name, "(3.9 - 5.5)" is a range.
    .replace(/\([^)]*\p{L}{2}[^)]*\)/gu, ' ')
  // Another unit, for example "per field of view", means another test.
  if (/[\p{L}\d]\/\p{L}/u.test(rest) || new Set(units).size > 1) {
    return null
  }

  const withoutRanges = rest.replace(RANGES, (match) => ' '.repeat(match.length))
  const free = withoutRanges.match(FREE_NUMBER)
  const bounded = rest.match(/[<>≤≥]=?\s*(\d+(?:\.\d+)?)/)
  let value: string
  let end: number
  if (free && !(bounded && (bounded.index as number) < (free.index as number))) {
    value = free[0]
    end = (free.index as number) + value.length
  } else if (bounded) {
    // "< 0.6": the laboratory measured less than it can count.
    value = bounded[1]
    end = (bounded.index as number) + bounded[0].length
  } else {
    return null
  }

  const unit = units[0] || guessUnit(test, Number(value))
  const known = test.units.find(({ label }) => label === unit)
  if (!known || !isPlausible(test, Number(value) * known.factor)) {
    return null
  }
  const range = readRange(rest.slice(end))
  const printedRange = range && isNormalRange(test, range, known.factor) ? range : undefined
  return { testId: test.id, value, unit: known.label, printedRange }
}

function findSex(lines: Line[]): Sex | '' {
  for (const { text } of lines) {
    const match = text.match(/(?<!\p{L})(?:пол|sex|gender)\s*[:.]?\s*(муж|м(?!\p{L})|male|m(?!\p{L})|жен|ж(?!\p{L})|female|f(?!\p{L}))/u)
    if (match) return /^[мm]/.test(match[1]) ? 'male' : 'female'
  }
  return ''
}

export function parseReport(rawLines: string[]): ParsedReport {
  const lines = rawLines.map(readLine).filter((line) => line.text !== '')
  const entries = new Map<LabTestId, LabEntry>()
  const unread = new Set<LabTestId>()
  let urine = false

  lines.forEach((line, index) => {
    if (!line.hasNumber) {
      if (URINE_SECTION.test(line.text)) urine = true
      else if (BLOOD_SECTION.test(line.text)) urine = false
      return
    }
    const id = urine ? null : findTest(fullLabel(lines, index))
    if (!id || entries.has(id)) return
    const entry = readResult(labTest(id), line.text)
    if (entry && [lines[index - 1], lines[index + 1]].some(continuesScale)) {
      entry.printedRange = undefined
    }
    if (entry) entries.set(id, entry)
    else unread.add(id)
  })

  return {
    entries: LAB_TESTS.flatMap(({ id }) => entries.get(id) ?? []),
    unread: LAB_TESTS.map(({ id }) => id).filter((id) => unread.has(id) && !entries.has(id)),
    sex: findSex(lines),
  }
}
