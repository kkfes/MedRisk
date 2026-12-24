import type { AssessmentInput } from '../api/types'
import { formatNumber, formatYears, t, type TranslationKey } from '../i18n'
import type { PrefilledId } from '../questionnaire/draft'
import type { QuestionId } from '../questionnaire/questions'

/** One answer of the list "What you entered". */
export interface EnteredValue {
  id: QuestionId
  label: string
  value: string
}

/** One answer for a sentence, for example "age (52 years)". */
export function describeAnswer(id: PrefilledId, value: string): string {
  const words = {
    age: () => formatYears(Number(value)),
    sex: () => optionLabel('sex', value),
    height: () => `${formatNumber(value)} ${t('unit.cm')}`,
  }
  return `${t(`question.${id}.label`)} (${words[id]()})`.toLowerCase()
}

function optionLabel(
  group: 'sex' | 'smoking' | 'yesno',
  value: string,
): string {
  if (group === 'sex') {
    return t(value === 'female' ? 'option.sex.female' : 'option.sex.male')
  }
  if (group === 'smoking') {
    if (value === 'former') return t('option.smoking.former')
    return t(value === 'yes' ? 'option.smoking.yes' : 'option.smoking.no')
  }
  return t(value === 'yes' ? 'option.yesno.yes' : 'option.yesno.no')
}

/**
 * The answers of the questionnaire as the list "What you entered" (FR-03). An
 * optional measurement that was not answered is shown as "not answered".
 */
export function describeInput(input: AssessmentInput): EnteredValue[] {
  const measured = (value: number | undefined, unit: TranslationKey) =>
    value === undefined ? t('report.not_answered') : `${formatNumber(value)} ${t(unit)}`
  const values: Array<[QuestionId, keyof AssessmentInput, string]> = [
    ['age', 'age', formatYears(input.age)],
    ['sex', 'sex', optionLabel('sex', input.sex)],
    ['height', 'height_cm', measured(input.height_cm, 'unit.cm')],
    ['weight', 'weight_kg', measured(input.weight_kg, 'unit.kg')],
    ['smoking', 'smoking_status', optionLabel('smoking', input.smoking_status)],
    [
      'physical_activity',
      'physical_activity_150min',
      optionLabel('yesno', input.physical_activity_150min),
    ],
    ['hypertension', 'diagnosed_hypertension', optionLabel('yesno', input.diagnosed_hypertension)],
    [
      'diabetes',
      'diagnosed_diabetes',
      input.diagnosed_diabetes
        ? optionLabel('yesno', input.diagnosed_diabetes)
        : t('report.not_answered'),
    ],
    ['family_history', 'family_history', optionLabel('yesno', input.family_history)],
    ['systolic_bp', 'systolic_bp', measured(input.systolic_bp, 'unit.mmhg')],
    ['total_cholesterol', 'total_cholesterol', measured(input.total_cholesterol, 'unit.mmol')],
    ['hdl_cholesterol', 'hdl_cholesterol', measured(input.hdl_cholesterol, 'unit.mmol')],
    ['fasting_glucose', 'fasting_glucose', measured(input.fasting_glucose, 'unit.mmol')],
  ]
  return values.map(([id, key, value]) => ({ id, label: t(INPUT_LABELS[key]), value }))
}

const INPUT_LABELS: Record<keyof AssessmentInput, TranslationKey> = {
  age: 'question.age.label',
  sex: 'question.sex.label',
  height_cm: 'question.height.label',
  weight_kg: 'question.weight.label',
  systolic_bp: 'question.systolic_bp.label',
  total_cholesterol: 'question.total_cholesterol.label',
  hdl_cholesterol: 'question.hdl_cholesterol.label',
  fasting_glucose: 'question.fasting_glucose.label',
  smoking_status: 'input.smoking_status',
  physical_activity_150min: 'input.physical_activity',
  diagnosed_hypertension: 'input.hypertension',
  diagnosed_diabetes: 'input.diabetes',
  family_history: 'input.family_history',
}

/** Names the given answers for a sentence; an unknown key is shown as it is. */
export function inputLabels(keys: string[]): string {
  return keys
    .map((key) => (key in INPUT_LABELS ? t(INPUT_LABELS[key as keyof AssessmentInput]) : key))
    .join(', ')
}
