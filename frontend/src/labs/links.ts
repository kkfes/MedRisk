import type { LabConditions } from '../api/types'
import type { SourceId } from '../sources'
import type { Disease } from './diseases'
import type { LabEntry, LabStatus, OtherResult } from './interpret'
import { factorOf, parseValue } from './interpret'
import { trimesterOf } from './pregnancy'
import { findReference, type ReferenceId } from './reference'
import { filtrationRate, LOW_FILTRATION } from './signs'
import type { LabTestId } from './tests'

/**
 * What several values of one report say together (FR-28).
 *
 * `signs.ts` compares reports of different days; here all values come from one sample. A link
 * is a hint for the talk with a doctor, never a diagnosis. Every rule names the sources that
 * describe the combination. The texts are in `i18n/links.ts`, the choices in frontend/README.md.
 */
export type LinkId =
  | 'cells_low'
  | 'iron_anaemia'
  | 'iron_likely'
  | 'iron_stores'
  | 'inflammation_anaemia'
  | 'small_cells'
  | 'small_cells_alone'
  | 'large_cells'
  | 'kidneys_potassium'
  | 'kidneys_anaemia'
  | 'kidneys_urea'
  | 'kidneys_age'
  | 'urea_bleeding'
  | 'urea_alone'
  | 'liver_bilirubin'
  | 'liver_bile'
  | 'liver_fat'
  | 'alp_alone'
  | 'ast_alone'
  | 'bilirubin_anaemia'
  | 'bilirubin_alone'
  | 'sugar_anaemia'
  | 'sugar_both'
  | 'sugar_apart'
  | 'metabolic'
  | 'thyroid_slow'
  | 'thyroid_slow_early'
  | 'thyroid_fast'
  | 'thyroid_fast_early'
  | 'thyroid_cholesterol'
  | 'inflammation'
  | 'esr_alone'
  | 'calcium_parathyroid'
  | 'calcium_albumin'

export const LINK_SOURCES: Record<LinkId, SourceId[]> = {
  cells_low: ['pancytopenia_review', 'leicester_pancytopenia', 'mayo_neutropenia'],
  iron_anaemia: ['kz_anaemia', 'bsg_iron', 'nhs_anaemia'],
  iron_likely: ['kz_anaemia', 'bsg_iron'],
  iron_stores: ['kz_anaemia', 'bsg_iron'],
  inflammation_anaemia: ['kz_anaemia', 'bsg_iron'],
  small_cells: ['bsg_iron'],
  small_cells_alone: ['bsg_iron', 'who_haemoglobin'],
  large_cells: ['aafp_large_cells'],
  kidneys_potassium: ['kz_ckd', 'aafp_potassium'],
  kidneys_anaemia: ['kz_ckd'],
  kidneys_urea: ['urea_creatinine', 'kz_ckd'],
  kidneys_age: ['kz_ckd', 'kdigo'],
  urea_bleeding: ['urea_creatinine', 'nhs_ulcer'],
  urea_alone: ['urea_creatinine'],
  liver_bilirubin: ['bsg_liver'],
  liver_bile: ['bsg_liver'],
  liver_fat: ['kz_fatty_liver', 'aafp_liver'],
  alp_alone: ['bsg_liver'],
  ast_alone: ['aafp_liver', 'aha_pressure'],
  bilirubin_anaemia: ['bsg_liver'],
  bilirubin_alone: ['bsg_liver', 'nhs_gilbert'],
  sugar_anaemia: ['ada'],
  sugar_both: ['ada', 'kz_t2d', 'nhs_high_sugar'],
  sugar_apart: ['ada'],
  metabolic: ['msd_metabolic'],
  thyroid_slow: ['kz_hypothyroidism'],
  thyroid_slow_early: ['nice_thyroid', 'kz_hypothyroidism'],
  thyroid_fast: ['kz_thyrotoxicosis'],
  thyroid_fast_early: ['nice_thyroid', 'kz_thyrotoxicosis'],
  thyroid_cholesterol: ['kz_hypothyroidism'],
  inflammation: ['aafp_white_cells', 'statpearls_crp'],
  esr_alone: ['esr_crp', 'statpearls_esr'],
  calcium_parathyroid: ['nice_parathyroid'],
  calcium_albumin: ['statpearls_calcium'],
}

/** A value a link rests on; `calculated` is a filtration rate worked out from creatinine. */
export interface LinkValue {
  test: LabTestId | ReferenceId
  /** As in the report, may begin with "<" or ">". */
  value: string
  unit: string
  status: LabStatus | null
  calculated?: boolean
}

export interface LabLink {
  id: LinkId
  values: LinkValue[]
  /** One of the values is so far out that a doctor should see it the same day. */
  urgent: boolean
}

/** The parts of a row of the lab page that the rules need. */
export type LinkEntry = LabEntry & {
  status: LabStatus | null
  urgent: boolean
  diabetesRange: boolean
}

export interface LinkOther {
  result: OtherResult
  status: LabStatus | null
  urgent?: boolean
}

export interface LinkPerson {
  sex: 'female' | 'male' | ''
  /** In full years on the day of the sample. */
  age: number | null
}

type Known = LinkValue & { urgent: boolean; diabetesRange: boolean }

/**
 * Combinations that only say what a person with this disease already knows, or call it new
 * (FR-29). The cards of the single values speak about the known disease instead.
 */
const KNOWN_ALREADY: Partial<Record<Disease, readonly LinkId[]>> = {
  diabetes: ['sugar_both', 'sugar_apart', 'metabolic'],
  kidneys: ['kidneys_urea', 'kidneys_age'],
  thyroid: ['thyroid_slow', 'thyroid_slow_early', 'thyroid_fast', 'thyroid_fast_early'],
}

const ADULT = 18
const EGFR_UNIT = 'mL/min/1.73 m²'

export function findLinks(
  entries: LinkEntry[],
  others: LinkOther[],
  { sex, age }: LinkPerson,
  { fasting, medicines, pregnancy }: LabConditions,
  diseases: readonly Disease[] = [],
): LabLink[] {
  // The general ranges and the rules are for adults.
  if (age !== null && age < ADULT) return []
  // The sources describe people who are not pregnant, and the formula for eGFR does not hold.
  if (trimesterOf(pregnancy)) return []

  const known = new Map<LinkValue['test'], Known>()
  for (const { result, status, urgent = false } of others) {
    const id = findReference(result)?.test.id
    if (!id || !status || known.has(id)) continue
    known.set(id, { test: id, value: result.value, unit: result.unit, status, urgent, diabetesRange: false })
  }
  for (const { testId, value, unit, status, urgent, diabetesRange } of entries) {
    if (!status) continue
    // After a meal both values are often raised in healthy people.
    if (fasting === 'no' && (testId === 'triglycerides' || (testId === 'glucose' && !diabetesRange))) continue
    known.set(testId, { test: testId, value, unit, status, urgent, diabetesRange })
  }
  // Biotin lowers TSH and raises free T4 in the test tube, exactly like an overactive thyroid.
  if (medicines.includes('biotin')) (['tsh', 'free_t4', 'free_t3'] as const).forEach((id) => known.delete(id))

  const creatinine = entries.find(({ testId }) => testId === 'creatinine')
  const amount = creatinine ? parseValue(creatinine.value) : null
  if (!known.has('egfr') && creatinine && known.has('creatinine') && amount !== null && sex && age !== null) {
    const rate = Math.round(filtrationRate(amount * factorOf(creatinine), age, sex))
    known.set('egfr', {
      test: 'egfr',
      value: String(rate),
      unit: EGFR_UNIT,
      status: rate < LOW_FILTRATION ? 'low' : 'normal',
      calculated: true,
      urgent: false,
      diabetesRange: false,
    })
  }

  const is = (id: LinkValue['test'], ...statuses: LabStatus[]) => {
    const status = known.get(id)?.status
    return status !== undefined && status !== null && statuses.includes(status)
  }
  const low = (id: LinkValue['test']) => is(id, 'low')
  const high = (id: LinkValue['test']) => is(id, 'high')
  const normal = (id: LinkValue['test']) => is(id, 'normal')

  const links: LabLink[] = []
  /** `also` are shown only when they are outside their range too. */
  const add = (id: LinkId, tests: Array<LinkValue['test']>, also: Array<LinkValue['test']> = []) => {
    const found = [...tests, ...also.filter((test) => low(test) || high(test))].flatMap((test) => {
      const value = known.get(test)
      return value ? [value] : []
    })
    links.push({
      id,
      values: found.map(({ test, value, unit, status, calculated }) => ({ test, value, unit, status, calculated })),
      urgent: found.some(({ urgent }) => urgent),
    })
  }

  /* Blood: one card, the most telling combination. */
  const anaemia = low('hemoglobin')
  const lowLines = (['hemoglobin', 'leukocytes', 'platelets'] as const).filter(low)
  const smallCells = (['mcv', 'mch'] as const).filter(low)
  const largeCells = high('mcv') && (anaemia || low('vitamin_b12'))
  // Without ferritin, or with one that an inflammation may have raised, iron stays open.
  const iron = ['iron', 'transferrin_saturation'] as const
  let bloodExplained = true
  if (lowLines.length > 1) add('cells_low', lowLines, ['mcv', 'vitamin_b12', 'ferritin'])
  else if (anaemia && low('ferritin')) add('iron_anaemia', ['hemoglobin', 'ferritin'], [...smallCells, ...iron])
  else if (largeCells) add('large_cells', ['mcv'], ['hemoglobin', 'vitamin_b12', 'tsh'])
  else if (anaemia && is('ferritin', 'normal', 'high') && high('crp'))
    add('inflammation_anaemia', ['hemoglobin', 'crp', 'ferritin'], [...smallCells, ...iron])
  else if (low('ferritin') && normal('hemoglobin')) add('iron_stores', ['ferritin', 'hemoglobin'], [...smallCells, ...iron])
  else if (smallCells.length > 0 && is('ferritin', 'normal', 'high') && !high('crp') && !iron.some(low)) {
    // With a normal haemoglobin the person should read that there is no anaemia.
    if (normal('hemoglobin')) add('small_cells_alone', [...smallCells, 'ferritin', 'hemoglobin'])
    else add('small_cells', [...smallCells, 'ferritin'], ['hemoglobin'])
  } else if (anaemia && smallCells.length > 0 && !known.has('ferritin'))
    add('iron_likely', ['hemoglobin', ...smallCells], iron.filter(low))
  else bloodExplained = false

  /* Kidneys: one card as well. */
  const slowKidneys = high('creatinine') || low('egfr')
  const kidneyValues = (['creatinine', 'egfr'] as const).filter((id) => known.has(id))
  if (slowKidneys && high('potassium')) add('kidneys_potassium', [...kidneyValues, 'potassium'], ['urea'])
  else if (slowKidneys && anaemia && !bloodExplained) add('kidneys_anaemia', [...kidneyValues, 'hemoglobin'], ['urea'])
  else if (slowKidneys && high('urea')) add('kidneys_urea', [...kidneyValues, 'urea'])
  else if (normal('creatinine') && low('egfr')) add('kidneys_age', kidneyValues)
  else if (high('urea') && normal('creatinine')) {
    if (anaemia) add('urea_bleeding', ['urea', 'creatinine', 'hemoglobin'])
    else add('urea_alone', ['urea', 'creatinine'])
  }

  /* Liver and bile */
  const enzymes = (['alt', 'ast'] as const).filter(high)
  const lipidsOrSugar = (['triglycerides', 'glucose', 'hba1c'] as const).filter(high)
  const calmEnzymes = !enzymes.length && !high('alp') && !high('ggt')
  if (enzymes.length > 0 && high('bilirubin')) add('liver_bilirubin', [...enzymes, 'bilirubin'], ['alp', 'ggt', 'albumin'])
  else if (high('alp') && high('ggt')) add('liver_bile', ['alp', 'ggt'], ['alt', 'ast', 'bilirubin'])
  else if (high('alt') && lipidsOrSugar.length > 0) add('liver_fat', ['alt', ...lipidsOrSugar], ['ast', 'ggt'])
  else if (high('ast') && normal('alt')) add('ast_alone', ['ast', 'alt'])
  if (high('alp') && normal('ggt')) add('alp_alone', ['alp', 'ggt'], ['vitamin_d', 'calcium'])
  if (high('bilirubin') && calmEnzymes) {
    if (anaemia) add('bilirubin_anaemia', ['bilirubin', 'hemoglobin'], ['reticulocytes_pct'])
    else if (normal('alt') && normal('hemoglobin')) add('bilirubin_alone', ['bilirubin', 'alt', 'hemoglobin'])
  }

  /* Sugar and fats */
  const [glucose, hba1c] = [known.get('glucose'), known.get('hba1c')]
  if (hba1c && anaemia) add('sugar_anaemia', ['hba1c', 'hemoglobin'], ['glucose'])
  else if (glucose && hba1c && glucose.diabetesRange !== hba1c.diabetesRange) add('sugar_apart', ['glucose', 'hba1c'])
  else if (glucose?.diabetesRange && hba1c?.diabetesRange) add('sugar_both', ['glucose', 'hba1c'])
  const metabolic = [
    ...(high('triglycerides') ? (['triglycerides'] as const) : []),
    ...(low('hdl') ? (['hdl'] as const) : []),
    ...(high('glucose') ? (['glucose'] as const) : []),
  ]
  if (metabolic.length > 1) add('metabolic', metabolic)

  /* Thyroid */
  if (high('tsh') && low('free_t4')) add('thyroid_slow', ['tsh', 'free_t4'], ['total_cholesterol', 'ldl'])
  else if (high('tsh') && normal('free_t4')) add('thyroid_slow_early', ['tsh', 'free_t4'], ['total_cholesterol', 'ldl'])
  else if (high('tsh') && (high('ldl') || high('total_cholesterol')))
    add('thyroid_cholesterol', ['tsh'], ['total_cholesterol', 'ldl'])
  else if (low('tsh') && (high('free_t4') || high('free_t3'))) add('thyroid_fast', ['tsh'], ['free_t4', 'free_t3'])
  else if (low('tsh') && normal('free_t4') && normal('free_t3'))
    add('thyroid_fast_early', ['tsh', 'free_t4', 'free_t3'])

  /* Inflammation */
  if (high('crp') && high('leukocytes')) add('inflammation', ['crp', 'leukocytes'], ['neutrophils', 'esr'])
  else if (high('esr') && normal('crp')) add('esr_alone', ['esr', 'crp'], ['hemoglobin'])

  /* Calcium */
  if (high('calcium') && is('parathyroid', 'normal', 'high')) add('calcium_parathyroid', ['calcium', 'parathyroid'])
  // The free calcium is the part that counts: a low one is no matter of the protein.
  else if (low('calcium') && low('albumin') && !low('calcium_ionized')) add('calcium_albumin', ['calcium', 'albumin'])

  const knownAlready = diseases.flatMap((disease) => KNOWN_ALREADY[disease] ?? [])
  return links.filter(({ id }) => !knownAlready.includes(id)).sort((a, b) => Number(b.urgent) - Number(a.urgent))
}
