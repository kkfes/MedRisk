import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { AssessmentResult, RiskEstimate } from '../api/types'
import { useSession } from '../auth/SessionContext'
import { RiskBadge, RiskScale } from '../components/RiskLevel'
import { t } from '../i18n'
import { describeInput, inputLabels } from '../risk/describeInput'
import {
  DIRECTION_SYMBOLS,
  RISK_TARGETS,
  RISK_TARGET_TITLES,
  formatProbability,
  largestContribution,
  shareOfLargest,
  sortFactorsByContribution,
} from '../risk/format'
import { formatDate } from '../risk/trend'
import { usePageTitle } from './usePageTitle'

/**
 * The risk report (FR-03, FR-04, NFR-06).
 *
 * The screen shows, for **both** risks: the numeric value, the category with its
 * symbol and text label, the plain-language summary of the API and the
 * disclaimer. Below that, the factors are listed with their direction and their
 * magnitude, sorted by the size of their contribution.
 */
export function ReportPage() {
  const api = useApi()
  const { session } = useSession()
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const passed = (location.state as { result?: AssessmentResult } | null)?.result
  const [loaded, setLoaded] = useState<AssessmentResult | null>(null)
  const result = passed ?? loaded
  const [error, setError] = useState<string | null>(null)
  usePageTitle(t('report.title'))

  useEffect(() => {
    let active = true
    if (!id || passed) {
      return
    }
    api
      .getAssessment(id)
      .then((assessment) => {
        if (active) setLoaded(assessment)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : t('report.not_found'))
        }
      })
    return () => {
      active = false
    }
  }, [api, id, passed])

  if (!id || error) {
    return (
      <>
        <h1>{t('report.title')}</h1>
        <p className="disclaimer-top" role="alert">
          {error ?? t('report.not_found')}
        </p>
        <p>
          <Link className="btn" to="/assessment">
            {t('report.new_assessment')}
          </Link>
        </p>
      </>
    )
  }

  if (!result) {
    return (
      <>
        <h1>{t('report.title')}</h1>
        <p>{t('report.loading')}</p>
      </>
    )
  }

  return (
    <>
      <h1>{t('report.title')}</h1>
      <p className="report-meta">
        {t('report.created_at')}: {formatDate(result.created_at)}
      </p>

      {/* The disclaimer is mandatory on every result screen (FR-03, NFR-06). */}
      <p className="disclaimer" role="note">
        {result.disclaimer}
      </p>

      <section aria-labelledby="risk-title">
        <h2 id="risk-title">{t('report.risk_title')}</h2>
        <div className="risk-grid">
          {result.risks.map((risk) => (
            <RiskBlock key={risk.target} risk={risk} />
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="factors-title">
        <h2 id="factors-title">{t('report.factors_title')}</h2>
        <p>{t('report.factors_intro')}</p>
        <Factors factors={result.factors} />
      </section>

      <section className="section" aria-labelledby="entered-title">
        <h2 id="entered-title">{t('report.entered_title')}</h2>
        {result.unused_inputs?.length ? (
          <p className="notice">
            {t('report.unused_inputs', { list: inputLabels(result.unused_inputs) })}
          </p>
        ) : null}
        {result.imputed_inputs?.length ? (
          <p className="notice">
            {t('report.imputed_inputs', { list: inputLabels(result.imputed_inputs) })}
          </p>
        ) : null}
        <table className="result-table">
          <caption>{t('report.entered_caption')}</caption>
          <tbody>
            {describeInput(result.input).map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="section" aria-labelledby="help-title">
        <h2 id="help-title">
          {t('report.help_title')}
        </h2>
        <ul>
          <li>{t('report.help_physician')}</li>
          <li>{t('report.help_diagnosed')}</li>
          <li>{t('report.help_take_page')}</li>
        </ul>
        <h3>{t('report.cannot_title')}</h3>
        <ul>
          <li>{t('report.cannot_diagnosis')}</li>
          <li>{t('report.cannot_treatment')}</li>
        </ul>
      </section>

      <p className="actions">
        <Link className="btn" to="/assessment">
          {t('report.new_assessment')}
        </Link>
        <Link className="btn btn--secondary" to="/history">
          {t('report.history')}
        </Link>
        <button className="btn btn--secondary" type="button" onClick={() => window.print()}>
          {t('report.print')}
        </button>
      </p>

      {session ? null : <p className="notice">{t('report.guest_note')}</p>}

      <p className="report-meta">
        {t('report.model_version')}: {result.model_version}
      </p>
    </>
  )
}

/** One risk: the number, the category and the plain-language summary (FR-03). */
function RiskBlock({ risk }: { risk: RiskEstimate }) {
  return (
    <article className="card risk-block" aria-labelledby={`risk-${risk.target}`}>
      <h3 id={`risk-${risk.target}`}>{RISK_TARGET_TITLES[risk.target]}</h3>
      <p className="risk-value">
        <span className="visually-hidden">{t('report.risk_value_label')}: </span>
        {formatProbability(risk.probability)}
      </p>
      <RiskScale category={risk.category} />
      <p>
        <RiskBadge category={risk.category} />
      </p>
      <p>{risk.summary}</p>
      {risk.warnings?.length ? (
        <div className="notice">
          <h4>{t('report.warnings_title')}</h4>
          <ul>
            {risk.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  )
}

/** The factors, one list per risk when the API names the risk of each factor. */
function Factors({ factors }: { factors: AssessmentResult['factors'] }) {
  if (factors.some((factor) => !factor.target)) {
    return <FactorList factors={factors} label={t('report.factors_list')} />
  }

  return (
    <div className="risk-grid">
      {RISK_TARGETS.map((target) => {
        const own = factors.filter((factor) => factor.target === target)
        const title = RISK_TARGET_TITLES[target]
        return own.length > 0 ? (
          <div key={target}>
            <h3>{title}</h3>
            <FactorList factors={own} label={t('report.factors_for', { risk: title })} />
          </div>
        ) : null
      })}
    </div>
  )
}

/** The factors with their direction and magnitude, the largest first (FR-04). */
function FactorList({
  factors,
  label,
}: {
  factors: AssessmentResult['factors']
  label: string
}) {
  const sorted = useMemo(() => sortFactorsByContribution(factors), [factors])
  const largest = useMemo(() => largestContribution(sorted), [sorted])

  return (
    <ul className="factors" aria-label={label}>
      {sorted.map((factor) => {
        const share = shareOfLargest(Math.abs(factor.contribution), largest)
        return (
          <li className="factor" key={factor.name}>
            <p className="factor__name">{factor.name}</p>
            <p className="factor__direction">
              <span aria-hidden="true">{DIRECTION_SYMBOLS[factor.direction]}</span>{' '}
              {t(
                factor.direction === 'increases'
                  ? 'report.factor_increases'
                  : 'report.factor_decreases',
              )}
              , {t('report.factor_share', { share })}
            </p>
            {factor.detail ? <p className="factor__detail">{factor.detail}</p> : null}
            <div className="factor__bar" aria-hidden="true">
              <span
                className={factor.direction === 'increases' ? 'is-up' : 'is-down'}
                style={{ width: `${share}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
