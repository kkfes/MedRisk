import type { LabConditions, Sex } from '../api/types'
import type { QuestionId, QuestionnaireValues } from '../questionnaire/questions'
import { QUESTIONS } from '../questionnaire/questions'
import { pregnancyRange, trimesterOf, UNCHANGED_REFERENCES } from './pregnancy'
import { findReference } from './reference'
import { labTest, type LabTestId, type Range, type UrgentId } from './tests'

/** One result, from a PDF or typed in. */
export interface LabEntry {
  testId: LabTestId
  /** As typed: the field can be empty or hold half a number. */
  value: string
  unit: string
  /** The range printed in the report, in the unit of the value. */
  printedRange?: Range
}

/** A result of a test that MedRisk does not explain, as the report prints it. */
export interface OtherResult {
  name: string
  /** May begin with "<" or ">". Empty when the report has more than one number in the place of the value. */
  value: string
  unit: string
  printedRange?: Range
  sample: 'blood' | 'urine' | 'stool'
}

export type LabStatus = 'low' | 'normal' | 'high'

export interface Interpretation {
  /** `null` when the value is no number or the range depends on an unknown sex. */
  status: LabStatus | null
  range: Range | null
  urgent: boolean
  /** Glucose or HbA1c in the range that doctors use to diagnose diabetes. */
  diabetesRange: boolean
  /**
   * In a pregnancy: `own` limits, the `usual` ones, or `none` that are reliable. Without
   * reliable limits only an urgent value and one in the diabetes range have a status.
   */
  pregnancy: 'own' | 'usual' | 'none' | null
}

export function parseValue(text: string): number | null {
  const value = text.trim().replace(',', '.')
  return /^\d+(\.\d+)?$/.test(value) ? Number(value) : null
}

/** Multiplied by this, the value is in the first unit of its test. */
export function factorOf(entry: LabEntry): number {
  return labTest(entry.testId).units.find((unit) => unit.label === entry.unit)?.factor ?? 1
}

/** Three significant digits hide the noise of a converted limit, 5.5 / 0.0555 = 99.099… */
export function convertLimit(limit: number | null, factor: number): number | null {
  return limit === null ? null : factor === 1 ? limit : Number((limit / factor).toPrecision(3))
}

/** The limits for a person in the unit of the value, `null` while a needed sex is unknown. */
function generalRange(range: Range | Record<Sex, Range>, sex: Sex | '', factor: number): Range | null {
  const general = 'low' in range ? range : sex ? range[sex] : null
  return (
    general && { low: convertLimit(general.low, factor), high: convertLimit(general.high, factor) }
  )
}

function rangeFor(entry: LabEntry, sex: Sex | '', age: number | null): Range | null {
  if (entry.printedRange) {
    return entry.printedRange
  }
  const { range, rangeFrom50 } = labTest(entry.testId)
  return generalRange((age !== null && age >= 50 && rangeFrom50) || range, sex, factorOf(entry))
}

/** The printed range, or the general one of a test that `reference.ts` recognises. */
export function otherRange(
  result: OtherResult,
  sex: Sex | '',
  pregnancy: LabConditions['pregnancy'] = null,
): Range | null {
  const known = findReference(result)
  if (trimesterOf(pregnancy) && !(known && UNCHANGED_REFERENCES.includes(known.test.id))) return null
  if (result.printedRange) return result.printedRange
  return known && generalRange(known.test.range, sex, known.unit.factor)
}

/** `null` when the value is no number or there is no range. */
export function statusOf(text: string, range: Range | null | undefined): LabStatus | null {
  const value = parseValue(text)
  if (value === null || !range) return null
  if (range.low !== null && value < range.low) return 'low'
  return range.high !== null && value > range.high ? 'high' : 'normal'
}

export function otherStatus(
  result: OtherResult,
  sex: Sex | '' = '',
  pregnancy: LabConditions['pregnancy'] = null,
): LabStatus | null {
  const range = otherRange(result, sex, pregnancy)
  const { value } = result
  const [, sign, number] = value.trim().match(/^([<>≤≥]?)=?(.*)$/) as RegExpMatchArray
  const status = statusOf(number, range)
  if (!sign || !range || !status) return status
  // "< 4" can be any smaller number: it says something only about an upper limit.
  if (/[<≤]/.test(sign)) return range.low === null && status === 'normal' ? 'normal' : null
  return range.high === null ? (status === 'normal' ? 'normal' : null) : status === 'high' ? 'high' : null
}

/** The urgent limit that a value has reached, whatever the printed range says. */
export function urgentId(entry: LabEntry): UrgentId | null {
  const { urgent } = labTest(entry.testId)
  const value = parseValue(entry.value)
  if (!urgent || value === null) return null
  const standard = value * factorOf(entry)
  // A test in `sources.test.tsx` compares the type with the limits.
  if (urgent.low !== null && standard <= urgent.low) return `${entry.testId}.low` as UrgentId
  if (urgent.high !== null && standard >= urgent.high) return `${entry.testId}.high` as UrgentId
  return null
}

/**
 * The same for a test of `reference.ts`. It is known only by its printed name, so a printed range
 * that reaches beyond the urgent limit means another test, for example ionised calcium.
 */
export function otherUrgentId(result: OtherResult): UrgentId | null {
  const known = findReference(result)
  if (!known?.test.urgent) return null
  const { id, urgent } = known.test
  const [, sign, number] = result.value.trim().match(/^([<>≤≥]?)=?(.*)$/) as RegExpMatchArray
  const value = parseValue(number)
  if (value === null) return null
  const { factor } = known.unit
  const { low = null, high = null } = result.printedRange ?? {}
  const isBelow = (limit: number) => value * factor <= limit && !/[>≥]/.test(sign)
  const isAbove = (limit: number) => value * factor >= limit && !/[<≤]/.test(sign)
  if (urgent.low !== null && isBelow(urgent.low) && (low === null || low * factor > urgent.low)) {
    return `${id}.low` as UrgentId
  }
  if (urgent.high !== null && isAbove(urgent.high) && (high === null || high * factor < urgent.high)) {
    return `${id}.high` as UrgentId
  }
  return null
}

export const sideOf = (id: UrgentId) => (id.endsWith('.low') ? 'low' : 'high')

const DIABETES_LIMITS: Partial<Record<LabTestId, number>> = { glucose: 7, hba1c: 6.5 }
/** After a meal the limit of the ADA for glucose is higher. */
export const GLUCOSE_AFTER_FOOD = 11.1

/** Above it the Simon Broome criteria make doctors think of an inherited cause, in mmol/L. */
const INHERITED_LDL = 4.9

export function isInheritedLdlPossible(entry: LabEntry): boolean {
  const value = parseValue(entry.value)
  return entry.testId === 'ldl' && value !== null && value * factorOf(entry) > INHERITED_LDL
}

/** `age` in full years on the day of the sample, `null` when it is not known. */
export function interpret(
  entry: LabEntry,
  sex: Sex | '',
  age: number | null = null,
  fasting: LabConditions['fasting'] = null,
  pregnancy: LabConditions['pregnancy'] = null,
): Interpretation {
  const factor = factorOf(entry)
  const usualRange = rangeFor(entry, sex, age)
  const trimester = trimesterOf(pregnancy)
  const special = trimester && pregnancyRange(entry.testId, trimester, fasting)
  const kind = !trimester ? null : special === null ? 'none' : special === 'usual' ? 'usual' : 'own'
  const range =
    kind === 'none' ? null : special && special !== 'usual' ? generalRange(special, sex, factor) : usualRange
  const value = parseValue(entry.value)
  if (value === null) {
    return { status: null, range, urgent: false, diabetesRange: false, pregnancy: kind }
  }

  const standard = value * factor
  const urgent = urgentId(entry) !== null
  const diabetesLimit =
    entry.testId === 'glucose' && fasting === 'no'
      ? GLUCOSE_AFTER_FOOD
      : (DIABETES_LIMITS[entry.testId] ?? Infinity)
  const diabetesRange = standard >= diabetesLimit
  // No missing range may hide a value that should not wait.
  const judgedBy = kind === 'none' && (urgent || diabetesRange) ? usualRange : range
  return {
    status: statusOf(entry.value, judgedBy),
    range: judgedBy,
    urgent,
    diabetesRange,
    pregnancy: kind,
  }
}

/** The questions of the risk questionnaire that a blood test answers. */
const QUESTION_OF: Partial<Record<LabTestId, QuestionId>> = {
  total_cholesterol: 'total_cholesterol',
  hdl: 'hdl_cholesterol',
  glucose: 'fasting_glucose',
  alt: 'alt',
  triglycerides: 'triglycerides',
}

/**
 * The results in the form of questionnaire answers; what the form would reject is left out,
 * and so is glucose after a meal, because the form asks for it on an empty stomach.
 */
export function questionnaireAnswers(
  entries: LabEntry[],
  fasting: LabConditions['fasting'] = null,
  others: OtherResult[] = [],
): Partial<QuestionnaireValues> {
  const answers: Partial<QuestionnaireValues> = {}
  const add = (id: QuestionId | undefined, value: number | null) => {
    const question = QUESTIONS.find((entry) => entry.id === id)
    if (question?.kind !== 'number' || value === null) return
    const rounded = Math.round(value * 100) / 100
    if (rounded >= question.min && rounded <= question.max) answers[question.id] = String(rounded)
  }
  for (const entry of entries) {
    if (entry.testId === 'glucose' && fasting === 'no') continue
    const value = parseValue(entry.value)
    add(QUESTION_OF[entry.testId], value && value * factorOf(entry))
  }
  // GGT has no explanation of its own, so it stands among the other results.
  for (const result of others) {
    const known = findReference(result)
    if (known?.test.id !== 'ggt') continue
    const value = parseValue(result.value)
    add('ggt', value && value * known.unit.factor)
  }
  return answers
}
