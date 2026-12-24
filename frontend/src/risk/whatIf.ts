import type { AssessmentInput, SmokingStatus, WhatIfAnswer, WhatIfChange } from '../api/types'

/** The limits of the controls of the block "What if" (FR-18). The functions are pure. */

export interface SliderRange {
  min: number
  max: number
}

export const WEIGHT_STEP = 0.5
export const PRESSURE_STEP = 1

/** The body mass index below which underweight begins (WHO). */
const LOWEST_HEALTHY_BMI = 18.5
const WEIGHT_ABOVE = 30
/** The highest weight and the usual pressures of the questionnaire. */
const HIGHEST_WEIGHT = 250
const USUAL_PRESSURE: SliderRange = { min: 100, max: 180 }

/**
 * The model gives a lower estimate for every lost kilogram, so the scale itself has to
 * stop before underweight. A person who is underweight already can only go up.
 */
export function weightRange({
  weight_kg,
  height_cm,
}: Pick<AssessmentInput, 'weight_kg' | 'height_cm'>): SliderRange {
  const lowestHealthy = Math.ceil(LOWEST_HEALTHY_BMI * (height_cm / 100) ** 2)
  return {
    min: Math.min(weight_kg, lowestHealthy),
    // A whole number of steps above the reported weight, so that it is on the scale.
    max: Math.max(weight_kg, Math.min(HIGHEST_WEIGHT, weight_kg + WEIGHT_ABOVE)),
  }
}

export function pressureRange(reported: number): SliderRange {
  return {
    min: Math.min(reported, USUAL_PRESSURE.min),
    max: Math.max(reported, USUAL_PRESSURE.max),
  }
}

/** Who has ever smoked cannot become a person who never did. */
export function smokingOptions(reported: SmokingStatus): SmokingStatus[] {
  return reported === 'no' ? ['no', 'yes'] : ['yes', 'former']
}

/** Only the answers that differ from the report. */
export function activeChange(input: AssessmentInput, picked: WhatIfChange): WhatIfChange {
  return Object.fromEntries(
    Object.entries(picked).filter(([name, value]) => value !== input[name as WhatIfAnswer]),
  )
}
