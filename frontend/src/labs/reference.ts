import type { Sex } from '../api/types'
import type { OtherResult } from './interpret'
import type { Range } from './tests'

/**
 * General ranges of tests that MedRisk only compares and does not explain.
 *
 * A report keeps such a result under the name of the laboratory, so a test is recognised
 * by its name and its unit. The range printed in the report always wins.
 *
 * Sources, opened on 25 December 2026:
 * - ABIM Laboratory Test Reference Ranges (January 2026) for everything not named below;
 * - counts of white cells: Manchester University NHS Foundation Trust, adults from 18;
 * - shares of white cells: ABIM, MedlinePlus (003657) and the Great Russian Encyclopedia
 *   differ, for example 6, 8 and 10 % for monocytes. The widest limits are taken, so that a
 *   value which one of them calls normal is not shown as a deviation. Too few monocytes,
 *   eosinophils, basophils or band cells mean nothing by themselves: no lower limit;
 * - non-HDL cholesterol: NHS; eGFR: National Kidney Foundation, below 60 may mean disease;
 * - the `urgent` limits: Royal College of Pathologists (G158), except low calcium. There G158 has
 *   1.5 mmol/L; University Hospitals of North Midlands asks for an urgent assessment below 1.8,
 *   and the earlier warning is taken.
 *
 * Left out on purpose: tests whose range depends on the method of the laboratory (LDH,
 * lipase, antibodies, coagulation times), on the phase of the cycle or the hour (sex
 * hormones, cortisol), on a treatment (INR), and tumour markers.
 */
export type ReferenceId =
  | 'segmented_pct'
  | 'bands_pct'
  | 'neutrophils_pct'
  | 'lymphocytes_pct'
  | 'monocytes_pct'
  | 'eosinophils_pct'
  | 'basophils_pct'
  | 'neutrophils'
  | 'lymphocytes'
  | 'monocytes'
  | 'eosinophils'
  | 'basophils'
  | 'reticulocytes_pct'
  | 'albumin'
  | 'alp'
  | 'ggt'
  | 'bilirubin_direct'
  | 'amylase'
  | 'non_hdl'
  | 'egfr'
  | 'sodium'
  | 'chloride'
  | 'calcium'
  | 'calcium_ionized'
  | 'magnesium'
  | 'phosphorus'
  | 'transferrin'
  | 'transferrin_saturation'
  | 'vitamin_b12'
  | 'free_t4'
  | 'free_t3'
  | 'parathyroid'
  | 'insulin'
  | 'fibrinogen'

interface ReferenceUnit {
  /** The spelling on the page, and the one of `parse.ts` where it knows the unit. */
  label: string
  /** Multiplied by this, a value is in the unit of the range. */
  factor: number
  /** Other spellings in a report, in small letters without spaces. */
  printed?: RegExp
}

export interface ReferenceTest {
  id: ReferenceId
  /** The names in a report and on the page, in small letters. */
  name: RegExp
  /** The first one is offered when the value is typed in. */
  units: ReferenceUnit[]
  range: Range | Record<Sex, Range>
  /** At or beyond these limits a doctor should see the result the same day. */
  urgent?: Range
}

const MMOL: ReferenceUnit = { label: 'mmol/L', factor: 1 }
const PERCENT: ReferenceUnit = { label: '%', factor: 1 }
const GIGA: ReferenceUnit = { label: '10⁹/L', factor: 1 }
const PER_LITRE: ReferenceUnit = { label: 'U/L', factor: 1 }
const mgDl = (factor: number): ReferenceUnit => ({ label: 'mg/dL', factor })
const pgMl = (factor: number): ReferenceUnit => ({ label: 'pg/mL', factor, printed: /^(?:пг|pg)\/(?:мл|ml)$/ })
const pmolL = (factor: number): ReferenceUnit => ({ label: 'pmol/L', factor, printed: /^(?:пмоль|pmol)\/[лl]$/ })

const NEUTROPHILS = /нейтрофил|neutrophil|(?<!\p{L})neut?(?!\p{L})/u
const LYMPHOCYTES = /лимфоцит|lymphocyte|(?<!\p{L})lymp?h?(?!\p{L})/u
const MONOCYTES = /моноцит|monocyte|(?<!\p{L})mono?(?!\p{L})/u
const EOSINOPHILS = /эозинофил|eosinophil|(?<!\p{L})eos?(?!\p{L})/u
const BASOPHILS = /базофил|basophil|(?<!\p{L})baso?(?!\p{L})/u

/** The first match of name and unit wins. */
export const REFERENCE_TESTS: ReferenceTest[] = [
  { id: 'segmented_pct', name: /сегмент|segment/, units: [PERCENT], range: { low: 40, high: 70 } },
  { id: 'bands_pct', name: /палочкояд|таяқша ядро|(?<!\p{L})bands?(?!\p{L})/u, units: [PERCENT], range: { low: null, high: 5 } },
  { id: 'neutrophils_pct', name: NEUTROPHILS, units: [PERCENT], range: { low: 40, high: 70 } },
  { id: 'lymphocytes_pct', name: LYMPHOCYTES, units: [PERCENT], range: { low: 20, high: 45 } },
  { id: 'monocytes_pct', name: MONOCYTES, units: [PERCENT], range: { low: null, high: 10 } },
  { id: 'eosinophils_pct', name: EOSINOPHILS, units: [PERCENT], range: { low: null, high: 4 } },
  { id: 'basophils_pct', name: BASOPHILS, units: [PERCENT], range: { low: null, high: 1 } },
  // The few young cells of a differential count are no very low total.
  { id: 'neutrophils', name: /^(?!.*(?:палочкояд|таяқша|юны|band)).*(?:нейтрофил|neutrophil|(?<!\p{L})neut?(?!\p{L}))/u, units: [GIGA], range: { low: 1.8, high: 7.5 }, urgent: { low: 0.5, high: null } },
  { id: 'lymphocytes', name: LYMPHOCYTES, units: [GIGA], range: { low: 1, high: 4 } },
  { id: 'monocytes', name: MONOCYTES, units: [GIGA], range: { low: 0.2, high: 1 } },
  { id: 'eosinophils', name: EOSINOPHILS, units: [GIGA], range: { low: null, high: 0.4 } },
  { id: 'basophils', name: BASOPHILS, units: [GIGA], range: { low: null, high: 0.1 } },
  { id: 'reticulocytes_pct', name: /ретикулоцит|reticulocyte/, units: [PERCENT], range: { low: 0.5, high: 1.5 } },
  {
    id: 'albumin',
    name: /альбумин|albumin/,
    units: [{ label: 'g/L', factor: 1 }, { label: 'g/dL', factor: 10 }],
    range: { low: 35, high: 55 },
  },
  { id: 'alp', name: /щелочн\S* фосфатаз|фосфатаза щелочн|сілтілі фосфатаза|alkaline phosphatase|(?<!\p{L})alp(?!\p{L})/u, units: [PER_LITRE], range: { low: 30, high: 120 } },
  {
    id: 'ggt',
    name: /ггт|гамма.?(?:гт|глут)|(?<!\p{L})ggtp?(?!\p{L})|gamma.?glutamyl/u,
    units: [PER_LITRE],
    range: { female: { low: null, high: 40 }, male: { low: null, high: 50 } },
  },
  {
    id: 'bilirubin_direct',
    name: /билирубин\S*[ ,(]*(?:прям|связанн|конъюг)|(?:прям\S*|тікелей) билирубин|direct bilirubin|bilirubin[ ,(]*(?:direct|conjugated)/,
    units: [{ label: 'µmol/L', factor: 1 }, mgDl(17.1)],
    range: { low: null, high: 5.1 },
  },
  { id: 'amylase', name: /амилаза|amylase/, units: [PER_LITRE], range: { low: 25, high: 125 } },
  { id: 'non_hdl', name: /не.?лпвп|тжлп емес|non.?hdl/, units: [MMOL, mgDl(0.02586)], range: { low: null, high: 4 } },
  {
    id: 'egfr',
    name: /скф|клубочков\S* фильтрац|шсж|gfr|glomerular filtration/,
    units: [{ label: 'mL/min/1.73 m²', factor: 1, printed: /^(?:мл|ml)\/(?:мин|min)(?:\/1\.73(?:[мm][2²]?)?)?$/ }],
    range: { low: 60, high: null },
  },
  { id: 'sodium', name: /натрий(?!ур)|sodium/, units: [MMOL], range: { low: 136, high: 145 }, urgent: { low: 120, high: 160 } },
  { id: 'chloride', name: /(?<!\p{L})хлор(?:иды?)?(?!\p{L})|chloride/u, units: [MMOL], range: { low: 98, high: 106 } },
  { id: 'calcium_ionized', name: /кальций\S*[ ,(]*ионизир|(?:ионизир\S*|иондалған) кальций|ioni[sz]ed calcium|calcium[ ,(]*ioni[sz]ed/, units: [MMOL], range: { low: 1.16, high: 1.31 } },
  // Ionised calcium in another unit must not pass for a very low total one.
  { id: 'calcium', name: /^(?!.*(?:ионизир|иондалған|ioni[sz]ed)).*(?:кальций|calcium)/, units: [MMOL, mgDl(0.2495)], range: { low: 2.15, high: 2.55 }, urgent: { low: 1.8, high: 3.5 } },
  { id: 'magnesium', name: /магний|magnesium/, units: [MMOL, mgDl(0.4114)], range: { low: 0.66, high: 1.07 } },
  { id: 'phosphorus', name: /фосфор(?!ил)|фосфаты?(?!\p{L})|phosphorus|phosphate(?!\p{L})/u, units: [MMOL, mgDl(0.3229)], range: { low: 0.97, high: 1.45 } },
  { id: 'transferrin_saturation', name: /насыщен\S* трансферрин|трансферриннің қанығуы|transferrin saturation|saturation of transferrin/, units: [PERCENT], range: { low: 20, high: 50 } },
  { id: 'transferrin', name: /трансферрин|transferrin/, units: [{ label: 'g/L', factor: 1 }, mgDl(0.01)], range: { low: 2, high: 4 } },
  { id: 'vitamin_b12', name: /витамин [вb].?12|[вb]12 дәрумені|vitamin b.?12|цианокобаламин|cobalamin/, units: [pgMl(1), pmolL(1.355)], range: { low: 200, high: 800 } },
  {
    id: 'free_t4',
    name: /[тt]4[ ,(-]*(?:св|free)|(?:св\S*|бос|free) [тt]4|тироксин\S* свободн|свободн\S* тироксин|free thyroxine|(?<!\p{L})ft4(?!\p{L})/u,
    units: [pmolL(1), { label: 'ng/dL', factor: 12.87, printed: /^(?:нг|ng)\/(?:дл|dl)$/ }],
    range: { low: 10.3, high: 23.2 },
  },
  {
    id: 'free_t3',
    name: /[тt]3[ ,(-]*(?:св|free)|(?:св\S*|бос|free) [тt]3|трийодтиронин\S* свободн|свободн\S* трийодтиронин|free triiodothyronine|(?<!\p{L})ft3(?!\p{L})/u,
    units: [pmolL(0.651), pgMl(1)],
    range: { low: 2.3, high: 4.2 },
  },
  { id: 'parathyroid', name: /паратгормон|паратиреоидн|паратирин|parathyroid|(?<!\p{L})pth(?!\p{L})/u, units: [pgMl(1), pmolL(9.43)], range: { low: 10, high: 65 } },
  { id: 'insulin', name: /(?<!\p{L})(?:инсулин|insulin)(?!\p{L})/u, units: [{ label: 'mIU/L', factor: 1 }], range: { low: null, high: 20 } },
  { id: 'fibrinogen', name: /фибриноген|fibrinogen/, units: [{ label: 'g/L', factor: 1 }, mgDl(0.01)], range: { low: 2, high: 4 } },
]

/** The same words, but another test: a part of the cells, a ratio, a value after a load. */
const ANOTHER_TEST =
  /антител|antibod|(?<!\p{L})(?:анти|anti)|индекс|index|соотнош|отношен|(?<!\p{L})ratio|коэфф|незрел|immature|атипич|atypical|реактивн\S* лимф|активир|activated|плазматич|рецептор|receptor|нагрузк|через|после|\d ?(?:ч|h|мин|min)(?!\p{L})|postprandial|панкреатич|pancreatic|глобулин|globulin|креатинин\S*[/-]|гликир|glycated|glycosyl|микроальбумин|microalbumin|пре.?альбумин|pre.?albumin|эритроцитарн|в эритроцит|скорректир|corrected|мазк|секрет|мокрот|ликвор|эякулят|smear|sputum|(?<!\p{L})(?:cd|сd)\s?\d|(?<!\p{L})(?:[tтbв]|nk|нк).?(?:лимф|lymph|клет|cell|helper|хелпер)|проинсулин|proinsulin|cystatin|цистатин|фракци|fraction/u

const small = (text: string) => text.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ')

const unitOf = (test: ReferenceTest, unit: string): ReferenceUnit | undefined => {
  const printed = small(unit).replace(/ /g, '').replace(/,/g, '.')
  return test.units.find((known) => known.label === unit || known.printed?.test(printed))
}

export interface ReferenceMatch {
  test: ReferenceTest
  unit: ReferenceUnit
}

/** The test behind a result of a report, or `null` when the name or the unit is not clear. */
export function findReference({
  name,
  unit,
  sample,
}: Pick<OtherResult, 'name' | 'unit' | 'sample'>): ReferenceMatch | null {
  const words = small(name)
  if (sample !== 'blood' || ANOTHER_TEST.test(words)) return null
  for (const test of REFERENCE_TESTS) {
    const known = test.name.test(words) ? unitOf(test, unit) : undefined
    if (known) return { test, unit: known }
  }
  return null
}
