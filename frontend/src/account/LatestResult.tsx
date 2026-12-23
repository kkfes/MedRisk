import { Link } from 'react-router-dom'
import type { AssessmentSummary } from '../api/types'
import { Change } from '../components/Change'
import { RiskBadge, RiskRing } from '../components/RiskLevel'
import { t } from '../i18n'
import { riskChanges } from '../risk/compare'
import { RISK_TARGETS } from '../risk/format'
import { formatDate } from '../risk/trend'

/** The last assessment and what changed since the one before it. */
export function LatestResult({ assessments }: { assessments: AssessmentSummary[] }) {
  const [latest, previous] = assessments
  const changes = previous ? riskChanges(previous, latest) : []

  return (
    <section className="card section" aria-labelledby="latest-title">
      <h2 id="latest-title">{t('account.latest_title')}</h2>
      <p>
        {previous
          ? t('account.latest_since', {
              date: formatDate(latest.created_at),
              previous: formatDate(previous.created_at),
            })
          : t('account.latest_first', { date: formatDate(latest.created_at) })}
      </p>
      <div className="latest">
        {RISK_TARGETS.map((target) => {
          const risk = latest.risks.find((entry) => entry.target === target)
          if (!risk) return null
          const difference = changes.find((entry) => entry.target === target)?.difference
          return (
            <article className="latest__risk" key={target}>
              <RiskRing target={target} probability={risk.probability} category={risk.category} />
              <h3>{t(`risk_short.${target}`)}</h3>
              <RiskBadge category={risk.category} />
              {typeof difference === 'number' ? <Change points={difference} /> : null}
              {previous && typeof difference !== 'number' ? (
                <span className="change">{t('change.new')}</span>
              ) : null}
            </article>
          )
        })}
      </div>
      {previous && previous.model_version !== latest.model_version ? (
        <p className="notice">{t('compare.other_model')}</p>
      ) : null}
      <p className="actions">
        <Link className="btn" to={`/report/${latest.id}`}>
          {t('history.open_report')}
        </Link>
        <Link className="btn btn--secondary" to="/assessment">
          {t('report.new_assessment')}
        </Link>
      </p>
    </section>
  )
}
