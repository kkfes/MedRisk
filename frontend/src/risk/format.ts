import type { AssessmentInput, RiskCategory, RiskEstimate, RiskTarget } from '../api/types'
import { formatNumber, t, type TranslationKey } from '../i18n'

/**
 * The formatting of the risk result (FR-03, FR-04).
 *
 * The rules of the design system (DIP-19) are applied here: a risk level is
 * always a symbol **and** a text label, and the direction of a factor is a word
 * and a symbol — never a colour alone.
 */

/** The symbol of every risk level (design-system.md §2.3). */
export const RISK_SYMBOLS: Record<RiskCategory, string> = {
  low: '●',
  moderate: '◆',
  high: '▲',
  very_high: '■',
}

/** The modifier of the badge class of every risk level. */
export const RISK_BADGE_CLASSES: Record<RiskCategory, string> = {
  low: 'risk-badge--low',
  moderate: 'risk-badge--moderate',
  high: 'risk-badge--high',
  very_high: 'risk-badge--very-high',
}

/** The text label of every risk level (design-system.md §2.3). */
export const RISK_CATEGORY_LABELS: Record<RiskCategory, TranslationKey> = {
  low: 'risk_category.low',
  moderate: 'risk_category.moderate',
  high: 'risk_category.high',
  very_high: 'risk_category.very_high',
}

/** The symbol of the direction of a factor. */
export const DIRECTION_SYMBOLS = {
  increases: '▲',
  decreases: '▼',
} as const

/** The risk targets in the order in which the results are displayed. */
export const RISK_TARGETS: RiskTarget[] = ['cvd', 't2d', 'ckd', 'fld']

/** The estimates above the middle of the survey, the most noticeable first. */
export function raisedTargets(risks: Array<{ target: RiskTarget; category: RiskCategory }>): RiskTarget[] {
  return (['very_high', 'high'] as const).flatMap((level) =>
    RISK_TARGETS.filter((target) =>
      risks.some((risk) => risk.target === target && risk.category === level),
    ),
  )
}

/** Below this age the kidney model was hardly better than chance (test AUC 0.59). */
const KIDNEY_MODEL_AGE = 40

/** An estimate that is not shown. The service has the same rule for its letters and its advice. */
export function isWithheld(target: RiskTarget, { age }: Pick<AssessmentInput, 'age'>): boolean {
  return target === 'ckd' && age < KIDNEY_MODEL_AGE
}

interface Estimated {
  input: Pick<AssessmentInput, 'age'>
  risks: Array<{ target: RiskTarget }>
  factors?: Array<{ target?: RiskTarget }>
}

/** The record without the estimates that are not shown, also for a record of an older version. */
export function withoutWithheld<T extends Estimated>(record: T): T {
  const isShown = ({ target }: { target?: RiskTarget }) =>
    target === undefined || !isWithheld(target, record.input)
  return {
    ...record,
    risks: record.risks.filter(isShown),
    ...(record.factors ? { factors: record.factors.filter(isShown) } : {}),
  }
}

/** Weight in kilograms by the square of the height in metres. */
export function bodyMassIndex({
  weight_kg,
  height_cm,
}: Pick<AssessmentInput, 'weight_kg' | 'height_cm'>): number {
  return weight_kg / (height_cm / 100) ** 2
}

/** The title of a risk target. */
export function riskTargetTitle(target: RiskTarget): string {
  return t(`risk.${target}`)
}

/** Formats a probability of 0…1 as a percentage with one decimal-free integer. */
export function formatProbability(probability: number): string {
  const percent = probability * 100
  const rounded = Math.round(percent * 10) / 10
  return `${formatNumber(rounded)} %`
}

/**
 * The share of a contribution in the largest contribution of the same result,
 * as a whole number between 0 and 100.
 */
export function shareOfLargest(contribution: number, largest: number): number {
  if (largest <= 0) {
    return 0
  }
  return Math.round((contribution / largest) * 100)
}

/**
 * Sorts the factors by their contribution, the largest first (FR-04).
 * The copy is sorted, the array of the API stays untouched.
 */
export function sortFactorsByContribution<T extends { contribution: number }>(factors: T[]): T[] {
  return [...factors].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
}

/** The largest absolute contribution of a list of factors. */
export function largestContribution(factors: Array<{ contribution: number }>): number {
  return factors.reduce((max, factor) => Math.max(max, Math.abs(factor.contribution)), 0)
}

/** Finds the estimate of a risk target. */
export function estimateFor(
  risks: RiskEstimate[],
  target: RiskTarget,
): RiskEstimate | undefined {
  return risks.find((risk) => risk.target === target)
}
