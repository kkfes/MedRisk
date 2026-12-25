import type { LabReport, Sex } from '../api/types'
import { ageOn } from '../questionnaire/prefill'
import { buildSeries, exactPoints, hasMixedSex, isPregnant, toLabState } from './history'
import { factorOf, GLUCOSE_AFTER_FOOD, interpret, parseValue } from './interpret'
import { labTest, type LabTestId } from './tests'

/**
 * Changes between saved reports that can be a sign of a chronic disease (FR-20).
 *
 * One value outside its range says little: it can be a cold, a meal or a mistake. These
 * rules look for what one report cannot show, a value that stays outside or moves more
 * than chance. A sign is a reason to see a doctor, never a diagnosis. Every rule is
 * taken from a guideline in `SIGN_SOURCES`; frontend/README.md explains the choices.
 */
export type SignId =
  | 'kidneys_lasting'
  | 'kidneys_fall'
  | 'kidneys_check'
  | 'diabetes'
  | 'prediabetes'
  | 'cholesterol'
  | 'thyroid_slow'
  | 'thyroid_fast'
  | 'liver'
  | 'anaemia'

export type SignTopic = 'kidneys' | 'sugar' | 'cholesterol' | 'thyroid' | 'liver' | 'blood'

/** A value that a sign rests on. `egfr` is the filtration rate of the kidneys. */
export interface SignValue {
  test: LabTestId | 'egfr'
  takenOn: string
  value: number
  unit: string
  /** "<" or ">" when the report gives only a limit. */
  bound?: '<' | '>'
  /** A filtration rate that MedRisk calculated from creatinine. */
  calculated?: boolean
}

export interface LabSign {
  id: SignId
  topic: SignTopic
  /** The oldest first. */
  values: SignValue[]
  /** The newest value of the sign is so far out that it should not wait. */
  urgent: boolean
}

export interface LabSigns {
  signs: LabSign[]
  /** The topics with values of at least two days, so that a comparison was possible. */
  compared: SignTopic[]
  /** Creatinine is there, but the filtration rate needs the age or the sex as well. */
  missing: 'birth_date' | 'sex' | null
}

export const LOW_FILTRATION = 60 // KDIGO 2024: chronic when it lasts for 3 months
const NORMAL_FILTRATION = 90 // KDIGO 2024, category G1
const FILTRATION_FALL = 0.2 // KDIGO 2024: a larger change is more than chance
const LASTING_MONTHS = 3 // KDIGO 2024 and NICE NG145
const DIABETES = { hba1c: 6.5, glucose: 7 } // ADA 2026
const PREDIABETES = { hba1c: 5.7, glucose: 5.6 } // ADA 2026
const VERY_HIGH_LDL = 4.9 // AHA/ACC 2018
const VERY_LOW_TSH = 0.1 // NICE NG145
const ADULT = 18

export const EGFR_UNIT = 'mL/min/1.73 m²'

export const SIGN_SOURCES = {
  kdigo: 'https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf',
  kz_kidneys:
    'https://diseases.medelement.com/disease/%D1%85%D1%80%D0%BE%D0%BD%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B0%D1%8F-%D0%B1%D0%BE%D0%BB%D0%B5%D0%B7%D0%BD%D1%8C-%D0%BF%D0%BE%D1%87%D0%B5%D0%BA-%D1%83-%D0%B2%D0%B7%D1%80%D0%BE%D1%81%D0%BB%D1%8B%D1%85-%D0%BA%D0%BF-%D1%80%D0%BA-2023/17777',
  ada: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183',
  kz_diabetes:
    'https://diseases.medelement.com/disease/%D1%81%D0%B0%D1%85%D0%B0%D1%80%D0%BD%D1%8B%D0%B9-%D0%B4%D0%B8%D0%B0%D0%B1%D0%B5%D1%82-2-%D1%82%D0%B8%D0%BF%D0%B0-%D0%BA%D0%BF-%D1%80%D0%BA-2022/17275',
  aha_cholesterol: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403606',
  nice_cholesterol: 'https://www.nice.org.uk/guidance/CG71/chapter/1-Guidance',
  nice_thyroid: 'https://www.nice.org.uk/guidance/NG145/chapter/Recommendations',
  bsg_liver: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5754852',
  bsg_iron: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8515119/',
} as const

export const SOURCES_OF: Record<SignId, Array<keyof typeof SIGN_SOURCES>> = {
  kidneys_lasting: ['kdigo', 'kz_kidneys'],
  kidneys_fall: ['kdigo'],
  kidneys_check: ['kdigo', 'kz_kidneys'],
  diabetes: ['ada', 'kz_diabetes'],
  prediabetes: ['ada'],
  cholesterol: ['aha_cholesterol', 'nice_cholesterol'],
  thyroid_slow: ['nice_thyroid'],
  thyroid_fast: ['nice_thyroid'],
  liver: ['bsg_liver'],
  anaemia: ['bsg_iron'],
}

/** Whole months between two days, so that 10 January to 9 April is not yet three. */
export function monthsBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split('-').map(Number)
  const [y2, m2, d2] = to.split('-').map(Number)
  return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0)
}

/** eGFR from creatinine in µmol/L: CKD-EPI 2021, for adults (as in ml/pipeline/nhanes.py). */
export function filtrationRate(creatinine: number, age: number, sex: Sex): number {
  const [kappa, alpha, factor] = sex === 'female' ? [0.7, -0.241, 1.012] : [0.9, -0.302, 1]
  const ratio = creatinine / 88.4 / kappa
  return 142 * Math.min(ratio, 1) ** alpha * Math.max(ratio, 1) ** -1.2 * 0.9938 ** age * factor
}

interface Measured {
  shown: SignValue
  /** In the first unit of the test, the unit of the limits above. */
  standard: number
  /** The value lies above or below the range of its own report. */
  status: 'low' | 'normal' | 'high' | null
  urgent: boolean
}

/** Two reports of one day can hold the same sample: only the last value of a day counts. */
function perDay(values: Measured[]): Measured[] {
  return [...new Map(values.map((value) => [value.shown.takenOn, value])).values()]
}

/** The newest values without a break that fit the condition. */
function latestRun(values: Measured[], fits: (value: Measured) => boolean): Measured[] {
  let start = values.length
  while (start > 0 && fits(values[start - 1])) start -= 1
  return values.slice(start)
}

function lasts(run: Measured[]): boolean {
  if (run.length < 2) return false
  return monthsBetween(run[0].shown.takenOn, run[run.length - 1].shown.takenOn) >= LASTING_MONTHS
}

/**
 * A value in the unit of the limits. The guidelines round after a conversion: 126 mg/dL is
 * 7.0 mmol/L there and not 6.99.
 */
function inFirstUnit(testId: LabTestId, value: string, unit: string): number {
  const standard = Number(value) * factorOf({ testId, value, unit })
  return unit === labTest(testId).units[0].label ? standard : Math.round(standard * 10) / 10
}

const EGFR_NAME = /скф|шсж|ckd-?epi|e?gfr|клубочков/i

/** The rate that the laboratory printed, for example "95" or ">60". */
function printedRate(report: LabReport): Measured | null {
  for (const { name, value, sample, unit } of report.others) {
    if (sample !== 'blood' || !EGFR_NAME.test(name) || !/1[.,]73/.test(`${unit} ${name}`)) continue
    const [, sign, number] = value.match(/^([<>≤≥]?)=?(.*)$/) as RegExpMatchArray
    const rate = parseValue(number)
    if (rate === null) continue
    const bound = /[<≤]/.test(sign) ? '<' : sign ? '>' : undefined
    // "<90" and ">30" do not say on which side of 60 the rate lies.
    if (bound === '<' && rate > LOW_FILTRATION) continue
    if (bound === '>' && rate < LOW_FILTRATION) continue
    return {
      shown: { test: 'egfr', takenOn: report.taken_on, value: rate, unit: EGFR_UNIT, bound },
      standard: rate,
      status: null,
      urgent: false,
    }
  }
  return null
}

export function findSigns(reports: LabReport[], birthDate: string | null): LabSigns {
  // Values of two people must not be read as a change of one.
  if (hasMixedSex(reports)) return { signs: [], compared: [], missing: null }

  // Every rule is meant for people who are not pregnant (FR-29).
  const ordered = reports.filter((report) => !isPregnant(report)).sort(
    (a, b) => a.taken_on.localeCompare(b.taken_on) || a.created_at.localeCompare(b.created_at),
  )
  const sex = ordered.find((report) => report.sex)?.sex ?? null
  const series = buildSeries(ordered)
  const urgentIn = new Set(
    ordered.flatMap((report) =>
      toLabState(report)
        .entries.filter((entry) => interpret(entry, report.sex ?? sex ?? '').urgent)
        .map((entry) => `${report.id}|${entry.testId}`),
    ),
  )

  const valuesOf = (id: LabTestId): Measured[] => {
    const found = series.find(({ testId }) => testId === id)
    if (!found) return []
    return perDay(
      exactPoints(found).map(({ reportId, takenOn, value, printed, status }) => ({
        shown: { test: id, takenOn, value, unit: found.unit },
        standard: inFirstUnit(id, printed.value, printed.unit),
        status,
        urgent: urgentIn.has(`${reportId}|${id}`),
      })),
    )
  }

  let missing: LabSigns['missing'] = null
  const rates = perDay(
    ordered.flatMap((report): Measured[] => {
      const printed = printedRate(report)
      const entry = toLabState(report).entries.find(({ testId }) => testId === 'creatinine')
      const creatinine = entry ? parseValue(entry.value) : null
      const urgent = urgentIn.has(`${report.id}|creatinine`)
      if (printed) return [{ ...printed, urgent }]
      if (!entry || creatinine === null) return []
      if (!sex || !birthDate) {
        missing = sex ? 'birth_date' : 'sex'
        return []
      }
      const [year, month, day] = report.taken_on.split('-').map(Number)
      const age = ageOn(birthDate, new Date(year, month - 1, day))
      if (age < ADULT) return []
      const rate = Math.round(filtrationRate(creatinine * factorOf(entry), age, sex))
      return [
        {
          shown: { test: 'egfr', takenOn: report.taken_on, value: rate, unit: EGFR_UNIT, calculated: true },
          standard: rate,
          status: null,
          urgent,
        },
      ]
    }),
  )

  const signs: LabSign[] = []
  const add = (id: SignId, topic: SignTopic, values: Measured[]) =>
    signs.push({
      id,
      topic,
      values: values.map(({ shown }) => shown),
      // Of every test the newest value counts, not one from years ago.
      urgent: values.some(
        ({ urgent, shown }) =>
          urgent &&
          !values.some(
            ({ shown: other }) => other.test === shown.test && other.takenOn > shown.takenOn,
          ),
      ),
    })

  /* Kidneys: one card, the strongest finding. */
  const low = latestRun(rates, ({ shown, standard }) => shown.bound === '<' || standard < LOW_FILTRATION)
  const [before, last] = rates.slice(-2)
  if (lasts(low)) {
    add('kidneys_lasting', 'kidneys', low)
  } else if (
    last &&
    !before.shown.bound &&
    !last.shown.bound &&
    // A formula of the laboratory and ours can differ without any change in the kidneys.
    before.shown.calculated === last.shown.calculated &&
    last.standard < NORMAL_FILTRATION &&
    last.standard < before.standard * (1 - FILTRATION_FALL)
  ) {
    add('kidneys_fall', 'kidneys', [before, last])
  } else if (low.length > 0) {
    add('kidneys_check', 'kidneys', low)
  }

  /* Sugar: two results, of one test on two days or of two tests. */
  const eaten = new Set(
    ordered.filter(({ conditions }) => conditions?.fasting === 'no').map(({ taken_on }) => taken_on),
  )
  const sugar = {
    hba1c: valuesOf('hba1c'),
    // After a meal the limits below do not apply: only a value above the higher limit counts.
    glucose: valuesOf('glucose').filter(
      ({ shown, standard }) => !eaten.has(shown.takenOn) || standard >= GLUCOSE_AFTER_FOOD,
    ),
  }
  const sugarRun = (limits: typeof DIABETES) =>
    (['hba1c', 'glucose'] as const)
      .flatMap((id) => latestRun(sugar[id], ({ standard }) => standard >= limits[id]))
      .sort((a, b) => a.shown.takenOn.localeCompare(b.shown.takenOn))
  const [diabetes, prediabetes] = [sugarRun(DIABETES), sugarRun(PREDIABETES)]
  if (diabetes.length > 1) add('diabetes', 'sugar', diabetes)
  else if (prediabetes.length > 1) add('prediabetes', 'sugar', prediabetes)

  const ldl = valuesOf('ldl')
  const highLdl = latestRun(ldl, ({ standard }) => standard >= VERY_HIGH_LDL)
  if (highLdl.length > 1) add('cholesterol', 'cholesterol', highLdl)

  const tsh = valuesOf('tsh')
  const highTsh = latestRun(tsh, ({ status }) => status === 'high')
  const lowTsh = latestRun(tsh, ({ standard }) => standard < VERY_LOW_TSH)
  if (lasts(highTsh)) add('thyroid_slow', 'thyroid', highTsh)
  if (lasts(lowTsh)) add('thyroid_fast', 'thyroid', lowTsh)

  const enzymes = (['alt', 'ast'] as const).map(valuesOf)
  const highEnzymes = enzymes
    .map((values) => latestRun(values, ({ status }) => status === 'high'))
    .filter((run) => run.length > 1)
  if (highEnzymes.length > 0) add('liver', 'liver', highEnzymes.flat())

  const hemoglobin = valuesOf('hemoglobin')
  const lowHemoglobin = latestRun(hemoglobin, ({ status }) => status === 'low')
  if (lowHemoglobin.length > 1) add('anaemia', 'blood', lowHemoglobin)

  const several = (...lists: Measured[][]) => lists.some((list) => list.length > 1)
  const compared: Array<[SignTopic, boolean]> = [
    ['kidneys', several(rates)],
    ['sugar', several(sugar.hba1c, sugar.glucose)],
    ['cholesterol', several(ldl)],
    ['thyroid', several(tsh)],
    ['liver', several(...enzymes)],
    // Without a range nothing can be said about haemoglobin.
    ['blood', several(hemoglobin.filter(({ status }) => status))],
  ]
  return {
    signs: signs.sort((a, b) => Number(b.urgent) - Number(a.urgent)),
    compared: compared.flatMap(([topic, done]) => (done ? [topic] : [])),
    missing,
  }
}
