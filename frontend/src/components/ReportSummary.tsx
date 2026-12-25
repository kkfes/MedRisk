import { Siren } from 'lucide-react'
import type { AssessmentResult, RiskTarget } from '../api/types'
import { useComplaints } from '../complaints/store'
import { isOnlySelfHarm, urgencyOf } from '../complaints/symptoms'
import { t } from '../i18n'
import { serverText } from '../i18n/serverText'
import { firstSteps, knownRecommendations } from '../risk/firstSteps'
import {
  estimateFor,
  formatProbability,
  isWithheld,
  raisedTargets,
  RISK_TARGETS,
  sortFactorsByContribution,
} from '../risk/format'
import { BriefRow } from './Brief'
import { ComplaintCalls, ComplaintsPrompt } from './Complaints'
import { RiskBadge } from './RiskLevel'

/**
 * The brief result over the whole report (FR-30): what is urgent, every estimate, what raises
 * them and where to start. The details follow further down. It is not a total: the risks cannot
 * be added up.
 */
export function ReportSummary({ result }: { result: AssessmentResult }) {
  const { risks } = result
  const [complaints] = useComplaints()
  const urgency = urgencyOf(complaints)
  const comesFirst = urgency === 'call' || urgency === 'today'
  const raised = raisedTargets(risks)
  const today = knownRecommendations(result).filter(({ group }) => group === 'today')
  const steps = firstSteps(result, urgency !== 'none')
  const factors = strongestFactors(result, raised)
  const doubtful = risks.filter(({ warnings }) => warnings?.length).map(({ target }) => target)

  return (
    <section className="section brief" aria-labelledby="overview-title">
      {today.length > 0 ? (
        <div className="disclaimer-top urgent" role="alert">
          <Siren aria-hidden="true" />
          <div>
            <h3>{t('advice.group_today')}</h3>
            <ul>
              {today.map(({ id }) => (
                <li key={id}>
                  <a href={`#advice-${id}`}>{t(`advice.${id}.title`)}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
      <div className={`card verdict${comesFirst || today.length > 0 ? ' verdict--urgent' : ''}`}>
        <p className="brief__label">{t('brief.label')}</p>
        <h2 id="overview-title">{t('report.overview_title')}</h2>
        {urgency !== 'none' ? (
          <p className="verdict__complaint">
            <strong>
              {t(
                urgency === 'unknown'
                  ? 'complaints.advice_title'
                  : urgency === 'today'
                    ? 'complaints.today_title'
                    : isOnlySelfHarm(complaints)
                      ? 'complaints.self_harm_title'
                      : 'complaints.call_title',
              )}
              .
            </strong>{' '}
            {t('complaints.estimates_text')}
          </p>
        ) : null}
        <ComplaintCalls />
        <p className="verdict__summary">
          {raised.length > 0
            ? t('report.overview_raised', {
                count: raised.length,
                total: risks.length,
                list: names(raised).toLowerCase(),
              })
            : t('report.overview_none', { total: risks.length })}
        </p>
        <ul className="brief__risks">
          {RISK_TARGETS.map((target) => {
            const risk = estimateFor(risks, target)
            return risk ? (
              <li key={target}>
                <a href={`#risk-${target}`}>{t(`risk_short.${target}`)}</a>
                <strong>{formatProbability(risk.probability)}</strong>
                <RiskBadge category={risk.category} />
              </li>
            ) : isWithheld(target, result.input) ? (
              <li key={target}>
                <a href={`#risk-${target}`}>{t(`risk_short.${target}`)}</a>
                <span>{t('report.no_estimate')}</span>
              </li>
            ) : null
          })}
        </ul>
        {factors.length + steps.length + doubtful.length > 0 ? (
          <dl className="brief__rows">
            {factors.length > 0 ? (
              <BriefRow title="brief.raises">
                <p>{factors.join(', ')}</p>
              </BriefRow>
            ) : null}
            {steps.length > 0 ? (
              <BriefRow title="brief.start">
                <ul>
                  {steps.map((id) => (
                    <li key={id}>
                      <a href={`#advice-${id}`}>{t(`advice.${id}.title`)}</a>
                    </li>
                  ))}
                </ul>
              </BriefRow>
            ) : null}
            {doubtful.length > 0 ? (
              <BriefRow title="brief.care">
                <p>{t('brief.warnings', { list: names(doubtful).toLowerCase() })}</p>
              </BriefRow>
            ) : null}
          </dl>
        ) : null}
        <ComplaintsPrompt text={t('brief.report_ask')} />
      </div>
    </section>
  )
}

function names(targets: RiskTarget[]): string {
  return targets.map((target) => t(`risk_short.${target}`)).join(', ')
}

/**
 * The factor that raises each of the raised estimates most, each once. The contributions of two
 * diseases have no common scale, so they are not compared with each other.
 */
function strongestFactors({ factors }: AssessmentResult, raised: RiskTarget[]): string[] {
  const increasing = sortFactorsByContribution(factors).filter(
    ({ direction }) => direction === 'increases',
  )
  const strongest = raised.flatMap(
    (target) => increasing.find((factor) => factor.target === target)?.name ?? [],
  )
  return [...new Set(strongest)].map(serverText)
}
