import type { SourceId } from '../sources'
import type { LabStatus } from './interpret'
import type { LabTestId } from './tests'

/**
 * What a disease that the person already has changes about a result (FR-29).
 *
 * The person names the disease; MedRisk never concludes it from the values. The answers are
 * not saved: diabetes and high blood pressure come from the risk questionnaire each time.
 */
export const DISEASES = ['diabetes', 'hypertension', 'heart', 'kidneys', 'thyroid'] as const

export type Disease = (typeof DISEASES)[number]

/** The diseases that the risk questionnaire asks about. */
export const ASKED_BEFORE = ['diabetes', 'hypertension'] as const satisfies readonly Disease[]

interface Rule {
  id: string
  diseases: Disease[]
  tests: LabTestId[]
  /** `value` is in the first unit of the test. */
  applies: (value: number, status: LabStatus) => boolean
  /**
   * Takes the place of the general text that would be wrong for this person: of the `card`
   * with its advice, or only of the `advice`. Without it the note is an addition.
   */
  replaces?: 'card' | 'advice'
  /** Also right during a pregnancy; the others name goals that do not fit then. */
  inPregnancy?: boolean
  sources: SourceId[]
}

const high = (_: number, status: LabStatus) => status === 'high'
const low = (_: number, status: LabStatus) => status === 'low'

/** ADA 2026: the goal for many adults, less strict for some. */
const HBA1C_GOAL = 7

/** Of the rules for one test the first that applies counts. */
const RULES = [
  { id: 'diabetes_glucose_low', diseases: ['diabetes'], tests: ['glucose'], applies: low, replaces: 'advice', inPregnancy: true, sources: ['ada_goals', 'nhs_low_sugar'] },
  { id: 'diabetes_glucose_high', diseases: ['diabetes'], tests: ['glucose'], applies: high, replaces: 'card', sources: ['ada_goals', 'kz_t2d'] },
  { id: 'diabetes_hba1c_above', diseases: ['diabetes'], tests: ['hba1c'], applies: (value) => value >= HBA1C_GOAL, replaces: 'card', sources: ['ada_goals', 'kz_t2d'] },
  { id: 'diabetes_hba1c_goal', diseases: ['diabetes'], tests: ['hba1c'], applies: high, replaces: 'card', sources: ['ada_goals', 'kz_t2d'] },
  { id: 'diabetes_hba1c_normal', diseases: ['diabetes'], tests: ['hba1c'], applies: () => true, sources: ['ada_goals', 'kz_t2d'] },
  // ESC/EAS: below 1.4 mmol/L with a disease of the vessels, 1.8 with one of the kidneys,
  // 1.8 or 2.6 with diabetes.
  { id: 'heart_ldl', diseases: ['heart'], tests: ['ldl'], applies: (value) => value >= 1.4, sources: ['esc_lipids'] },
  { id: 'kidneys_ldl', diseases: ['kidneys'], tests: ['ldl'], applies: (value) => value >= 1.8, sources: ['esc_lipids'] },
  { id: 'diabetes_ldl', diseases: ['diabetes'], tests: ['ldl'], applies: (value) => value >= 1.8, sources: ['esc_lipids'] },
  { id: 'kidneys_filter', diseases: ['kidneys'], tests: ['creatinine', 'urea'], applies: high, replaces: 'card', inPregnancy: true, sources: ['kz_ckd', 'kdigo'] },
  { id: 'risk_filter', diseases: ['diabetes', 'hypertension'], tests: ['creatinine'], applies: high, inPregnancy: true, sources: ['kz_ckd', 'kz_t2d'] },
  { id: 'kidneys_potassium', diseases: ['kidneys'], tests: ['potassium'], applies: high, replaces: 'advice', inPregnancy: true, sources: ['aafp_potassium', 'kz_ckd'] },
  { id: 'kidneys_hemoglobin', diseases: ['kidneys'], tests: ['hemoglobin'], applies: low, inPregnancy: true, sources: ['kz_ckd'] },
  { id: 'thyroid_tsh', diseases: ['thyroid'], tests: ['tsh'], applies: (_, status) => status !== 'normal', replaces: 'advice', inPregnancy: true, sources: ['kz_hypothyroidism', 'kz_thyrotoxicosis'] },
] as const satisfies readonly Rule[]

export type DiseaseNoteId = (typeof RULES)[number]['id']

export interface DiseaseNote {
  id: DiseaseNoteId
  replaces: 'card' | 'advice' | null
  sources: SourceId[]
}

export const DISEASE_RULES: ReadonlyArray<Rule & { id: DiseaseNoteId }> = RULES

/** An urgent result gets no note: a known disease is no reason to wait. */
export function diseaseNote(
  testId: LabTestId,
  value: number | null,
  { status, urgent }: { status: LabStatus | null; urgent: boolean },
  diseases: readonly Disease[],
  pregnant: boolean,
): DiseaseNote | null {
  if (value === null || status === null || urgent) return null
  const rule = DISEASE_RULES.find(
    (entry) =>
      entry.tests.includes(testId) &&
      entry.diseases.some((disease) => diseases.includes(disease)) &&
      (!pregnant || entry.inPregnancy) &&
      entry.applies(value, status),
  )
  if (!rule) return null
  // In pregnancy the card already has a text of its own.
  return { id: rule.id, replaces: pregnant ? null : (rule.replaces ?? null), sources: rule.sources }
}

/** The diseases that matter for these tests; the page does not ask about the others. */
export function relevantDiseases(tests: LabTestId[]): Disease[] {
  return DISEASES.filter((disease) =>
    DISEASE_RULES.some(
      (rule) => rule.diseases.includes(disease) && rule.tests.some((test) => tests.includes(test)),
    ),
  )
}
