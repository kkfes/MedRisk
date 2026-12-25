import type { TranslationKey } from '../i18n'

/**
 * The questionnaire of MedRisk (FR-01).
 *
 * The definition of the questions is data, not markup: the form, the validation
 * and the tests all read the same list, so a question can never be added to the
 * form without its rule. The ranges are the ones of the prototype (DIP-8).
 *
 * Ten questions are required, eleven for women. Eight are optional measurements that a
 * participant may not know. Measurements that belong together share a screen.
 */
export type QuestionId =
  | 'age'
  | 'sex'
  | 'height'
  | 'weight'
  | 'systolic_bp'
  | 'pulse'
  | 'total_cholesterol'
  | 'hdl_cholesterol'
  | 'fasting_glucose'
  | 'alt'
  | 'ggt'
  | 'triglycerides'
  | 'smoking'
  | 'physical_activity'
  | 'hypertension'
  | 'diabetes'
  | 'gestational_diabetes'
  | 'family_diabetes'
  | 'family_heart'

/** The raw answers of the form. Everything is a string while the user types. */
export type QuestionnaireValues = Record<QuestionId, string>

interface BaseQuestion {
  id: QuestionId
  /** The short name of the answer, for messages and for the report. */
  labelKey: TranslationKey
  /** The question as it is asked; without one the label is a question already. */
  titleKey?: TranslationKey
  required: boolean
}

export interface NumberQuestion extends BaseQuestion {
  kind: 'number'
  hintKey: TranslationKey
  /** The unit of the value, for example years or mmHg. */
  unitKey: TranslationKey
  min: number
  max: number
  /** The step the value has to be a multiple of. */
  step: number
  /** The field accepts whole numbers only. */
  integer: boolean
}

export interface ChoiceQuestion extends BaseQuestion {
  kind: 'choice'
  options: Array<{ value: string; labelKey: TranslationKey }>
}

export type Question = NumberQuestion | ChoiceQuestion

export const QUESTIONS: Question[] = [
  {
    id: 'age',
    kind: 'number',
    labelKey: 'question.age.label',
    titleKey: 'question.age.title',
    hintKey: 'question.age.hint',
    unitKey: 'unit.years',
    min: 18,
    max: 90,
    step: 1,
    integer: true,
    required: true,
  },
  {
    id: 'sex',
    kind: 'choice',
    labelKey: 'question.sex.label',
    titleKey: 'question.sex.title',
    required: true,
    options: [
      { value: 'female', labelKey: 'option.sex.female' },
      { value: 'male', labelKey: 'option.sex.male' },
    ],
  },
  {
    id: 'height',
    kind: 'number',
    labelKey: 'question.height.label',
    titleKey: 'question.height.title',
    hintKey: 'question.height.hint',
    unitKey: 'unit.cm',
    min: 120,
    max: 230,
    step: 1,
    integer: true,
    required: true,
  },
  {
    id: 'weight',
    kind: 'number',
    labelKey: 'question.weight.label',
    titleKey: 'question.weight.title',
    hintKey: 'question.weight.hint',
    unitKey: 'unit.kg',
    min: 30,
    max: 250,
    step: 0.5,
    integer: false,
    required: true,
  },
  {
    id: 'systolic_bp',
    kind: 'number',
    labelKey: 'question.systolic_bp.label',
    titleKey: 'question.systolic_bp.title',
    hintKey: 'question.systolic_bp.hint',
    unitKey: 'unit.mmhg',
    min: 80,
    max: 250,
    step: 1,
    integer: true,
    required: false,
  },
  {
    id: 'pulse',
    kind: 'number',
    labelKey: 'question.pulse.label',
    titleKey: 'question.pulse.title',
    hintKey: 'question.pulse.hint',
    unitKey: 'unit.bpm',
    min: 30,
    max: 220,
    step: 1,
    integer: true,
    required: false,
  },
  {
    id: 'total_cholesterol',
    kind: 'number',
    labelKey: 'question.total_cholesterol.label',
    titleKey: 'question.total_cholesterol.title',
    hintKey: 'question.total_cholesterol.hint',
    unitKey: 'unit.mmol',
    min: 2,
    max: 15,
    step: 0.01,
    integer: false,
    required: false,
  },
  {
    id: 'hdl_cholesterol',
    kind: 'number',
    labelKey: 'question.hdl_cholesterol.label',
    titleKey: 'question.hdl_cholesterol.title',
    hintKey: 'question.hdl_cholesterol.hint',
    unitKey: 'unit.mmol',
    min: 0.5,
    max: 4,
    step: 0.01,
    integer: false,
    required: false,
  },
  {
    id: 'fasting_glucose',
    kind: 'number',
    labelKey: 'question.fasting_glucose.label',
    titleKey: 'question.fasting_glucose.title',
    hintKey: 'question.fasting_glucose.hint',
    unitKey: 'unit.mmol',
    min: 2,
    max: 30,
    step: 0.01,
    integer: false,
    required: false,
  },
  {
    id: 'alt',
    kind: 'number',
    labelKey: 'question.alt.label',
    titleKey: 'question.alt.title',
    hintKey: 'question.alt.hint',
    unitKey: 'unit.per_litre',
    min: 1,
    max: 20000,
    step: 0.01,
    integer: false,
    required: false,
  },
  {
    id: 'ggt',
    kind: 'number',
    labelKey: 'question.ggt.label',
    titleKey: 'question.ggt.title',
    hintKey: 'question.ggt.hint',
    unitKey: 'unit.per_litre',
    min: 1,
    max: 20000,
    step: 0.01,
    integer: false,
    required: false,
  },
  {
    id: 'triglycerides',
    kind: 'number',
    labelKey: 'question.triglycerides.label',
    titleKey: 'question.triglycerides.title',
    hintKey: 'question.triglycerides.hint',
    unitKey: 'unit.mmol',
    min: 0.1,
    max: 60,
    step: 0.01,
    integer: false,
    required: false,
  },
  {
    id: 'smoking',
    kind: 'choice',
    labelKey: 'question.smoking.label',
    required: true,
    options: [
      { value: 'no', labelKey: 'option.smoking.no' },
      { value: 'yes', labelKey: 'option.smoking.yes' },
      { value: 'former', labelKey: 'option.smoking.former' },
    ],
  },
  {
    id: 'physical_activity',
    kind: 'choice',
    labelKey: 'question.physical_activity.label',
    required: true,
    options: [
      { value: 'no', labelKey: 'option.yesno.no' },
      { value: 'yes', labelKey: 'option.yesno.yes' },
    ],
  },
  {
    id: 'hypertension',
    kind: 'choice',
    labelKey: 'question.hypertension.label',
    required: true,
    options: [
      { value: 'no', labelKey: 'option.yesno.no' },
      { value: 'yes', labelKey: 'option.yesno.yes' },
    ],
  },
  {
    id: 'diabetes',
    kind: 'choice',
    labelKey: 'question.diabetes.label',
    required: true,
    options: [
      { value: 'no', labelKey: 'option.yesno.no' },
      { value: 'yes', labelKey: 'option.yesno.yes' },
    ],
  },
  {
    id: 'gestational_diabetes',
    kind: 'choice',
    labelKey: 'question.gestational_diabetes.label',
    required: true,
    options: [
      { value: 'no', labelKey: 'option.yesno.no' },
      { value: 'yes', labelKey: 'option.yesno.yes' },
    ],
  },
  {
    id: 'family_diabetes',
    kind: 'choice',
    labelKey: 'question.family_diabetes.label',
    required: true,
    options: [
      { value: 'no', labelKey: 'option.yesno.no' },
      { value: 'yes', labelKey: 'option.yesno.yes' },
    ],
  },
  {
    id: 'family_heart',
    kind: 'choice',
    labelKey: 'question.family_heart.label',
    required: true,
    options: [
      { value: 'no', labelKey: 'option.yesno.no' },
      { value: 'yes', labelKey: 'option.yesno.yes' },
    ],
  },
]

/** The questions of one screen: a single one, or a few measurements that belong together. */
export interface Step {
  /** The question over several measurements, for example of one blood test. */
  titleKey?: TranslationKey
  questions: Question[]
}

/** A few screens that belong together. */
export interface QuestionnaireSection {
  titleKey: TranslationKey
  steps: Step[]
}

function step(...ids: QuestionId[]): Step {
  return {
    questions: ids.map((id) => QUESTIONS.find((question) => question.id === id) as Question),
  }
}

/** The sections of the form, as in the prototype (DIP-8). */
export const SECTIONS: QuestionnaireSection[] = [
  {
    titleKey: 'questionnaire.section_about',
    steps: [step('age'), step('sex'), step('height'), step('weight')],
  },
  {
    titleKey: 'questionnaire.section_lifestyle',
    steps: [
      step('smoking'),
      step('physical_activity'),
      step('hypertension'),
      step('diabetes'),
      step('gestational_diabetes'),
      step('family_diabetes'),
      step('family_heart'),
    ],
  },
  {
    titleKey: 'questionnaire.section_measurements',
    steps: [
      step('systolic_bp', 'pulse'),
      step('total_cholesterol'),
      step('hdl_cholesterol'),
      step('fasting_glucose'),
      { ...step('alt', 'ggt', 'triglycerides'), titleKey: 'questionnaire.liver_title' },
    ],
  },
]

const STEPS: Step[] = SECTIONS.flatMap((section) => section.steps)

/** The screens in the order in which the form asks them. Men are not asked about a pregnancy. */
export function stepsFor({ sex }: Pick<QuestionnaireValues, 'sex'>): Step[] {
  return sex === 'male'
    ? STEPS.filter(({ questions }) => questions[0].id !== 'gestational_diabetes')
    : STEPS
}

/** The screen with the question, as an index of `steps`. */
export function stepOf(steps: Step[], id: QuestionId): number {
  return steps.findIndex(({ questions }) => questions.some((question) => question.id === id))
}

/** An empty answer set. */
export const EMPTY_VALUES: QuestionnaireValues = QUESTIONS.reduce(
  (values, question) => ({ ...values, [question.id]: '' }),
  {} as QuestionnaireValues,
)
