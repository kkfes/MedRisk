import type { Sex } from '../api/types'

/**
 * The free screenings of adults in Kazakhstan (FR-20).
 *
 * Source: order of the Minister of Health No. ҚР ДСМ-174/2020 of 30 October 2020, as amended
 * by order No. 75 of 10 July 2026. A person is invited in the calendar year in which they
 * reach one of the ages, whatever the day of the birthday, so the year of birth is enough.
 *
 * After a new amendment change this list, the dates in `RULES` and, if the examinations
 * changed, the texts in `src/i18n/screenings*.ts`.
 */
export type ScreeningId =
  | 'heart'
  | 'stroke'
  | 'breast'
  | 'cervix'
  | 'colon'
  | 'lung'
  | 'hepatitis'

export interface Screening {
  id: ScreeningId
  /** Without it the screening is for women and men. */
  sex?: Sex
  from: number
  /** Without it there is no upper age. */
  to?: number
  every: number
  /** The rules name no ages: once in `every` years, in any year. */
  anyYear?: true
  /** The age alone is not enough: there is a condition in the texts. */
  conditional?: true
}

export const SCREENINGS: Screening[] = [
  { id: 'heart', from: 40, to: 76, every: 2 },
  { id: 'stroke', sex: 'male', from: 50, to: 76, every: 2 },
  { id: 'breast', sex: 'female', from: 40, to: 76, every: 2 },
  { id: 'cervix', sex: 'female', from: 30, to: 74, every: 4 },
  { id: 'colon', from: 50, to: 76, every: 2 },
  { id: 'lung', from: 50, to: 70, every: 2, conditional: true },
  { id: 'hepatitis', from: 18, every: 3, anyYear: true },
]

/** The state of the rules above. The days are `YYYY-MM-DD`. */
export const RULES = {
  amended: '2026-07-10',
  order: '75',
  sourceUpdated: '2026-10-14',
  checked: '2026-12-25',
}

export const ADULT = 18
export const OLDEST = 110

export interface PlannedScreening {
  screening: Screening
  /** The next calendar year of the screening; the current one when it is due now. */
  year: number
  /** The age that the person reaches in that year. */
  age: number
}

export interface ScreeningPlan {
  now: PlannedScreening[]
  anyYear: PlannedScreening[]
  later: PlannedScreening[]
}

/** Whether somebody of this age and sex belongs to the ages of the screening. */
export function covers({ sex, from, to = Infinity }: Screening, person: { sex: Sex; age: number }) {
  return (!sex || sex === person.sex) && person.age >= from && person.age <= to
}

/** The year of birth of an adult from the text of the field, or null. */
export function readBirthYear(text: string, thisYear: number): number | null {
  if (!/^\d{4}$/.test(text.trim())) return null
  const year = Number(text)
  return thisYear - year >= ADULT && thisYear - year <= OLDEST ? year : null
}

export function planScreenings(birthYear: number, sex: Sex, thisYear: number): ScreeningPlan {
  const plan: ScreeningPlan = { now: [], anyYear: [], later: [] }
  const age = thisYear - birthYear
  for (const screening of SCREENINGS) {
    const { from, to = Infinity, every, anyYear } = screening
    if (screening.sex && screening.sex !== sex) continue
    const next = anyYear ? Math.max(age, from) : from + Math.max(0, Math.ceil((age - from) / every)) * every
    if (next > to) continue
    const planned = { screening, age: next, year: birthYear + next }
    if (next > age) plan.later.push(planned)
    else plan[anyYear ? 'anyYear' : 'now'].push(planned)
  }
  plan.later.sort((a, b) => a.year - b.year)
  return plan
}
