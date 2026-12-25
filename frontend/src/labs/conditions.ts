import type { LabConditions } from '../api/types'
import type { LabEntry, LabStatus } from './interpret'
import type { LabTestId } from './tests'

/**
 * What the person says about the day of the test, and which results it may have changed.
 *
 * Every effect names a source that says so. An effect without one is left out, also when it
 * seems likely. The texts are in `i18n/conditions.ts`.
 */
export const MEDICINES = [
  'steroids',
  'diuretics',
  'ace_arb',
  'statins',
  'glucose_lowering',
  'iron',
  'biotin',
] as const satisfies ReadonlyArray<LabConditions['medicines'][number]>

export type Medicine = (typeof MEDICINES)[number]
export type Answer = NonNullable<LabConditions['fasting']>

export const NO_CONDITIONS: LabConditions = {
  fasting: null,
  ill: null,
  medicines: [],
  pregnancy: null,
}

export type Cause = 'food' | 'illness' | Medicine

interface Source {
  name: string
  url: string
}

const ADA_DIAGNOSIS = {
  name: 'ADA, Standards of Care in Diabetes 2026, section 2',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183',
}
const ADA_MEDICINES = {
  name: 'ADA, Standards of Care in Diabetes 2026, section 9',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690185',
}
const EAS_EFLM = {
  name: 'EAS, EFLM, 2016',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4929379',
}
const AAFP = {
  name: 'American Family Physician, 2000',
  url: 'https://www.aafp.org/pubs/afp/issues/2000/1101/p2053.html',
}
const AUSTRALIAN_PRESCRIBER = {
  name: 'Australian Prescriber, 2015',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4653962',
}
const THROMBOCYTOSIS = {
  name: 'StatPearls, Secondary Thrombocytosis',
  url: 'https://www.statpearls.com/point-of-care/30100',
}
const IRON_REVIEW = {
  name: 'Deutsches Ärzteblatt International, 2021',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8941656/',
}
const CARDIA = {
  name: 'CARDIA Study',
  url: 'https://experts.umn.edu/en/publications/reduced-cholesterol-is-associated-with-recent-minor-illness-the-c/',
}
const STEROIDS = {
  name: 'StatPearls, Corticosteroid Adverse Effects',
  url: 'https://www.statpearls.com/point-of-care/20043',
}
const DIURETICS = {
  name: 'Journal of Clinical Hypertension, Sica',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8109680',
}
const ACE_ARB = {
  name: 'Cleveland Clinic Journal of Medicine, 2019',
  url: 'https://www.ccjm.org/content/86/9/601',
}
const NHS_LIPIDS = {
  name: 'NHS England, lipid management pathway',
  url: 'https://www.england.nhs.uk/aac/wp-content/uploads/sites/50/2020/04/lipid-management-pathway-v7.pdf',
}
const MEDLINEPLUS_IRON = {
  name: 'MedlinePlus, Serum iron test',
  url: 'https://medlineplus.gov/ency/article/003488.htm',
}
const ADLM_BIOTIN = {
  name: 'ADLM, Biotin Interference in Laboratory Tests',
  url: 'https://myadlm.org/Science-and-Research/Academy-Guidance/Biotin-Interference-in-Laboratory-Tests',
}

interface Rule {
  cause: Cause
  testId: LabTestId
  /**
   * The results that the cause may explain. `normal` stands here when the cause can hide
   * a value outside the range, for example a lack of iron behind ferritin raised by an illness.
   */
  results: LabStatus[]
  source: Source
}

const RULES = [
  { cause: 'food', testId: 'glucose', results: ['high'], source: ADA_DIAGNOSIS },
  { cause: 'food', testId: 'triglycerides', results: ['high'], source: EAS_EFLM },

  { cause: 'illness', testId: 'glucose', results: ['high'], source: ADA_DIAGNOSIS },
  { cause: 'illness', testId: 'leukocytes', results: ['high'], source: AAFP },
  { cause: 'illness', testId: 'platelets', results: ['high'], source: THROMBOCYTOSIS },
  { cause: 'illness', testId: 'crp', results: ['high'], source: AUSTRALIAN_PRESCRIBER },
  { cause: 'illness', testId: 'esr', results: ['high'], source: AUSTRALIAN_PRESCRIBER },
  { cause: 'illness', testId: 'ferritin', results: ['normal', 'high'], source: IRON_REVIEW },
  { cause: 'illness', testId: 'iron', results: ['low'], source: IRON_REVIEW },
  { cause: 'illness', testId: 'total_cholesterol', results: ['normal'], source: CARDIA },
  { cause: 'illness', testId: 'hdl', results: ['low'], source: CARDIA },

  { cause: 'steroids', testId: 'glucose', results: ['high'], source: STEROIDS },
  { cause: 'steroids', testId: 'leukocytes', results: ['high'], source: STEROIDS },
  { cause: 'diuretics', testId: 'potassium', results: ['low'], source: DIURETICS },
  { cause: 'diuretics', testId: 'uric_acid', results: ['high'], source: DIURETICS },
  { cause: 'ace_arb', testId: 'potassium', results: ['high'], source: ACE_ARB },
  { cause: 'ace_arb', testId: 'creatinine', results: ['high'], source: ACE_ARB },
  { cause: 'statins', testId: 'ldl', results: ['normal'], source: NHS_LIPIDS },
  { cause: 'glucose_lowering', testId: 'glucose', results: ['normal'], source: ADA_MEDICINES },
  { cause: 'glucose_lowering', testId: 'hba1c', results: ['normal'], source: ADA_MEDICINES },
  { cause: 'iron', testId: 'iron', results: ['normal', 'high'], source: MEDLINEPLUS_IRON },
  { cause: 'biotin', testId: 'tsh', results: ['low', 'normal'], source: ADLM_BIOTIN },
] as const satisfies readonly Rule[]

type RuleOf<R> = R extends { cause: infer C extends string; testId: infer T extends string }
  ? `conditions.${C}.${T}`
  : never

/** The key of the text of an effect. */
export type EffectKey = RuleOf<(typeof RULES)[number]>

export interface Effect {
  key: EffectKey
  source: Source
}

export const EFFECTS: Array<Rule & Effect> = RULES.map((rule) => ({
  ...rule,
  results: [...rule.results],
  key: `conditions.${rule.cause}.${rule.testId}` as EffectKey,
}))

function applies(cause: Cause, { fasting, ill, medicines }: LabConditions): boolean {
  if (cause === 'food') return fasting === 'no'
  if (cause === 'illness') return ill === 'yes'
  return medicines.includes(cause)
}

/** What may have changed this result. An urgent one gets nothing: no reason may delay the doctor. */
export function effectsOn(
  testId: LabTestId,
  { status, urgent }: { status: LabStatus | null; urgent: boolean },
  conditions: LabConditions,
): Effect[] {
  if (status === null || urgent) return []
  return EFFECTS.filter(
    (rule) =>
      rule.testId === testId && rule.results.includes(status) && applies(rule.cause, conditions),
  )
}

/** The causes that can matter for these tests; the page does not ask about the others. */
export function relevantCauses(entries: LabEntry[]): Set<Cause> {
  const tests = new Set(entries.map(({ testId }) => testId))
  return new Set(EFFECTS.filter(({ testId }) => tests.has(testId)).map(({ cause }) => cause))
}
