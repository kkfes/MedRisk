import type { Sex } from '../api/types'
import type { LabEntry, OtherResult } from './interpret'
import { findTakenOn } from './takenOn'
import { LAB_TESTS, labTest, type LabTest, type LabTestId, type Range } from './tests'

/**
 * Finds blood test results in the text lines of a laboratory report, in Russian
 * or English.
 *
 * A wrong value is worse than a missing one, so a line is used only when its
 * test, value and unit are clear. The rest is reported as `unread`, and the
 * person types it in. A result of a test that is not in `LAB_TESTS` is returned
 * the way the report prints it.
 */
export interface ParsedReport {
  entries: LabEntry[]
  /** Results of tests that MedRisk does not know, in the order of the report. */
  others: OtherResult[]
  /** Tests that were recognised without a clear value. */
  unread: LabTestId[]
  sex: Sex | ''
  /** The day the sample was taken as `YYYY-MM-DD`, empty when the report does not say it clearly. */
  takenOn: string
}

/** The first match wins: "glycated haemoglobin" stands before "haemoglobin". */
const NAMES: Array<[LabTestId, RegExp]> = [
  ['mchc', /mchc|средн\S* концентрац\S* (?:гемоглобин|hb)|mean corpuscular ha?emoglobin conc/],
  ['mch', /(?<!\p{L})mch(?!\p{L})|средн\S* содержан\S* (?:гемоглобин|hb)|mean corpuscular ha?emoglobin/u],
  ['mcv', /(?<!\p{L})mcv(?!\p{L})|средн\S* об[ъь]ем\S* эритроц|mean corpuscular volume/u],
  ['rdw', /(?<!\p{L})rdw(?!\p{L})|(?:ширина распределения|гетерогенность) эритроц|red cell distribution/u],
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
    'ретикулоцит', 'reticulocyte', 'нормобласт', 'ядросодержащ', 'nucleated', 'nrbc', 'дельта', 'гаптоглобин', 'haptoglobin', 'гипохром', 'hypochrom', 'клиренс', 'clearance', 'прям', 'direct', 'связанн', 'conjugated',
    'не.?лпвп', 'non.?hdl', 'очень низкой', 'very low', 'лпонп', 'vldl', 'остаточн', 'remnant',
    '(?<!\\p{L})моч[аеиу](?!\\p{L})', 'urin',
  ].join('|'),
  'u',
)
/** Their names hold the words of `OTHER_TESTS`, and little else can be confused with them. */
const RED_CELL_INDICES: ReadonlySet<LabTestId> = new Set(['mcv', 'mch', 'mchc', 'rdw'])
const NOT_AN_INDEX = /rdw.?sd|ретикул|reticul/

/** A direct measurement of HDL or LDL is still HDL or LDL. */
const DIRECT_METHOD = /прям\S*|direct/g

const URINE_SECTION = /(?<!\p{L})моч[аеиу](?!\p{L})|urin(?:e|alysis)/u
const STOOL_SECTION = /(?<!\p{L})кал[ае]?(?!\p{L})|копрограмм|stool|fa?eces/u
const BLOOD_SECTION = /кров|сыворот|плазм|гематолог|биохими|липид|blood|serum|plasma|h(?:a?)ematology|biochemistry|lipid/

const UNIT_PATTERNS: Array<[string, string]> = [
  ['10⁹/L', '(?:[xх×*]\\s*)?10\\s*[*^e]{0,2}\\s*9\\s*(?:кл\\.?|cells)?/[лl]'],
  ['10¹²/L', '(?:[xх×*]\\s*)?10\\s*[*^e]{0,2}\\s*12\\s*(?:кл\\.?|cells)?/[лl]'],
  ['10⁹/L', '(?:тыс\\.?|thousand|(?:[xх×*]\\s*)?10\\s*[*^e]{0,2}\\s*3|k)/(?:мкл|мм3|[μu]l|mm3)'],
  ['10¹²/L', '(?:млн\\.?|мнл\\.?|million|(?:[xх×*]\\s*)?10\\s*[*^e]{0,2}\\s*6|m|т)/(?:мкл|мм3|[μu]l|mm3|л)'],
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
  ['fL', 'фл|fl'],
  ['pg', '(?:пг|pg)(?!/)'],
  ['%', '%'],
  // A superscript may land on a line of its own: the size of the value then tells the unit.
  ['', '(?:[xх×*]\\s*)?10\\s*\\^?\\s*(?:кл\\.?|cells)?/[лl]'],
]
const UNITS = UNIT_PATTERNS.map(
  ([label, source]) => [label, new RegExp(`(?<![\\p{L}])(?:${source})(?![\\p{L}\\d])`, 'u')] as const,
)

const STARTS_WITH_UNIT = new RegExp(
  `^(?:${UNIT_PATTERNS.map(([, source]) => source).join('|')})(?![\\p{L}\\d])`,
  'iu',
)

/** Units of tests that MedRisk does not know, read only behind a value. */
const OTHER_UNIT =
  /(?<![\p{L}\d/])(?:\/100 ?(?:wbc|лейк\S*)|[\p{L}μ]{1,8}\.?(?:\/(?:\d+(?:\.\d+)? ?)?[\p{L}μ]{1,6}\d?)+|сек\.?|sec\.?|seconds|мин\.?|min\.?|ед\.?|ме|мм|mm)(?![\p{L}\d/])/u
/** Lines of the page header and of the comments that look like a result. */
const NO_RESULT =
  /возраст|не обнаруж|отрицат|отсутств|негатив|negative|not (?:detected|applicable)|(?<!\p{L})dnr(?!\p{L})|(?<!\p{L})(?:лет|год|years?|age|стр|page|тел|phone|факс|fax|дата|date|заявк\S*|заказ\S*|адрес|address|лицензи\S*)(?!\p{L})|№|дефицит|недостат|погран|желат|оптим|риск|умерен|норм[аы](?!\p{L})|defici|insuff|border|desir|optim|risk|moderate/u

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

/** Stands before "oh" where the 25 of 25-OH vitamin D was. */
const TWENTY_FIVE = '\ue025'

/** One spelling for signs, spaces and numbers; the letters stay as printed. */
function clean(line: string): string {
  return (
    line
      .normalize('NFKC')
      .replace(/[\u00b5\u03bc]/g, 'μ')
      .replace(/[‐‑‒–—−]/g, '-')
      .replace(/(\d),(?=\d)/g, '$1.')
      .replace(/\s*\/\s*/g, '/')
      .replace(/([<>])\s*or\s*=/gi, '$1=')
      .replace(/\b\d{1,2}\.\d{1,2}\.\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
      // 25-OH vitamin D: the number is a part of the name.
      .replace(/25\s*[-(]*\s*(?:oh|он|о[hн]|гидрокси|hydroxy)\)?/gi, ` ${TWENTY_FIVE}oh`)
      // The number of a row, but not "16 мм/ч": there it is the value.
      .replace(/^\s*\d+[.)]?\s+(?=\p{L})/u, (number, _at, all: string) =>
        STARTS_WITH_UNIT.test(all.slice(number.length)) ? number : '',
      )
      .replace(/\s+/g, ' ')
      .trim()
  )
}

interface Line {
  text: string
  /** The same text with the letters as printed. */
  printed: string
  /** The words before the first number. */
  label: string
  hasNumber: boolean
  /** Starts with a small letter: the end of a name that began one line above. */
  continues: boolean
}

function readLine(raw: string): Line {
  const printed = clean(raw)
  const text = printed.toLowerCase().replace(/ё/g, 'е')
  const unitless = UNITS.reduce((rest, [, pattern]) => rest.replace(pattern, ' '), text)
  const start = unitless.search(
    new RegExp(`${FREE_NUMBER.source}|[<>≤≥]|${BOUNDARY_BEFORE}${NUMBER}\\s*-\\s*\\d`, 'u'),
  )
  return {
    text,
    printed,
    label: (start < 0 ? unitless : unitless.slice(0, start)).trim(),
    hasNumber: start >= 0,
    continues: /^\s*\p{Ll}(?!\p{Lu})/u.test(raw.normalize('NFKC')),
  }
}

/**
 * A name in brackets may end on the next line, under the value:
 * "MCH (Hb in a 27.6 pg" and "cell) 27.0 - 34.0".
 */
function joinBrackets(rawLines: string[]): string[] {
  const lines = [...rawLines]
  for (let index = 0; index + 1 < lines.length; index += 1) {
    const line = lines[index]
    const open = line.match(/^([^()]*(?:\([^()]*\)[^()]*)*\([^()\d]*\p{L}\S*?)\s+(\d[^()]*)$/u)
    const close = open && lines[index + 1].match(/^\s*([^()\d]{1,40}\))(.*)$/)
    if (open && close) {
      lines[index] = `${open[1]} ${close[1]} ${open[2]} ${close[2]}`
      lines[index + 1] = ''
    }
  }
  return lines
}

function findTest(label: string): LabTestId | null {
  const id = NAMES.find(([, pattern]) => pattern.test(label))?.[0] ?? null
  if (id && RED_CELL_INDICES.has(id)) {
    return NOT_AN_INDEX.test(label) ? null : id
  }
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

function readRange(tail: string, fromPhoto = false): Range | undefined {
  const ranges = [...tail.matchAll(RANGES)]
  if (ranges.length !== 1 || SCALE.test(tail)) {
    return undefined
  }
  const before = tail.slice(0, ranges[0].index).replace(FLAGS, '')
  // The smallest print is the unit: "108 rin 120-140" was "108 г/л 120-140".
  const isLostUnit = fromPhoto && /^[^\d<>≤≥]{1,8}$/.test(before)
  return before === '' || isLostUnit ? (toRange(ranges[0]) ?? undefined) : undefined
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

/** "294" beside "19.0 - 37.0" was 29.4: the point is the first thing a photo loses. */
function hasLostPoint(value: string, tail: string): boolean {
  return /^\d{2,}$/.test(value) && [...tail.matchAll(RANGES)].some(([range]) => /\d\.\d.*\d\.\d|^[^\d]+\d+\.\d/.test(range))
}

/** The value, the unit and the range of a line, after the name of the test. */
function readResult(test: LabTest, text: string, fromPhoto: boolean): LabEntry | null {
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
  } else if (bounded && !(fromPhoto && [...rest.matchAll(RANGES)].length < 2)) {
    // On a photo a single "< 5.0" is the range of a value that was not recognised.
    // "< 0.6": the laboratory measured less than it can count.
    value = bounded[1]
    end = (bounded.index as number) + bounded[0].length
  } else {
    return null
  }

  if (fromPhoto && hasLostPoint(value, rest.slice(end))) {
    return null
  }

  const unit = units[0] || guessUnit(test, Number(value))
  const known = test.units.find(({ label }) => label === unit)
  if (!known || !isPlausible(test, Number(value) * known.factor)) {
    return null
  }
  const range = readRange(rest.slice(end), fromPhoto)
  // A number alone may be a part of a number, or belong to the row above or below.
  if (fromPhoto && !units[0] && !range) return null
  const printedRange = range && isNormalRange(test, range, known.factor) ? range : undefined
  return { testId: test.id, value, unit: known.label, printedRange }
}

const blank = (match: string) => ' '.repeat(match.length)
const letters = (text: string) => text.match(/\p{L}/gu)?.length ?? 0

/** Reads a line of a test without its own rules. A sentence or a step of a scale gives `null`. */
function readOther(
  lines: Line[],
  index: number,
  sample: OtherResult['sample'],
  fromPhoto: boolean,
): OtherResult | null {
  const { text, printed, continues } = lines[index]
  let unit = ''
  let rest = text.replace(/\([^)]*\p{L}{2}[^)]*\)/gu, blank)
  const known = UNITS.find(([, pattern]) => pattern.test(rest))
  // "Lymphocytes, % 28 % 19 - 37" prints the unit twice.
  const everywhere = known && new RegExp(known[1].source, 'giu')
  if (known && everywhere) {
    unit = known[0] || '10ⁿ/L'
    rest = rest.replace(everywhere, blank)
  } else {
    const start = rest.search(FREE_NUMBER)
    const match = start < 0 ? null : rest.slice(start).match(OTHER_UNIT)
    if (match) {
      const from = start + (match.index as number)
      unit = printed.slice(from, from + match[0].length)
      rest = rest.slice(0, from) + blank(match[0]) + rest.slice(from + match[0].length)
    }
  }

  let ranges = [...rest.matchAll(RANGES)]
  const numbers = [
    ...rest.replace(RANGES, blank).matchAll(new RegExp(FREE_NUMBER.source, 'gu')),
  ].filter((match) => ranges.length === 0 || match.index < ranges[0].index)
  let value: string
  let start: number
  let end: number
  if (numbers.length > 0) {
    const last = numbers[numbers.length - 1]
    // Two numbers: a name such as "CA 125" or the result of last year. Do not guess.
    value = numbers.length === 1 ? last[0] : ''
    start = last.index
    end = start + last[0].length
  } else if (ranges.length === 2 && /^[<>≤≥]/.test(ranges[0][0])) {
    // "< 0.5   < 1.0": less than the laboratory can count.
    value = ranges[0][0].replace(/\s/g, '')
    start = ranges[0].index
    end = start + ranges[0][0].length
    ranges = ranges.slice(1)
  } else {
    return null
  }

  if (fromPhoto && hasLostPoint(value, rest.slice(end))) value = ''

  // The unit may stand between the name and the value.
  const named = everywhere ? printed.replace(everywhere, blank) : printed
  let name = named.slice(0, start)
  const [before, after] = [lines[index - 1], lines[index + 1]]
  const nameless = !/\p{L}/u.test(name)
  if ((continues || nameless) && before && !before.hasNumber) {
    name = `${before.printed} ${name}`
  }
  const isOpen = name.lastIndexOf('(') > name.lastIndexOf(')')
  if ((nameless || isOpen) && after?.continues && !after.hasNumber) {
    name = `${name} ${after.printed}`
  }
  name = name
    .replace(new RegExp(`${TWENTY_FIVE}oh`, 'gi'), '25-OH')
    .replace(/\s+/g, ' ')
    .replace(/^[\s*.,:;-]+|[\s*.,:;-]+$/g, '')

  const tail = rest.slice(end)
  const range =
    ranges.length === 1 && rest.slice(end, ranges[0].index).replace(FLAGS, '') === ''
      ? toRange(ranges[0])
      : null
  const words = tail.replace(RANGES, ' ').trim()
  const isSentence = range ? letters(words) > 40 : letters(words) > 3 && /\s/.test(words)
  // In urine the limits of a drug screen look like values without a range.
  const isClear = range ? value || unit : unit && value && sample === 'blood'
  if (
    !isClear ||
    letters(name) < (range && unit ? 1 : 2) ||
    name.length > 100 ||
    isSentence ||
    NO_RESULT.test(`${name.toLowerCase()} ${tail}`)
  ) {
    return null
  }
  return { name, value, unit, printedRange: range ?? undefined, sample }
}

/** The unit of the line does not belong to the test, for example a share instead of a count. */
function hasOtherUnit(test: LabTest, text: string): boolean {
  const units = UNITS.filter(([label, pattern]) => label && pattern.test(text))
  return units.length > 0 && !units.some(([label]) => test.units.some((unit) => unit.label === label))
}

function findSex(lines: Line[]): Sex | '' {
  for (const { text } of lines) {
    const match = text.match(/(?<!\p{L})(?:пол|sex|gender)\s*[:.]?\s*(муж|м(?!\p{L})|male|m(?!\p{L})|жен|ж(?!\p{L})|female|f(?!\p{L}))/u)
    if (match) return /^[мm]/.test(match[1]) ? 'male' : 'female'
  }
  return ''
}

/**
 * `fromPhoto`: the lines were recognised on a picture, so a part of a line may be missing
 * or wrong. The value is then read only when nothing speaks against it.
 */
export function parseReport(rawLines: string[], fromPhoto = false): ParsedReport {
  const lines = joinBrackets(rawLines).map(readLine).filter((line) => line.text !== '')
  const entries = new Map<LabTestId, LabEntry>()
  const unread = new Set<LabTestId>()
  const others = new Map<string, OtherResult>()
  let sample: OtherResult['sample'] = 'blood'

  const isScaleStep = (index: number) =>
    continuesScale(lines[index]) && !readOther(lines, index, sample, fromPhoto)
  function addOther(index: number): boolean {
    const other = readOther(lines, index, sample, fromPhoto)
    if (!other) return false
    if ([index - 1, index + 1].some(isScaleStep)) other.printedRange = undefined
    // A report may repeat a result on its next page.
    others.set([other.sample, other.name, other.value, other.unit].join('|'), other)
    return true
  }

  lines.forEach((line, index) => {
    if (!line.hasNumber) {
      if (URINE_SECTION.test(line.text)) sample = 'urine'
      else if (STOOL_SECTION.test(line.text)) sample = 'stool'
      else if (BLOOD_SECTION.test(line.text)) sample = 'blood'
      return
    }
    const id = sample === 'blood' ? findTest(fullLabel(lines, index)) : null
    if (!id) {
      addOther(index)
      return
    }
    // Behind the row without a clear value stand comments with limits, not another result.
    if (fromPhoto && unread.has(id)) return
    const test = labTest(id)
    const entry = readResult(test, line.text, fromPhoto)
    const first = entries.get(id)
    if (first) {
      // The same test again, for example after a load of sugar or in another unit.
      if (entry?.value !== first.value) addOther(index)
      return
    }
    if (entry && [index - 1, index + 1].some(isScaleStep)) {
      entry.printedRange = undefined
    }
    if (entry) entries.set(id, entry)
    else if (!hasOtherUnit(test, line.text) || !addOther(index)) unread.add(id)
  })

  return {
    entries: LAB_TESTS.flatMap(({ id }) => entries.get(id) ?? []),
    others: [...others.values()],
    unread: LAB_TESTS.map(({ id }) => id).filter((id) => unread.has(id) && !entries.has(id)),
    sex: findSex(lines),
    takenOn: findTakenOn(rawLines),
  }
}
