import type { AssessmentResult, RecommendationId } from '../api/types'
import { t, type TranslationKey } from '../i18n'
import type { LabSign } from '../labs/signs'
import type { LabTestId } from '../labs/tests'
import { raisedTargets } from '../risk/format'
import type { LabRow } from './sheet'

export interface DoctorQuestion {
  id: string
  text: string
}

/** More questions than this do not fit into one visit; the person can still choose the others. */
export const SUGGESTED = 6

/** The table names every result; a question has to stay short enough to be read out. */
const MAX_NAMES = 5

/** A question for each recommendation of the report that a doctor can answer (FR-16). */
const FROM_ADVICE: Array<[RecommendationId, TranslationKey]> = [
  ['pressure_high', 'doctor.q_pressure_high'],
  ['pressure_low', 'doctor.q_pressure_low'],
  ['glucose_low', 'doctor.q_glucose_low'],
  ['liver_outside', 'doctor.q_liver_outside'],
  ['pulse_outside', 'doctor.q_pulse'],
  ['underweight', 'doctor.q_underweight'],
  ['lipids_outside', 'doctor.q_lipids'],
  ['raised_estimates', 'doctor.q_specialist'],
  ['diabetes_checks', 'doctor.q_diabetes_checks'],
  ['glucose_raised', 'doctor.q_glucose_repeat'],
  ['check_kidneys', 'doctor.q_kidneys'],
  ['check_glucose', 'doctor.q_glucose'],
  ['check_lipids', 'doctor.q_check_lipids'],
  ['check_liver', 'doctor.q_liver'],
  ['measure_pressure', 'doctor.q_measure_pressure'],
  ['quit_smoking', 'doctor.q_smoking'],
  ['lose_weight', 'doctor.q_weight'],
  ['move_more', 'doctor.q_activity'],
]

/** A test that is already among the saved results does not need to be asked for. */
const ANSWERED_BY: Partial<Record<RecommendationId, LabTestId[]>> = {
  liver_outside: ['alt'],
  check_glucose: ['glucose', 'hba1c'],
  check_lipids: ['total_cholesterol', 'ldl'],
}

/**
 * The questions for the visit, the most important first. They follow from the results that
 * lie outside their range and from the recommendations of the report, never from the factor
 * contributions, and none of them names a diagnosis as a fact or a medicine.
 */
export function buildQuestions(
  result: AssessmentResult | null,
  rows: LabRow[],
  known: Set<LabTestId>,
  signs: LabSign[],
): DoctorQuestion[] {
  const questions: DoctorQuestion[] = []
  const add = (key: TranslationKey, values?: Record<string, string>) =>
    questions.push({ id: key, text: t(key, values) })
  const names = (picked: LabRow[]) => {
    const rest = picked.length - MAX_NAMES
    const shown = picked.slice(0, MAX_NAMES).map(({ name }) => name).join(', ')
    return rest > 0 ? `${shown} ${t('doctor.more', { count: rest })}` : shown
  }
  const advice = new Set((result?.recommendations ?? []).map(({ id }) => id))

  const outside = rows.filter((row) => row.outside)
  // Where the published data already call the change real, the doctor need not be asked.
  const moved = outside.filter(
    ({ change, variation }) =>
      (change === 'left' || change === 'further') && variation !== 'real' && variation !== 'drift',
  )
  const returned = rows.filter(({ change }) => change === 'returned')
  if (signs.length > 0) {
    const topics = [...new Set(signs.map(({ topic }) => t(`signs.topic_${topic}`)))]
    add('doctor.q_signs', { list: topics.join(', ') })
  }
  if (outside.length > 0) add('doctor.q_outside', { list: names(outside) })
  if (moved.length > 0) add('doctor.q_moved', { list: names(moved) })
  if (
    result?.input.diagnosed_diabetes !== 'yes' &&
    (advice.has('glucose_high') || rows.some((row) => row.diabetesRange))
  ) {
    add('doctor.q_diabetes')
  }

  for (const [id, key] of FROM_ADVICE) {
    if (!advice.has(id) || ANSWERED_BY[id]?.some((test) => known.has(test))) continue
    const specialists = raisedTargets(result?.risks ?? [])
    if (id === 'raised_estimates' && specialists.length === 0) continue
    add(key, {
      list: specialists.map((target) => t(`advice.specialist_${target}`)).join(', '),
    })
  }

  if (returned.length > 0) add('doctor.q_returned', { list: names(returned) })
  add('doctor.q_checkups')
  return questions
}
