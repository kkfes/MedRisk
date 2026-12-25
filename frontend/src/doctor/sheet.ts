import type { AssessmentResult, AssessmentSummary, LabConditions, LabReport } from '../api/types'
import { formatNumber, formatYears, t, type TranslationKey } from '../i18n'
import { unitText } from '../i18n/serverText'
import { buildSeries, compareLast, type LabChange, type LabPoint, type LabSeries } from '../labs/history'
import { interpret, otherUrgentId } from '../labs/interpret'
import { UNKNOWN_PERSON, type Person } from '../labs/person'
import { trimesterOf } from '../labs/pregnancy'
import { findSigns, type LabSign } from '../labs/signs'
import { formatDay, rangeText, seriesName } from '../labs/text'
import type { LabTestId } from '../labs/tests'
import { variationOf } from '../labs/variation'
import { RISK_CATEGORY_LABELS, RISK_TARGETS, formatProbability, withoutWithheld } from '../risk/format'
import { MEASURES, formatDate, measurePoints, type MeasureId } from '../risk/trend'
import { buildQuestions, type DoctorQuestion } from './questions'

/**
 * What stands on the sheet for the doctor (FR-25). The page shows it and `pdf.ts` prints it,
 * so both always say the same. Everything comes from the saved records of the person.
 */
export interface DoctorSheet {
  /** Sex, age, height and weight; empty without an assessment. */
  person: string
  /** The day of the assessment behind `person`, `factors`, `answers` and `estimates`. */
  assessedOn: string | null
  /** The results outside their range and those that came back, the urgent ones first. */
  labs: LabRow[]
  /** Results outside their range that have no place in the table. */
  moreOutside: string
  /** The names of the tests within their range. */
  normal: string
  /** The names of the tests that cannot be judged. */
  unjudged: string
  /** Changes over several reports that can be a sign of a chronic disease (FR-20), with their values. */
  signs: string[]
  hasLabs: boolean
  /** The risk factors that the answers name. */
  factors: string[]
  /** The other answers, because their absence tells a doctor something too. */
  answers: string[]
  estimates: string[]
  questions: DoctorQuestion[]
  /** Names of results that should not wait for an appointment. */
  urgent: string[]
}

export interface LabCell {
  text: string
  date: string
}

export interface LabRow {
  key: string
  name: string
  before: LabCell | null
  last: LabCell
  range: string
  change: LabChange
  /** The change in words, for example "Above the range. Further from it than last time". */
  comment: string
  /** Whether the last change is larger than normal fluctuation (FR-22), `null` without data. */
  variation: 'real' | 'drift' | 'chance' | null
  outside: boolean
  urgent: boolean
  diabetesRange: boolean
}

/** The table shares one page with the rest. */
const MAX_ROWS = 8
const MAX_NAMES = 12
const MAX_NAME_LENGTH = 48

function short(text: string): string {
  return text.length > MAX_NAME_LENGTH ? `${text.slice(0, MAX_NAME_LENGTH - 1).trimEnd()}…` : text
}

function listOf(items: string[]): string {
  const rest = items.length - MAX_NAMES
  const shown = items.slice(0, MAX_NAMES).join(', ')
  return rest > 0 ? `${shown} ${t('doctor.more', { count: rest })}` : shown
}

/** The value in the unit of the newest report; a result such as "<0.25" stays as printed. */
function cell(point: LabPoint, unit: string): LabCell {
  const converted = point.value !== null && point.printed.unit !== unit
  const text = converted
    ? `${formatNumber(point.value as number)} ${unitText(unit)}`
    : `${formatNumber(point.printed.value)} ${unitText(point.printed.unit)}`
  return { text: text.trim(), date: formatDay(point.takenOn) }
}

/** `conditions` of the newest report: a meal and a pregnancy change the limits. */
function labRow(series: LabSeries, conditions: LabConditions | null): LabRow {
  const [last, before] = [...series.points].reverse()
  const exact = (point: LabPoint | undefined): point is LabPoint & { value: number } =>
    point !== undefined && point.value !== null
  const change = exact(before) && exact(last) ? compareLast([before, last]) : 'unknown'
  const outside = last.status === 'low' || last.status === 'high'
  const { urgent, diabetesRange } = series.testId
    ? interpret({ testId: series.testId, ...last.printed }, '', null, conditions?.fasting, conditions?.pregnancy)
    : {
        urgent: otherUrgentId({ ...last.printed, name: series.name, sample: series.sample, printedRange: last.range ?? undefined }) !== null,
        diabetesRange: false,
      }
  const variation = variationKind(series)
  return {
    key: series.key,
    name: short(seriesName(series)),
    before: before ? cell(before, series.unit) : null,
    last: cell(last, series.unit),
    range: last.range ? rangeText(last.range) : '',
    change,
    comment: [
      outside ? t(`labs.status_${last.status as 'low' | 'high'}`) : '',
      // "Above the range" beside the value before already says that it left the range.
      change === 'unknown' || change === 'left' ? '' : t(`labs.change_${change}`),
      variation ? t(`doctor.variation_${variation}`) : '',
    ]
      .filter(Boolean)
      .join('. '),
    variation,
    outside,
    urgent,
    diabetesRange,
  }
}

function variationKind(series: LabSeries): LabRow['variation'] {
  // The row shows the last two results; the verdict has to be about the same two.
  if (series.points.slice(-2).some(({ value }) => value === null)) return null
  const variation = variationOf(series)
  if (!variation) return null
  if (variation.drift) return 'drift'
  return variation.real ? 'real' : variation.percent === 0 ? null : 'chance'
}

/** A sign with its first and last value of every test: from when and to where it goes. */
function signText({ id, values }: LabSign): string {
  const nameOf = ({ test, calculated }: LabSign['values'][number]) =>
    test !== 'egfr'
      ? t(`labs.${test}`)
      : calculated
        ? `${t('signs.egfr')}, ${t('signs.calculated')}`
        : t('signs.egfr')
  const tests = [...new Set(values.map(nameOf))].map((name) => {
    const own = values.filter((value) => nameOf(value) === name)
    const shown = own.length > 2 ? [own[0], own[own.length - 1]] : own
    return `${name} ${shown
      .map(
        ({ value, unit, bound, takenOn }) =>
          `${bound ?? ''}${formatNumber(value)} ${unitText(unit)} (${formatDay(takenOn)})`,
      )
      .join(' – ')}`
  })
  return `${t(`signs.${id}.title`)}: ${tests.join('; ')}`
}

const ORDER: LabChange[] = ['left', 'further', 'outside', 'unknown', 'closer', 'returned']

const rank = ({ urgent, outside, change }: LabRow) =>
  (urgent ? 0 : outside ? 10 : 20) + ORDER.indexOf(change)

function labParts(reports: LabReport[], person: Person) {
  const series = buildSeries(reports, person)
  const conditions = new Map(reports.map((report) => [report.id, report.conditions ?? null]))
  const all = series.map((item) => ({
    item,
    row: labRow(item, conditions.get(item.points[item.points.length - 1].reportId) ?? null),
  }))
  const important = all
    .map(({ row }) => row)
    .filter((row) => row.outside || row.urgent || row.change === 'returned')
    .sort((a, b) => rank(a) - rank(b))
  const quiet = all.filter(({ row }) => !important.includes(row))
  const judged = (item: LabSeries) => item.points[item.points.length - 1].status !== null
  return {
    important,
    labs: important.slice(0, MAX_ROWS),
    moreOutside: listOf(
      important
        .slice(MAX_ROWS)
        .filter((row) => row.outside)
        .map(({ name, last }) => `${name} ${last.text}`),
    ),
    normal: listOf([
      ...quiet.filter(({ item }) => judged(item)).map(({ row }) => row.name),
      ...important.slice(MAX_ROWS).filter((row) => !row.outside).map(({ name }) => name),
    ]),
    unjudged: listOf(quiet.filter(({ item }) => !judged(item)).map(({ row }) => row.name)),
    known: new Set<LabTestId>(series.flatMap(({ testId }) => testId ?? [])),
  }
}

/** The laboratory test that makes the value from the questionnaire unnecessary. */
const LAB_OF: Partial<Record<MeasureId, LabTestId>> = {
  total_cholesterol: 'total_cholesterol',
  hdl_cholesterol: 'hdl',
  fasting_glucose: 'glucose',
  alt: 'alt',
  triglycerides: 'triglycerides',
}

const MEASURE_UNITS: Record<MeasureId, TranslationKey> = {
  weight: 'unit.kg',
  bmi: 'unit.bmi',
  systolic_bp: 'unit.mmhg',
  pulse: 'unit.bpm',
  total_cholesterol: 'unit.mmol',
  hdl_cholesterol: 'unit.mmol',
  fasting_glucose: 'unit.mmol',
  alt: 'unit.per_litre',
  ggt: 'unit.per_litre',
  triglycerides: 'unit.mmol',
}

const measureName = (id: MeasureId) =>
  id === 'weight' || id === 'bmi' ? t('measure.bmi') : t(`question.${id}.label`)

type Told =
  | 'active'
  | 'hypertension'
  | 'diabetes'
  | 'gestational'
  | 'family_diabetes'
  | 'family_heart'
  | 'family'

function answerParts(result: AssessmentResult, history: AssessmentSummary[], known: Set<LabTestId>) {
  const { input } = result
  const factors: string[] = []
  const answers: string[] = []

  if (input.smoking_status === 'yes') factors.push(t('doctor.smokes'))
  if (input.smoking_status === 'former') factors.push(t('doctor.smoked'))
  if (input.smoking_status === 'no') answers.push(t('doctor.smokes_not'))
  const told: Array<[Told, string | undefined, string]> = [
    ['hypertension', input.diagnosed_hypertension, 'yes'],
    ['diabetes', input.diagnosed_diabetes, 'yes'],
    ['gestational', input.gestational_diabetes, 'yes'],
    ['family_diabetes', input.family_diabetes, 'yes'],
    ['family_heart', input.family_heart, 'yes'],
    ['family', input.family_history, 'yes'],
    ['active', input.physical_activity_150min, 'no'],
  ]
  for (const [name, answer, risk] of told) {
    if (answer === undefined) continue
    if (answer === risk) factors.push(t(`doctor.${name}`))
    else answers.push(t(`doctor.${name}_not`))
  }

  const earlier = history.filter(({ created_at }) => created_at < result.created_at)
  for (const measure of MEASURES) {
    const value = measure.value(input)
    const test = LAB_OF[measure.id]
    // The index already contains the weight, and a laboratory result is better than an answer.
    if (measure.id === 'weight' || (test && known.has(test))) continue
    if (value === undefined) {
      if (measure.id === 'systolic_bp') answers.push(t('doctor.pressure_unknown'))
      continue
    }
    const range = measure.range(input)
    const high =
      range?.high != null && (measure.id === 'systolic_bp' ? value >= range.high : value > range.high)
    const low = range?.low != null && value < range.low
    const previous = measurePoints(earlier, measure).pop()
    const text = `${measureName(measure.id)} ${formatNumber(value)} ${t(MEASURE_UNITS[measure.id])}`
    const line =
      previous && previous.value !== value
        ? `${text} (${formatDate(previous.at)}: ${formatNumber(previous.value)})`
        : text
    ;(high || low ? factors : answers).push(line)
  }
  return { factors, answers }
}

export function buildSheet(
  record: AssessmentResult | null,
  history: AssessmentSummary[],
  reports: LabReport[],
  owner: Person = UNKNOWN_PERSON,
): DoctorSheet {
  const result = record && withoutWithheld(record)
  const { important, known, ...labs } = labParts(reports, owner)
  const { signs } = findSigns(reports, owner.birthDate)
  const input = result?.input
  const newest = [...reports].sort((a, b) => a.taken_on.localeCompare(b.taken_on)).pop()
  const trimester = trimesterOf(newest?.conditions?.pregnancy)
  const { factors, answers } = result
    ? answerParts(result, history, known)
    : { factors: [], answers: [] }
  const today = (result?.recommendations ?? []).filter(({ group }) => group === 'today')
  return {
    ...labs,
    signs: signs.map(signText),
    hasLabs: reports.length > 0,
    person: input
      ? [
          t(input.sex === 'female' ? 'option.sex.female' : 'option.sex.male'),
          formatYears(input.age),
          `${t('question.height.label').toLowerCase()} ${formatNumber(input.height_cm)} ${t('unit.cm')}`,
          `${t('question.weight.label').toLowerCase()} ${formatNumber(input.weight_kg)} ${t('unit.kg')}`,
        ].join(', ')
      : '',
    assessedOn: result ? formatDate(result.created_at) : null,
    factors:
      newest && trimester
        ? [
            t('pregnancy.sheet', {
              trimester: t(`pregnancy.${trimester}`),
              date: formatDay(newest.taken_on),
            }),
            ...factors,
          ]
        : factors,
    answers,
    estimates: RISK_TARGETS.flatMap((target) => {
      const risk = result?.risks.find((entry) => entry.target === target)
      return risk
        ? `${t(`risk_short.${target}`)}: ${formatProbability(risk.probability)}, ` +
            t(RISK_CATEGORY_LABELS[risk.category]).toLowerCase()
        : []
    }),
    questions: buildQuestions(result, important, known, signs),
    urgent: [
      ...important.filter((row) => row.urgent).map(({ name, last }) => `${name} ${last.text} (${last.date})`),
      ...today.map(({ id }) => t(`advice.${id}.title`)),
    ],
  }
}
