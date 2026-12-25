import type { AssessmentResult, Recommendation, RecommendationId } from '../api/types'
import { ADVICE_SOURCES } from '../sources'

/** An identifier that this version of the site does not know is left out. */
export function knownRecommendations(result: AssessmentResult): Recommendation[] {
  return (result.recommendations ?? []).filter(({ id }) => id in ADVICE_SOURCES)
}

/** They follow from the estimates in general and not from a value of the person. */
const GENERAL: RecommendationId[] = ['raised_estimates', 'routine_visit']

/**
 * The recommendations for the brief result (FR-30): every value that a doctor should see, then
 * the first ones the person can act on. The service sorts each group by importance. Those of the
 * group `today` are not here, they stand in a warning of their own.
 */
export function firstSteps(result: AssessmentResult, hasComplaint: boolean): RecommendationId[] {
  const known = knownRecommendations(result)
  const of = (group: Recommendation['group']) =>
    known.filter((item) => item.group === group).map(({ id }) => id)
  const values = of('doctor').filter((id) => !GENERAL.includes(id))
  // Nobody with a complaint reads that no visit is needed.
  const general = of('doctor').filter(
    (id) => GENERAL.includes(id) && !(hasComplaint && id === 'routine_visit'),
  )
  return [
    ...values,
    ...of('change').slice(0, 2),
    ...of('tests').slice(0, 1),
    ...(values.length === 0 ? general : []),
  ]
}
