import type { LabConditions } from '../api/types'
import type { SourceId } from '../sources'
import type { ReferenceId } from './reference'
import type { LabTestId, Range } from './tests'

/**
 * Lab results in pregnancy (FR-29).
 *
 * A laboratory prints ranges for people who are not pregnant, so in pregnancy they are used
 * only for the tests that a source calls unchanged. Some tests have limits of their own. For
 * all the others no reliable range was found: they get no verdict, and the page says so.
 *
 * Every source was opened on 25 December 2026. frontend/README.md explains the choices.
 */
export type Pregnancy = NonNullable<LabConditions['pregnancy']>
export type Trimester = Exclude<Pregnancy, 'no'>

export const TRIMESTERS: Trimester[] = ['first', 'second', 'third']

export function trimesterOf(pregnancy: LabConditions['pregnancy']): Trimester | null {
  return pregnancy && pregnancy !== 'no' ? pregnancy : null
}

/** Below and above these ages the page does not ask, but only when the age is known. */
const ASKED_AGES = [12, 55]

export function asksPregnancy(sex: string, age: number | null): boolean {
  return sex === 'female' && (age === null || (age >= ASKED_AGES[0] && age <= ASKED_AGES[1]))
}

interface PregnancyRange {
  /** In the first unit of the test. `usual`: pregnancy hardly changes the ordinary range. */
  range: Range | Record<Trimester, Range> | 'usual'
  sources: SourceId[]
}

export const PREGNANCY_RANGES: Partial<Record<LabTestId, PregnancyRange>> = {
  // The upper limit is the ordinary one: haemoglobin does not rise in pregnancy.
  hemoglobin: {
    range: {
      first: { low: 110, high: 160 },
      second: { low: 105, high: 160 },
      third: { low: 110, high: 160 },
    },
    sources: ['who_haemoglobin'],
  },
  // On an empty stomach. From 5.1 it can be gestational diabetes.
  glucose: { range: { low: 3.9, high: 5 }, sources: ['kz_pregnancy_diabetes'] },
  // It falls, so a low value means nothing by itself.
  creatinine: { range: { low: null, high: 77 }, sources: ['pregnancy_creatinine'] },
  alt: {
    range: {
      first: { low: null, high: 30 },
      second: { low: null, high: 33 },
      third: { low: null, high: 25 },
    },
    sources: ['pregnancy_liver'],
  },
  ast: {
    range: {
      first: { low: null, high: 23 },
      second: { low: null, high: 33 },
      third: { low: null, high: 32 },
    },
    sources: ['pregnancy_liver'],
  },
  bilirubin: {
    range: {
      first: { low: null, high: 7 },
      second: { low: null, high: 14 },
      third: { low: null, high: 19 },
    },
    sources: ['pregnancy_liver'],
  },
  // The study covers weeks 8 to 40; before them the lower limit is the ordinary one.
  leukocytes: {
    range: {
      first: { low: 4, high: 15 },
      second: { low: 5.7, high: 15 },
      third: { low: 5.7, high: 15 },
    },
    sources: ['pregnancy_white_cells'],
  },
  platelets: { range: { low: 150, high: 450 }, sources: ['pregnancy_platelets'] },
  tsh: { range: { low: 0.1, high: 4 }, sources: ['pregnancy_thyroid'] },
  ferritin: { range: { low: 30, high: null }, sources: ['pregnancy_iron'] },
  potassium: { range: 'usual', sources: ['pregnancy_changes'] },
  crp: { range: 'usual', sources: ['pregnancy_changes'] },
  iron: { range: 'usual', sources: ['pregnancy_changes'] },
  vitamin_d: { range: 'usual', sources: ['pregnancy_changes'] },
}

/** The tests of `reference.ts` that pregnancy hardly changes (`pregnancy_changes`). */
export const UNCHANGED_REFERENCES: ReferenceId[] = ['amylase', 'calcium_ionized']

/** The limits in the first unit, `usual` for the ordinary ones, `null` without a reliable range. */
export function pregnancyRange(
  testId: LabTestId,
  trimester: Trimester,
  fasting: LabConditions['fasting'],
): Range | 'usual' | null {
  // The limits for glucose are meant for an empty stomach.
  if (testId === 'glucose' && fasting === 'no') return null
  const range = PREGNANCY_RANGES[testId]?.range ?? null
  if (range === null || range === 'usual') return range
  return 'first' in range ? range[trimester] : range
}

/** The cards whose ordinary text does not fit in pregnancy. */
export type PregnancyFinding =
  | 'glucose'
  | 'diabetes'
  | 'hemoglobin'
  | 'creatinine'
  | 'liver'
  | 'platelets'
  | 'tsh_low'
  | 'tsh_high'
  | 'ferritin'

export const PREGNANCY_SOURCES: Record<PregnancyFinding, SourceId[]> = {
  glucose: ['kz_pregnancy_diabetes', 'ada_pregnancy'],
  diabetes: ['kz_pregnancy_diabetes', 'ada_pregnancy'],
  hemoglobin: ['who_haemoglobin', 'pregnancy_iron'],
  creatinine: ['pregnancy_creatinine', 'nhs_preeclampsia'],
  liver: ['pregnancy_liver', 'nhs_preeclampsia'],
  platelets: ['pregnancy_platelets', 'pregnancy_liver', 'nhs_preeclampsia'],
  tsh_low: ['pregnancy_thyroid'],
  tsh_high: ['pregnancy_thyroid'],
  ferritin: ['pregnancy_iron'],
}

/** These can go with pre-eclampsia, so the card names its warning signs. */
export const WITH_WARNING_SIGNS: PregnancyFinding[] = ['creatinine', 'liver', 'platelets']

export function pregnancyFinding(
  testId: LabTestId,
  { status, diabetesRange }: { status: string | null; diabetesRange: boolean },
): PregnancyFinding | null {
  if (diabetesRange) return 'diabetes'
  if (status === 'low') {
    if (testId === 'hemoglobin' || testId === 'platelets' || testId === 'ferritin') return testId
    return testId === 'tsh' ? 'tsh_low' : null
  }
  if (status !== 'high') return null
  if (testId === 'glucose' || testId === 'creatinine') return testId
  if (testId === 'alt' || testId === 'ast' || testId === 'bilirubin') return 'liver'
  return testId === 'tsh' ? 'tsh_high' : null
}
