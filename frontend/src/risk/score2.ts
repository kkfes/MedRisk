import type { AssessmentInput, RiskCategory, Sex } from '../api/types'

/**
 * SCORE2 (FR-32): the risk of a heart attack, a stroke or death from a disease of the heart
 * and vessels within ten years, for people of 40 to 69 without diabetes and without such a
 * disease. Published in Eur Heart J 2021;42:2439 (PMC8248998); the names and the source of
 * the numbers follow the paper and the R package RiskScorescvd.
 *
 * It answers another question than our own models, which estimate whether a disease is
 * already there. It is calculated in the browser, because it needs nothing but the answers.
 *
 * SCORE2-OP for people of 70 and more is left out on purpose: our calculation did not give
 * the numbers of the example for smokers in its paper.
 */
export const SCORE2_AGES = { from: 40, to: 69 } as const

/** Fasting glucose from which diabetes has to be ruled out first, mmol/L. */
const GLUCOSE_OF_DIABETES = 7

export type Score2Region = keyof (typeof SCALES)['male']

/** Kazakhstan belongs to the countries of high risk (heartscore.org, protocol of 2023). */
const REGION: Score2Region = 'high'

/** Logarithms of the hazard ratios; `*Age` is the change with every five years of age. */
const COEFFICIENTS: Record<Sex, Record<string, number>> = {
  male: {
    age: 0.3742,
    smoking: 0.6012,
    pressure: 0.2777,
    cholesterol: 0.1458,
    hdl: -0.2698,
    smokingAge: -0.0755,
    pressureAge: -0.0255,
    cholesterolAge: -0.0281,
    hdlAge: 0.0426,
  },
  female: {
    age: 0.4648,
    smoking: 0.7744,
    pressure: 0.3131,
    cholesterol: 0.1002,
    hdl: -0.2606,
    smokingAge: -0.1088,
    pressureAge: -0.0277,
    cholesterolAge: -0.0226,
    hdlAge: 0.0613,
  },
}

const BASELINE_SURVIVAL: Record<Sex, number> = { male: 0.9605, female: 0.9776 }

/** The two numbers that fit the risk to the countries of a region. */
const SCALES = {
  male: {
    low: [-0.5699, 0.7476],
    moderate: [-0.1565, 0.8009],
    high: [0.3207, 0.936],
    very_high: [0.5836, 0.8294],
  },
  female: {
    low: [-0.738, 0.7019],
    moderate: [-0.3143, 0.7701],
    high: [0.571, 0.9369],
    very_high: [0.9412, 0.8329],
  },
} as const

export interface Score2Person {
  age: number
  sex: Sex
  smoker: boolean
  systolic: number
  /** mmol/L */
  cholesterol: number
  /** mmol/L */
  hdl: number
}

/** The risk within ten years, 0 … 1. */
export function score2(person: Score2Person, region: Score2Region = REGION): number {
  const c = COEFFICIENTS[person.sex]
  const age = (person.age - 60) / 5
  const smoking = person.smoker ? 1 : 0
  const pressure = (person.systolic - 120) / 20
  const cholesterol = person.cholesterol - 6
  const hdl = (person.hdl - 1.3) / 0.5
  const sum =
    c.age * age +
    (c.smoking + c.smokingAge * age) * smoking +
    (c.pressure + c.pressureAge * age) * pressure +
    (c.cholesterol + c.cholesterolAge * age) * cholesterol +
    (c.hdl + c.hdlAge * age) * hdl
  const uncalibrated = 1 - BASELINE_SURVIVAL[person.sex] ** Math.exp(sum)
  const [shift, slope] = SCALES[person.sex][region]
  return 1 - Math.exp(-Math.exp(shift + slope * Math.log(-Math.log(1 - uncalibrated))))
}

/** The categories of the European guideline (update of 2025), for the percentage as it is shown. */
export function score2Category(risk: number): RiskCategory {
  const percent = Math.round(risk * 1000) / 10
  if (percent >= 20) return 'very_high'
  if (percent >= 10) return 'high'
  return percent >= 2 ? 'moderate' : 'low'
}

const NEEDED = ['systolic_bp', 'total_cholesterol', 'hdl_cholesterol'] as const

export type TenYearRisk =
  | { status: 'too_young' | 'too_old' | 'diabetes' | 'diabetes_unknown' | 'glucose' }
  | { status: 'missing'; missing: Array<(typeof NEEDED)[number]> }
  | {
      status: 'ready'
      risk: number
      category: RiskCategory
      /** One value alone makes the risk at least high, although the number is lower. */
      raisedByOneValue: boolean
    }

/** The risk for the answers of the questionnaire, or the reason why there is none. */
export function tenYearRisk(input: AssessmentInput): TenYearRisk {
  if (input.age < SCORE2_AGES.from) return { status: 'too_young' }
  if (input.age > SCORE2_AGES.to) return { status: 'too_old' }
  if (input.diagnosed_diabetes === 'yes') return { status: 'diabetes' }
  if (input.diagnosed_diabetes === undefined) return { status: 'diabetes_unknown' }
  if ((input.fasting_glucose ?? 0) >= GLUCOSE_OF_DIABETES) return { status: 'glucose' }

  const { systolic_bp: systolic, total_cholesterol: cholesterol, hdl_cholesterol: hdl } = input
  if (systolic === undefined || cholesterol === undefined || hdl === undefined) {
    return { status: 'missing', missing: NEEDED.filter((key) => input[key] === undefined) }
  }

  const risk = score2({
    age: input.age,
    sex: input.sex,
    smoker: input.smoking_status === 'yes',
    systolic,
    cholesterol,
    hdl,
  })
  const category = score2Category(risk)
  const raisedByOneValue =
    (systolic >= 180 || cholesterol > 8) && (category === 'low' || category === 'moderate')
  return { status: 'ready', risk, category: raisedByOneValue ? 'high' : category, raisedByOneValue }
}
