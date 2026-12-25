import type {
  AssessmentInput,
  Sex,
  SmokingStatus,
  YesNo,
} from '../api/types'
import { t } from '../i18n'
import {
  stepsFor,
  type ChoiceQuestion,
  type NumberQuestion,
  type Question,
  type QuestionId,
  type QuestionnaireValues,
} from './questions'

/** One validation problem of the form. */
export interface FieldError {
  id: QuestionId
  /** The message that is shown under the field. */
  message: string
}

/** The result of the validation of the whole form. */
export interface ValidationOutcome {
  valid: boolean
  errors: FieldError[]
  /** The answers, ready for the API — only set when the form is valid. */
  input?: AssessmentInput
}

function isMultipleOf(value: number, step: number): boolean {
  const quotient = value / step
  return Math.abs(quotient - Math.round(quotient)) < 1e-9
}

function validateNumber(
  question: NumberQuestion,
  rawValue: string,
): { error?: string; value?: number } {
  const label = t(question.labelKey)
  const value = rawValue.trim()

  if (value === '') {
    return question.required
      ? { error: t('validation.required', { label }) }
      : {}
  }

  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    return { error: t('validation.number', { label }) }
  }
  if (question.integer && !Number.isInteger(parsed)) {
    return { error: t('validation.integer', { label }) }
  }
  if (parsed < question.min || parsed > question.max) {
    return {
      error: t('validation.range', {
        label,
        min: question.min,
        max: question.max,
        unit: t(question.unitKey),
      }),
    }
  }
  if (!isMultipleOf(parsed, question.step)) {
    return { error: t('validation.step', { label, step: question.step }) }
  }
  return { value: parsed }
}

function validateChoice(
  question: ChoiceQuestion,
  rawValue: string,
): { error?: string; value?: string } {
  const value = rawValue.trim()
  if (value === '') {
    return question.required
      ? { error: t('validation.choice_required', { label: t(question.labelKey) }) }
      : {}
  }
  if (!question.options.some((option) => option.value === value)) {
    return { error: t('validation.choice_required', { label: t(question.labelKey) }) }
  }
  return { value }
}

/** The message about one answer, or `null` when it is valid. */
export function validateAnswer(question: Question, rawValue: string): string | null {
  const { error } =
    question.kind === 'number'
      ? validateNumber(question, rawValue)
      : validateChoice(question, rawValue)
  return error ?? null
}

/**
 * Validates the answers of the questionnaire (FR-01).
 *
 * The rules are the ones of the prototype (DIP-8): the ranges of the numbers and
 * the fact that the optional measurements may be empty. An invalid value is
 * rejected with a message that is linked to its field.
 */
export function validateQuestionnaire(values: QuestionnaireValues): ValidationOutcome {
  const errors: FieldError[] = []
  const numbers: Partial<Record<QuestionId, number>> = {}
  const choices: Partial<Record<QuestionId, string>> = {}

  for (const question of stepsFor(values).flatMap(({ questions }) => questions)) {
    const rawValue = values[question.id] ?? ''
    if (question.kind === 'number') {
      const result = validateNumber(question, rawValue)
      if (result.error) {
        errors.push({ id: question.id, message: result.error })
      } else if (result.value !== undefined) {
        numbers[question.id] = result.value
      }
    } else {
      const result = validateChoice(question, rawValue)
      if (result.error) {
        errors.push({ id: question.id, message: result.error })
      } else if (result.value !== undefined) {
        choices[question.id] = result.value
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  return { valid: true, errors, input: toAssessmentInput(numbers, choices) }
}

/** The optional answers; they have the same names in the form and in the API. */
const MEASUREMENTS = [
  'systolic_bp',
  'pulse',
  'total_cholesterol',
  'hdl_cholesterol',
  'fasting_glucose',
  'alt',
  'ggt',
  'triglycerides',
] as const satisfies QuestionId[]

/** Builds the payload of the API from the validated answers. */
function toAssessmentInput(
  numbers: Partial<Record<QuestionId, number>>,
  choices: Partial<Record<QuestionId, string>>,
): AssessmentInput {
  const input: AssessmentInput = {
    age: numbers.age as number,
    sex: choices.sex as Sex,
    height_cm: numbers.height as number,
    weight_kg: numbers.weight as number,
    smoking_status: choices.smoking as SmokingStatus,
    physical_activity_150min: choices.physical_activity as YesNo,
    diagnosed_hypertension: choices.hypertension as YesNo,
    diagnosed_diabetes: choices.diabetes as YesNo,
    family_diabetes: choices.family_diabetes as YesNo,
    family_heart: choices.family_heart as YesNo,
  }

  if (choices.gestational_diabetes !== undefined) {
    input.gestational_diabetes = choices.gestational_diabetes as YesNo
  }
  for (const id of MEASUREMENTS) {
    if (numbers[id] !== undefined) input[id] = numbers[id]
  }

  return input
}
