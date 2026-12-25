import type { AssessmentInput, AssessmentSummary, RiskTarget } from '../api/types'
import type { QuestionId } from '../questionnaire/questions'
import { getLocale } from '../i18n'
import { REFERENCE_TESTS, type ReferenceTest } from '../labs/reference'
import { labTest, type Range } from '../labs/tests'

/**
 * The data of the charts on the account page (FR-07).
 *
 * The functions here are pure: they prepare the points and the scale from the
 * list of the assessments and can therefore be tested without a browser.
 */

/** One value at one moment. */
export interface ChartPoint {
  id: string
  /** ISO 8601 timestamp. */
  at: string
  value: number
  /** The normal range at this moment, for a value whose range can change over time. */
  range?: Range | null
  /** Whether the value lies outside its range; missing without a range. */
  outside?: boolean
  /** Words that stand next to the value while the point is shown. */
  note?: string
}

const pad = (value: number) => String(value).padStart(2, '0')

/**
 * The date in the time zone of the person: `YYYY-MM-DD` in English, which is
 * unambiguous, and `DD.MM.YYYY` in Russian and Kazakh.
 */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate)
  const parts = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())]
  return getLocale() === 'en' ? parts.join('-') : parts.reverse().join('.')
}

/** The time as `HH:MM`, in the time zone of the person. */
export function formatTime(isoDate: string): string {
  const date = new Date(isoDate)
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** The date with the time: several assessments can be made on one day. */
export function formatDateTime(isoDate: string): string {
  return `${formatDate(isoDate)}, ${formatTime(isoDate)}`
}

/** The assessments from the oldest to the newest; the API returns the newest first (FR-06). */
export function oldestFirst(assessments: AssessmentSummary[]): AssessmentSummary[] {
  return [...assessments].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

/** The estimates of one disease in percent. An older record can lack a later disease. */
export function riskPoints(assessments: AssessmentSummary[], target: RiskTarget): ChartPoint[] {
  return oldestFirst(assessments).flatMap(({ id, created_at, risks }) => {
    const risk = risks.find((entry) => entry.target === target)
    return risk ? [{ id, at: created_at, value: roundTo(risk.probability * 100, 1) }] : []
  })
}

/** Where the model version differs from the one before, as the time of the newer record. */
export function modelChanges(assessments: AssessmentSummary[]): string[] {
  return oldestFirst(assessments)
    .filter((entry, index, all) => index > 0 && entry.model_version !== all[index - 1].model_version)
    .map((entry) => entry.created_at)
}

export type MeasureId =
  | 'weight'
  | 'bmi'
  | 'systolic_bp'
  | 'pulse'
  | 'total_cholesterol'
  | 'hdl_cholesterol'
  | 'fasting_glucose'
  | 'alt'
  | 'ggt'
  | 'triglycerides'

export interface Measure {
  id: MeasureId
  question: QuestionId
  value: (input: AssessmentInput) => number | undefined
  /** The usual limits of an adult, or `null` when there is no common one. */
  range: (input: AssessmentInput) => Range | null
}

const GGT = REFERENCE_TESTS.find(({ id }) => id === 'ggt') as ReferenceTest

type AskedTest = 'total_cholesterol' | 'hdl' | 'glucose' | 'alt' | 'triglycerides' | 'ggt'

function labRange(id: AskedTest, { sex }: AssessmentInput): Range {
  const { range } = id === 'ggt' ? GGT : labTest(id)
  return 'low' in range ? range : range[sex]
}

/** The body mass index, as the service computes it. */
export function bodyMassIndex({ weight_kg, height_cm }: AssessmentInput): number {
  return roundTo(weight_kg / (height_cm / 100) ** 2, 1)
}

/** The answers that are numbers and can change from one assessment to the next. */
export const MEASURES: Measure[] = [
  { id: 'weight', question: 'weight', value: (input) => input.weight_kg, range: () => null },
  {
    id: 'bmi',
    question: 'weight',
    value: bodyMassIndex,
    // WHO: normal weight of an adult.
    range: () => ({ low: 18.5, high: 24.9 }),
  },
  {
    id: 'systolic_bp',
    question: 'systolic_bp',
    value: (input) => input.systolic_bp,
    // WHO: hypertension starts at 140 mmHg. Its text says so, see `measure.limit.systolic_bp`.
    range: () => ({ low: null, high: 140 }),
  },
  {
    id: 'pulse',
    question: 'pulse',
    value: (input) => input.pulse,
    // Healthdirect; the lower limit is the one of the advice `pulse_outside`.
    range: () => ({ low: 50, high: 100 }),
  },
  {
    id: 'total_cholesterol',
    question: 'total_cholesterol',
    value: (input) => input.total_cholesterol,
    range: (input) => labRange('total_cholesterol', input),
  },
  {
    id: 'hdl_cholesterol',
    question: 'hdl_cholesterol',
    value: (input) => input.hdl_cholesterol,
    range: (input) => labRange('hdl', input),
  },
  {
    id: 'fasting_glucose',
    question: 'fasting_glucose',
    value: (input) => input.fasting_glucose,
    range: (input) => labRange('glucose', input),
  },
  {
    id: 'alt',
    question: 'alt',
    value: (input) => input.alt,
    range: (input) => labRange('alt', input),
  },
  {
    id: 'ggt',
    question: 'ggt',
    value: (input) => input.ggt,
    range: (input) => labRange('ggt', input),
  },
  {
    id: 'triglycerides',
    question: 'triglycerides',
    value: (input) => input.triglycerides,
    range: (input) => labRange('triglycerides', input),
  },
]

/** The given values of one measurement; a skipped answer leaves no point. */
export function measurePoints(assessments: AssessmentSummary[], measure: Measure): ChartPoint[] {
  return oldestFirst(assessments).flatMap(({ id, created_at, input }) => {
    const value = measure.value(input)
    return value === undefined ? [] : [{ id, at: created_at, value }]
  })
}

/** Rounds without the tail of the binary fractions (0.1 + 0.2). */
export function roundTo(value: number, digits: number): number {
  return Number(value.toFixed(digits))
}

/** The change between two displayed values, so that the numbers on the page add up. */
export function change(from: number, to: number): number {
  return roundTo(to - from, 1)
}

/** The grid lines around the values, at round numbers, from the bottom to the top. */
export function chartTicks(values: number[], fromZero = false): number[] {
  const low = fromZero ? 0 : Math.min(...values)
  const high = Math.max(...values)
  const span = high - low || Math.abs(high) * 0.1 || 1
  const magnitude = 10 ** Math.floor(Math.log10(span / 2))
  const step = [1, 2, 5, 10].map((factor) => factor * magnitude).find((size) => span / size <= 3)
    ?? 10 * magnitude
  let first = Math.floor(low / step)
  let last = Math.ceil(high / step)
  // Equal values get room on both sides instead of a line on the frame.
  if (first === last) {
    first -= fromZero ? 0 : 1
    last += 1
  }
  return Array.from({ length: last - first + 1 }, (_, index) => roundTo((first + index) * step, 6))
}
