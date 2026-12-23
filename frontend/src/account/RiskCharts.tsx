import { Link } from 'react-router-dom'
import type { AssessmentSummary } from '../api/types'
import { TARGET_ICONS } from '../components/icons'
import { LineChart } from '../components/LineChart'
import { ValuesTable } from '../components/ValuesTable'
import { formatNumber, t } from '../i18n'
import { RISK_TARGETS, riskTargetTitle } from '../risk/format'
import { modelChanges, riskPoints } from '../risk/trend'

const percent = (value: number) => `${formatNumber(value)} %`

/** One chart per disease (FR-07): four lines in one drawing are hard to tell apart. */
export function RiskCharts({ assessments }: { assessments: AssessmentSummary[] }) {
  const targets = RISK_TARGETS.filter((target) => riskPoints(assessments, target).length > 0)
  const versions = modelChanges(assessments)

  return (
    <section className="section" aria-labelledby="trend-title">
      <h2 id="trend-title">{t('history.trend_title')}</h2>
      {assessments.length < 2 ? (
        <p className="notice">{t('history.trend_hint')}</p>
      ) : (
        <>
          <p>{t('history.trend_intro')}</p>
          <div className="chart-grid chart-grid--wide">
            {targets.map((target) => {
              const Icon = TARGET_ICONS[target]
              return (
                <article className="card chart-card" key={target}>
                  <h3>
                    <Icon className={`ring__icon--${target}`} aria-hidden="true" />
                    {riskTargetTitle(target)}
                  </h3>
                  <LineChart
                    label={riskTargetTitle(target)}
                    points={riskPoints(assessments, target)}
                    format={percent}
                    tone={target}
                    fromZero
                    breaks={versions}
                  />
                </article>
              )
            })}
          </div>
          {versions.length > 0 ? <p className="sheet__note">{t('history.trend_models')}</p> : null}
          <ValuesTable
            caption={t('history.trend_table')}
            assessments={assessments}
            columns={targets.map((target) => ({
              id: target,
              label: t(`risk_short.${target}`),
              value: (entry) => {
                const [point] = riskPoints([entry], target)
                return point ? percent(point.value) : null
              },
            }))}
          />
        </>
      )}
      <p>
        <Link to="/history">{t('account.all_records', { count: assessments.length })}</Link>
      </p>
    </section>
  )
}
