import { exactPoints, type LabPoint, type LabSeries } from './history'
import type { LabTestId } from './tests'

/**
 * Is a difference between two results larger than normal fluctuation (FR-22)?
 *
 * The within-subject biological variation of each test in per cent: how much the results
 * of one healthy person vary around their own mean. The values are the meta-analyses of the
 * EFLM Biological Variation Database as Bio-Rad reprints them (Q-1680, state of the
 * database on 9 December 2026). HbA1c is the value for the unit "%" (NGSP), RDW the one for
 * "%" (RDW-CV). The erythrocyte sedimentation rate is missing: no estimate was found.
 */
export const WITHIN_SUBJECT_CV: Partial<Record<LabTestId, number>> = {
  glucose: 4.9,
  hba1c: 1.2,
  total_cholesterol: 5.4,
  ldl: 7.6,
  hdl: 5.7,
  triglycerides: 19.8,
  hemoglobin: 2.7,
  hematocrit: 2.8,
  erythrocytes: 2.8,
  mcv: 0.8,
  mch: 0.7,
  mchc: 1,
  rdw: 3.5,
  leukocytes: 11.1,
  platelets: 7.2,
  crp: 34.7,
  alt: 12.4,
  ast: 8.4,
  bilirubin: 20.2,
  total_protein: 2.6,
  creatinine: 4.4,
  urea: 12.9,
  uric_acid: 8.1,
  potassium: 4,
  iron: 27.6,
  ferritin: 12.9,
  vitamin_d: 6.8,
  tsh: 17.9,
}

/** 95 % in both directions, because nobody knows beforehand where a value will move. */
const Z = 1.96

/**
 * The error of the measurement in per cent. A report does not name it, so it is taken as the
 * largest one that suits monitoring, half of the biological variation (Ricós 2015). For the
 * steadiest tests that would be better than most devices, so 2 % is our own lower limit.
 */
function analyticalCv(withinSubject: number): number {
  return Math.max(withinSubject / 2, 2)
}

/** The largest rise and fall in per cent that normal fluctuation explains. */
export interface ChangeLimits {
  up: number
  down: number
}

/**
 * The reference change value with the log-normal formula (Fokkema 2006). A rise can be larger
 * than a fall: after +25 % and -20 % a value is where it was.
 */
export function changeLimits(withinSubject: number, analytical: number, z = Z): ChangeLimits {
  const sigma = Math.sqrt(Math.log(1 + (withinSubject / 100) ** 2 + (analytical / 100) ** 2))
  const ratio = Math.exp(z * Math.SQRT2 * sigma)
  return { up: (ratio - 1) * 100, down: (1 - 1 / ratio) * 100 }
}

export function limitsOf(testId: LabTestId | undefined): ChangeLimits | null {
  const withinSubject = testId && WITHIN_SUBJECT_CV[testId]
  return withinSubject ? changeLimits(withinSubject, analyticalCv(withinSubject)) : null
}

const percentChange = (from: number, to: number) => (to / from - 1) * 100

function exceeds(percent: number, { up, down }: ChangeLimits): boolean {
  return percent > up || percent < -down
}

export interface Variation {
  limits: ChangeLimits
  /** The change between the last two results in per cent, negative for a fall. */
  percent: number
  /** Larger than normal fluctuation explains. */
  real: boolean
  /**
   * The oldest result, when the last step is small but the whole way from there is not:
   * a slow change must not hide behind small steps.
   */
  drift: { since: LabPoint; percent: number } | null
}

/** One of the two compared results was taken during a pregnancy. */
export function lastInPregnancy(series: LabSeries): boolean {
  return exactPoints(series).slice(-2).some(({ pregnant }) => pregnant)
}

/** `null` without published data for the test or without two values above zero. */
export function variationOf(series: LabSeries): Variation | null {
  const limits = limitsOf(series.testId)
  // A pregnancy moves many values more than chance does (FR-29).
  if (lastInPregnancy(series)) return null
  const points = exactPoints(series).filter(({ pregnant }) => !pregnant)
  const [before, last] = points.slice(-2)
  if (!limits || !last || before.value <= 0 || last.value <= 0) return null

  const percent = percentChange(before.value, last.value)
  const real = exceeds(percent, limits)
  const [since] = points
  const whole = since.value > 0 ? percentChange(since.value, last.value) : 0
  return {
    limits,
    percent,
    real,
    drift: !real && exceeds(whole, limits) ? { since, percent: whole } : null,
  }
}
