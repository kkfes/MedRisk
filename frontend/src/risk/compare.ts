import type { AssessmentInput, AssessmentResult, AssessmentSummary, RiskCategory, RiskTarget } from '../api/types'
import { describeInput, type EnteredValue } from './describeInput'
import { RISK_TARGETS } from './format'
import { change, roundTo } from './trend'

/**
 * The comparison of two assessments. The functions are pure.
 *
 * A difference says that the answers (or the model) changed. It does not say that
 * a treatment helped or that a disease is gone; the pages show that sentence.
 */

interface Estimate {
  percent: number
  category: RiskCategory
}

export interface RiskChange {
  target: RiskTarget
  /** `null` when the record does not have this disease. */
  before: Estimate | null
  after: Estimate | null
  /** In percentage points, `null` when one of the two is missing. */
  difference: number | null
}

type WithRisks = Pick<AssessmentSummary, 'risks'>

function estimate({ risks }: WithRisks, target: RiskTarget): Estimate | null {
  const risk = risks.find((entry) => entry.target === target)
  return risk ? { percent: roundTo(risk.probability * 100, 1), category: risk.category } : null
}

/** The estimates of both records, for every disease that one of them has. */
export function riskChanges(before: WithRisks, after: WithRisks): RiskChange[] {
  return RISK_TARGETS.map((target) => {
    const from = estimate(before, target)
    const to = estimate(after, target)
    return {
      target,
      before: from,
      after: to,
      difference: from && to ? change(from.percent, to.percent) : null,
    }
  }).filter((entry) => entry.before || entry.after)
}

export interface AnswerChange {
  id: EnteredValue['id']
  label: string
  before: string
  after: string
}

/** The answers that differ, in the order of the questionnaire. */
export function answerChanges(before: AssessmentInput, after: AssessmentInput): AnswerChange[] {
  const older = new Map(describeInput(before).map(({ key, value }) => [key, value]))
  return describeInput(after).flatMap(({ id, key, label, value }) => {
    const old = older.get(key)
    // A question that only one of the two questionnaires had says nothing about a change.
    return old === undefined || old === value ? [] : [{ id, label, before: old, after: value }]
  })
}

export interface Driver {
  /** The English name of the service. */
  name: string
  /** The change of the contribution in log-odds: above zero it raised the estimate. */
  difference: number
}

export interface Drivers {
  drivers: Driver[]
  /** Factors that only one of the two records has, because an answer was skipped. */
  unmatched: string[]
}

/** The contributions are rounded to four digits, so a smaller change is no change. */
const SMALLEST_CHANGE = 0.001

/**
 * What moved the estimate of one disease, the largest change first.
 *
 * The models add up the contributions of the answers, so within one model version
 * the change of the estimate is the sum of these differences. Between two versions
 * the contributions are not comparable, and the answer is `null`.
 */
export function driversOf(
  before: AssessmentResult,
  after: AssessmentResult,
  target: RiskTarget,
): Drivers | null {
  if (before.model_version !== after.model_version) return null
  const from = signedContributions(before, target)
  const to = signedContributions(after, target)
  if (from.size === 0 || to.size === 0) return null

  const names = [...new Set([...from.keys(), ...to.keys()])]
  const drivers = names.flatMap((name) => {
    const old = from.get(name)
    const current = to.get(name)
    return old === undefined || current === undefined ? [] : [{ name, difference: current - old }]
  })
  return {
    drivers: drivers
      .filter(({ difference }) => Math.abs(difference) >= SMALLEST_CHANGE)
      .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference)),
    unmatched: names.filter((name) => !from.has(name) || !to.has(name)),
  }
}

function signedContributions({ factors }: AssessmentResult, target: RiskTarget): Map<string, number> {
  return new Map(
    factors
      .filter((factor) => factor.target === target)
      .map(({ name, direction, contribution }) => [
        name,
        direction === 'increases' ? contribution : -contribution,
      ]),
  )
}
