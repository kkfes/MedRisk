import { getLocale, t } from '../i18n'
import type { AssessmentSummary, RiskTarget } from '../api/types'
import { RISK_TARGETS, riskTargetTitle } from './format'

/**
 * The data of the trend chart (FR-07).
 *
 * The functions here are pure: they prepare the points of the chart from the
 * list of the assessments and can therefore be tested without a browser.
 */

/** One point of the trend: one assessment with its date and its risks. */
export interface TrendPoint {
  id: string
  /** The date of the assessment, as `YYYY-MM-DD`. */
  date: string
  /** The label of the point on the axis. */
  label: string
  /** The probability of each risk, or `null` if the risk is not in the record. */
  values: Record<RiskTarget, number | null>
}

function probabilityOf(
  assessment: AssessmentSummary,
  target: RiskTarget,
): number | null {
  const risk = assessment.risks.find((entry) => entry.target === target)
  return risk ? risk.probability : null
}

/** The date as `YYYY-MM-DD` in English, which is unambiguous, and `DD.MM.YYYY` in Russian. */
export function formatDate(isoDate: string): string {
  const date = isoDate.slice(0, 10)
  return getLocale() === 'ru' ? date.split('-').reverse().join('.') : date
}

/**
 * The points of the trend, the oldest assessment first.
 *
 * The API returns the assessments with the newest first (FR-06); a trend chart
 * needs them the other way round.
 */
export function buildTrendPoints(assessments: AssessmentSummary[]): TrendPoint[] {
  return [...assessments]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((assessment) => ({
      id: assessment.id,
      date: assessment.created_at.slice(0, 10),
      label: formatDate(assessment.created_at),
      values: {
        cvd: probabilityOf(assessment, 'cvd'),
        t2d: probabilityOf(assessment, 't2d'),
        ckd: probabilityOf(assessment, 'ckd'),
        fld: probabilityOf(assessment, 'fld'),
      },
    }))
}

/** The largest probability of the chart, in percent, rounded up to a step of 10. */
export function chartMaxPercent(points: TrendPoint[]): number {
  const largest = points.reduce((max, point) => {
    const values = Object.values(point.values).filter((value): value is number => value !== null)
    return Math.max(max, ...values)
  }, 0)
  const percent = Math.ceil(largest * 100 / 10) * 10
  return Math.max(10, percent)
}

/** The geometry of the chart. */
export interface ChartGeometry {
  width: number
  height: number
  padding: { top: number; right: number; bottom: number; left: number }
  innerWidth: number
  innerHeight: number
  /** The horizontal position of a point. */
  x: (index: number) => number
  /** The vertical position of a probability. */
  y: (probability: number) => number
  /** The labels of the horizontal grid lines, from the top to the bottom. */
  gridValues: number[]
}

/** Builds the geometry of the chart for the given points. */
export function chartGeometry(points: TrendPoint[], maxPercent: number): ChartGeometry {
  const width = 640
  const height = 240
  const padding = { top: 16, right: 16, bottom: 44, left: 60 }
  const innerWidth = width - padding.left - padding.right
  const innerHeight = height - padding.top - padding.bottom
  const steps = Math.max(2, Math.round(maxPercent / 10))

  return {
    width,
    height,
    padding,
    innerWidth,
    innerHeight,
    x: (index: number) =>
      points.length <= 1
        ? padding.left + innerWidth / 2
        : padding.left + (index * innerWidth) / (points.length - 1),
    y: (probability: number) =>
      padding.top + innerHeight * (1 - (probability * 100) / maxPercent),
    gridValues: Array.from({ length: steps + 1 }, (_, index) => (maxPercent / steps) * (steps - index)),
  }
}

/**
 * The summary of the chart for the accessible name of the image.
 *
 * It names the direction of the trend — the only thing the chart says that the
 * table below it does not say.
 */
export function chartSummary(points: TrendPoint[]): string {
  const parts: string[] = []
  for (const target of RISK_TARGETS) {
    // An older record can lack a disease that was added later.
    const known = points.flatMap((point) => point.values[target] ?? [])
    if (known.length < 2) {
      continue
    }
    const from = known[0]
    const to = known[known.length - 1]
    const direction = to > from ? 'rose' : to < from ? 'fell' : 'same'
    parts.push(
      t(`history.trend_${direction}`, {
        risk: riskTargetTitle(target),
        from: Math.round(from * 100),
        to: Math.round(to * 100),
      }),
    )
  }
  return t('history.chart_summary', {
    parts: parts.join('; '),
    from: points[0].label,
    to: points[points.length - 1].label,
  })
}
