import type { LabConditions, Sex } from '../api/types'
import type { QuestionId, QuestionnaireValues } from '../questionnaire/questions'
import { QUESTIONS } from '../questionnaire/questions'
import { labTest, type LabTestId, type Range } from './tests'

/** One result, from a PDF or typed in. */
export interface LabEntry {
  testId: LabTestId
  /** As typed: the field can be empty or hold half a number. */
  value: string
  unit: string
  /** The range printed in the report, in the unit of the value. */
  printedRange?: Range
}

/** A result of a test that MedRisk does not know, as the report prints it. */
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

function rangeFor(entry: LabEntry, sex: Sex | ''): Range | null {
  if (entry.printedRange) {
    return entry.printedRange
  }
  const { range } = labTest(entry.testId)
  const general = 'low' in range ? range : sex ? range[sex] : null
  const factor = factorOf(entry)
  return (
    general && { low: convertLimit(general.low, factor), high: convertLimit(general.high, factor) }
  )
}

/** `null` when the value is no number or there is no range. */
export function statusOf(text: string, range: Range | null | undefined): LabStatus | null {
  const value = parseValue(text)
  if (value === null || !range) return null
  if (range.low !== null && value < range.low) return 'low'
  return range.high !== null && value > range.high ? 'high' : 'normal'
}

export function otherStatus({ value, printedRange: range }: OtherResult): LabStatus | null {
  const [, sign, number] = value.match(/^([<>≤≥]?)=?(.*)$/) as RegExpMatchArray
  const status = statusOf(number, range)
  if (!sign || !range || !status) return status
  // "< 4" can be any smaller number: it says something only about an upper limit.
  if (/[<≤]/.test(sign)) return range.low === null && status === 'normal' ? 'normal' : null
  return range.high === null ? (status === 'normal' ? 'normal' : null) : status === 'high' ? 'high' : null
}

const DIABETES_LIMITS: Partial<Record<LabTestId, number>> = { glucose: 7, hba1c: 6.5 }
/** After a meal the limit of the ADA for glucose is higher. */
const GLUCOSE_AFTER_FOOD = 11.1

export function interpret(
  entry: LabEntry,
  sex: Sex | '',
  fasting: LabConditions['fasting'] = null,
): Interpretation {
  const test = labTest(entry.testId)
  const range = rangeFor(entry, sex)
  const value = parseValue(entry.value)
  if (value === null) {
    return { status: null, range, urgent: false, diabetesRange: false }
  }

  const standard = value * factorOf(entry)
  const urgent =
    test.urgent !== undefined &&
    ((test.urgent.low !== null && standard <= test.urgent.low) ||
      (test.urgent.high !== null && standard >= test.urgent.high))
  const diabetesLimit =
    entry.testId === 'glucose' && fasting === 'no'
      ? GLUCOSE_AFTER_FOOD
      : (DIABETES_LIMITS[entry.testId] ?? Infinity)
  const diabetesRange = standard >= diabetesLimit
  return { status: statusOf(entry.value, range), range, urgent, diabetesRange }
}

/** The questions of the risk questionnaire that a blood test answers. */
const QUESTION_OF: Partial<Record<LabTestId, QuestionId>> = {
  total_cholesterol: 'total_cholesterol',
  hdl: 'hdl_cholesterol',
  glucose: 'fasting_glucose',
}

/**
 * The results in the form of questionnaire answers; what the form would reject is left out,
 * and so is glucose after a meal, because the form asks for it on an empty stomach.
 */
export function questionnaireAnswers(
  entries: LabEntry[],
  fasting: LabConditions['fasting'] = null,
): Partial<QuestionnaireValues> {
  const answers: Partial<QuestionnaireValues> = {}
  for (const entry of entries) {
    const question = QUESTIONS.find(({ id }) => id === QUESTION_OF[entry.testId])
    const value = parseValue(entry.value)
    if (entry.testId === 'glucose' && fasting === 'no') continue
    if (question?.kind !== 'number' || value === null) continue
    const rounded = Math.round(value * factorOf(entry) * 100) / 100
    if (rounded >= question.min && rounded <= question.max) {
      answers[question.id] = String(rounded)
    }
  }
  return answers
}
