import type { DiseaseNote } from './diseases'
import type { LabStatus } from './interpret'
import type { LabLink, LinkId, LinkValue } from './links'
import type { PregnancyFinding } from './pregnancy'
import type { ReferenceId } from './reference'
import type { LabTestId } from './tests'

/**
 * How soon a doctor should see a value, for the brief result at the top of the lab page. It only
 * repeats what the advice of the cards says: after a change of such a text change it here too.
 * `brief.test.tsx` compares the texts of the combinations and of a pregnancy with it.
 */
export const PACES = ['today', 'tomorrow', 'days'] as const
export type Pace = (typeof PACES)[number]

export const LINK_PACE: Partial<Record<LinkId, Pace>> = {
  kidneys_potassium: 'tomorrow',
  cells_low: 'days',
  kidneys_urea: 'days',
  urea_bleeding: 'days',
  liver_bilirubin: 'days',
  liver_bile: 'days',
  bilirubin_anaemia: 'days',
  sugar_both: 'days',
  thyroid_slow: 'days',
  thyroid_fast: 'days',
}

export const PREGNANCY_PACE: Partial<Record<PregnancyFinding, Pace>> = {
  diabetes: 'tomorrow',
  creatinine: 'tomorrow',
  liver: 'tomorrow',
  glucose: 'days',
  hemoglobin: 'days',
  platelets: 'days',
  tsh_low: 'days',
  tsh_high: 'days',
}

/** In a pregnancy fewer platelets than this are a reason to call the same day (10⁹/L). */
const LOW_PLATELETS = 100
/** Triglycerides above this should be seen soon (mmol/L). */
const HIGH_TRIGLYCERIDES = 10

export interface PaceRow {
  testId: LabTestId
  /** In the first unit of the test. */
  amount: number | null
  status: LabStatus | null
  urgent: boolean
  diabetesRange: boolean
  note: DiseaseNote | null
  pregnancyFinding: PregnancyFinding | null
}

export function paceOf(row: PaceRow): Pace | null {
  const { testId, amount, status, note, pregnancyFinding } = row
  if (row.urgent) return 'today'
  // Also in a pregnancy, where the note stands beside the other text.
  if (note?.id === 'kidneys_potassium') return 'tomorrow'
  if (note?.id === 'diabetes_glucose_low') return 'days'
  if (pregnancyFinding) {
    if (pregnancyFinding === 'platelets' && amount !== null && amount < LOW_PLATELETS) return 'today'
    return PREGNANCY_PACE[pregnancyFinding] ?? null
  }
  if (note?.replaces) return null
  if (row.diabetesRange) return 'days'
  if (testId === 'potassium' && (status === 'low' || status === 'high')) return 'days'
  if (testId === 'triglycerides' && amount !== null && amount > HIGH_TRIGLYCERIDES) return 'days'
  return null
}

/** The tests that should not wait for a routine visit, each once, under its shortest time. */
export function groupByPace(
  rows: PaceRow[],
  links: LabLink[],
  /** Urgent values of the tests in `reference.ts`. */
  urgentOthers: ReferenceId[] = [],
): Record<Pace, Array<LinkValue['test']>> {
  const found = new Map<LinkValue['test'], Pace>()
  const add = (test: LinkValue['test'], pace: Pace | null | undefined) => {
    const before = found.get(test)
    if (pace && (!before || PACES.indexOf(pace) < PACES.indexOf(before))) found.set(test, pace)
  }
  rows.forEach((row) => add(row.testId, paceOf(row)))
  urgentOthers.forEach((id) => add(id, 'today'))
  for (const link of links) {
    // The value that makes a link urgent is in the list by itself.
    for (const { test, status } of link.values) {
      if (status !== 'normal') add(test, LINK_PACE[link.id])
    }
  }
  const of = (pace: Pace) => [...found].filter(([, own]) => own === pace).map(([test]) => test)
  return { today: of('today'), tomorrow: of('tomorrow'), days: of('days') }
}
