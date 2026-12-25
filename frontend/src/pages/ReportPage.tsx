import {
  CircleAlert,
  History,
  Info,
  PillBottle,
  Printer,
  Stethoscope,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { AssessmentResult, RiskEstimate } from '../api/types'
import { useSession } from '../auth/SessionContext'
import { Complaints } from '../components/Complaints'
import { useComplaints } from '../complaints/store'
import { urgencyOf } from '../complaints/symptoms'
import { Recommendations } from '../components/Recommendations'
import { ReportScreenings } from '../components/ScreeningLinks'
import { SendButton, SendStatus } from '../components/SendResult'
import { useSendResult } from '../components/useSendResult'
import { QUESTION_ICONS, factorIcon } from '../components/icons'
import { RiskBadge, RiskRing } from '../components/RiskLevel'
import { WhatIf } from '../components/WhatIf'
import { useInView } from '../components/useInView'
import { t } from '../i18n'
import { serverText } from '../i18n/serverText'
import { describeInput, inputLabels } from '../risk/describeInput'
import {
  RISK_TARGETS,
  largestContribution,
  raisedTargets,
  riskTargetTitle,
  shareOfLargest,
  sortFactorsByContribution,
} from '../risk/format'
import { formatDate } from '../risk/trend'
import { usePageTitle } from './usePageTitle'

/**
 * The risk report (FR-03, FR-04, NFR-06).
 *
 * The screen shows, for **every** risk: the numeric value, the category with its
 * symbol and text label, the plain-language summary of the API and the
 * disclaimer. Below that, the factors are listed with their direction and their
 * magnitude, sorted by the size of their contribution. Between them stand the
 * general recommendations (FR-16) and the block "What if" (FR-19).
 */
export function ReportPage() {
  const api = useApi()
  const { session } = useSession()
  const [complaints] = useComplaints()
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const passed = (location.state as { result?: AssessmentResult } | null)?.result
  const [loaded, setLoaded] = useState<AssessmentResult | null>(null)
  const result = passed ?? loaded
  const [error, setError] = useState<string | null>(null)
  const sending = useSendResult(result?.id)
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
        <p className="loading">{t('report.loading')}</p>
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
      <p className="note" role="note">
        <Info aria-hidden="true" />
        <span>{serverText(result.disclaimer)}</span>
      </p>

      <Complaints />

      <section className="section" aria-labelledby="risk-title">
        <h2 className="visually-hidden" id="risk-title">{t('report.risk_title')}</h2>
        <Overview risks={result.risks} />
        <div className="risk-grid">
          {result.risks.map((risk) => (
            <RiskBlock key={risk.target} risk={risk} />
          ))}
        </div>
      </section>

      <Recommendations result={result} />

      <ReportScreenings result={result} />

      <WhatIf key={result.id} result={result} />

      <section className="section" aria-labelledby="factors-title">
        <h2 id="factors-title">{t('report.factors_title')}</h2>
        <p>{t('report.factors_intro')}</p>
        <Factors factors={result.factors} />
      </section>

      <section className="card section" aria-labelledby="entered-title">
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
        <dl className="entered">
          {describeInput(result.input).map(({ id: question, label, value }) => {
            const Icon = QUESTION_ICONS[question]
            return (
              <div key={question}>
                <dt>
                  <Icon aria-hidden="true" />
                  {label}
                </dt>
                <dd>{value}</dd>
              </div>
            )
          })}
        </dl>
      </section>

      <section className="card section" aria-labelledby="cannot-title">
        <h2 id="cannot-title">{t('report.cannot_title')}</h2>
        <ul className="icon-list">
          <li>
            <CircleAlert aria-hidden="true" />
            <span>{t('report.cannot_diagnosis')}</span>
          </li>
          <li>
            <PillBottle aria-hidden="true" />
            <span>{t('report.cannot_treatment')}</span>
          </li>
        </ul>
      </section>

      <p className="actions">
        <Link className="btn" to="/assessment">
          {t('report.new_assessment')}
        </Link>
        <Link className="btn btn--secondary" to="/history">
          <History aria-hidden="true" />
          {t('report.history')}
        </Link>
        <button className="btn btn--secondary" type="button" onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          {t('report.print')}
        </button>
        {session ? <SendButton state={sending} /> : null}
        {session ? (
          <Link className="btn btn--secondary" to="/doctor">
            <Stethoscope aria-hidden="true" />
            {t('doctor.open')}
          </Link>
        ) : null}
      </p>
      {session ? <SendStatus state={sending} email={session.user.email} /> : null}
      {session && sending.step === 'sent' && urgencyOf(complaints) !== 'none' ? (
        <p className="notice">{t('complaints.not_in_letter')}</p>
      ) : null}

      {session ? null : <p className="notice">{t('report.guest_note')}</p>}

      <p className="report-meta">
        {t('report.model_version')}: {result.model_version}
      </p>
    </>
  )
}

/** The whole report in one sentence. It is not a total: the risks cannot be added up. */
function Overview({ risks }: { risks: RiskEstimate[] }) {
  const raised = raisedTargets(risks)
  const total = risks.length
  const [complaints] = useComplaints()
  return (
    <div className="card overview">
      <h3>{t('report.overview_title')}</h3>
      <p>
        {raised.length > 0
          ? t('report.overview_raised', {
              count: raised.length,
              total,
              list: raised.map((target) => t(`risk_short.${target}`).toLowerCase()).join(', '),
            })
          : t('report.overview_none', { total })}
      </p>
      {urgencyOf(complaints) !== 'none' ? (
        <p>
          <strong>{t('complaints.estimates_text')}</strong>
        </p>
      ) : null}
      <p className="sheet__note">{t('report.overview_note')}</p>
    </div>
  )
}

/** One risk: the number, the category and the plain-language summary (FR-03). */
function RiskBlock({ risk }: { risk: RiskEstimate }) {
  return (
    <article className="card risk-block" aria-labelledby={`risk-${risk.target}`}>
      <div className="risk-block__head">
        <RiskRing target={risk.target} probability={risk.probability} category={risk.category} />
        <div>
          <h3 id={`risk-${risk.target}`}>{riskTargetTitle(risk.target)}</h3>
          <RiskBadge category={risk.category} />
        </div>
      </div>
      <p>{serverText(risk.summary)}</p>
      {risk.warnings?.length ? (
        <div className="notice">
          <h4>{t('report.warnings_title')}</h4>
          <ul>
            {risk.warnings.map((warning) => (
              <li key={warning}>{serverText(warning)}</li>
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
    return (
      <div className="card">
        <FactorList factors={factors} label={t('report.factors_list')} />
      </div>
    )
  }

  return (
    <div className="risk-grid">
      {RISK_TARGETS.map((target) => {
        const own = factors.filter((factor) => factor.target === target)
        const title = riskTargetTitle(target)
        return own.length > 0 ? (
          <div className="card" key={target}>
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

  const [ref, seen] = useInView<HTMLUListElement>()

  return (
    <ul className={`factors${seen ? '' : ' is-waiting'}`} aria-label={label} ref={ref}>
      {sorted.map((factor) => {
        const share = shareOfLargest(Math.abs(factor.contribution), largest)
        const increases = factor.direction === 'increases'
        const Icon = factorIcon(factor.name)
        const Direction = increases ? TrendingUp : TrendingDown
        return (
          <li className="factor" key={factor.name}>
            <Icon className="factor__icon" aria-hidden="true" />
            <div>
              <p className="factor__name">{serverText(factor.name)}</p>
              <p className={`factor__direction ${increases ? 'is-up' : 'is-down'}`}>
                <Direction aria-hidden="true" />
                {t(increases ? 'report.factor_increases' : 'report.factor_decreases')}
                <span className="visually-hidden">, {t('report.factor_share', { share })}</span>
              </p>
              <div className="factor__bar" aria-hidden="true">
                <span className={increases ? 'is-up' : 'is-down'} style={{ width: `${share}%` }} />
              </div>
              {factor.detail ? <p className="factor__detail">{serverText(factor.detail)}</p> : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
