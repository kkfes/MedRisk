import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { AssessmentSummary, ModelInfo, RiskCategory, RiskTarget } from '../api/types'
import { useSession } from '../auth/SessionContext'
import { RiskBadge, RiskScale } from '../components/RiskLevel'
import { t } from '../i18n'
import { DIRECTION_SYMBOLS, RISK_TARGET_TITLES, formatProbability } from '../risk/format'
import { formatDate } from '../risk/trend'
import { usePageTitle } from './usePageTitle'

/**
 * The start page (FR-03): what the tool does, what a report looks like, what it
 * cannot do and the way into the questionnaire. It never promises a diagnosis.
 */
export function HomePage() {
  const { session } = useSession()
  usePageTitle(t('nav.home'))

  return (
    <>
      <div className="hero">
        <div className="hero__inner">
          <div>
            <h1 className="hero__title">{t('home.title')}</h1>
            <p className="hero__lead">{t('home.intro')}</p>
            <p className="actions">
              <Link className="btn btn--on-deep" to="/assessment">
                {t('home.start')}
              </Link>
              {session ? (
                <Link className="hero__link" to="/history">
                  {t('home.history')}
                </Link>
              ) : (
                <Link className="hero__link" to="/register">
                  {t('auth.register_title')}
                </Link>
              )}
            </p>
          </div>
          {session ? <LatestResult key={session.user.id} /> : <ExampleReport />}
        </div>
      </div>

      <section className="section" aria-labelledby="steps-title">
        <h2 id="steps-title">{t('home.steps_title')}</h2>
        <ol className="steps">
          <li>
            <h3>{t('home.step_answer')}</h3>
            <p>{t('home.step_answer_text')}</p>
          </li>
          <li>
            <h3>{t('home.step_read')}</h3>
            <p>{t('home.step_read_text')}</p>
          </li>
          <li>
            <h3>{t('home.step_follow')}</h3>
            <p>{t('home.step_follow_text')}</p>
          </li>
        </ol>
      </section>

      <section className="section" aria-labelledby="labs-title">
        <h2 id="labs-title">{t('home.labs_title')}</h2>
        <p>{t('home.labs_text')}</p>
        <Link className="btn btn--secondary" to="/labs">
          {t('home.labs_link')}
        </Link>
      </section>

      <section className="section limits" aria-labelledby="safety-title">
        <h2 id="safety-title">{t('home.cannot_title')}</h2>
        <ul>
          <li>{t('home.cannot_diagnosis')}</li>
          <li>{t('home.cannot_treatment')}</li>
          <li>{t('home.cannot_help')}</li>
        </ul>
      </section>

      <section className="section" aria-labelledby="model-info-title">
        <h2 id="model-info-title">{t('home.model_title')}</h2>
        <ModelInfoBlock />
      </section>
    </>
  )
}

/** One risk inside the sheet of the hero. */
function SheetRisk({
  target,
  probability,
  category,
}: {
  target: RiskTarget
  probability: number
  category: RiskCategory
}) {
  return (
    <div className="sheet__risk">
      <h3>{RISK_TARGET_TITLES[target]}</h3>
      <p className="sheet__value">
        <strong>{formatProbability(probability)}</strong> <RiskBadge category={category} />
      </p>
      <RiskScale category={category} />
    </div>
  )
}

/** What a report looks like, with values that are marked as made up. */
function ExampleReport() {
  return (
    <section className="sheet" aria-labelledby="example-title">
      <h2 id="example-title">{t('home.example_title')}</h2>
      <p className="sheet__note">{t('home.example_note')}</p>
      <SheetRisk target="cvd" probability={0.24} category="high" />
      <SheetRisk target="t2d" probability={0.08} category="low" />
      <h3>{t('home.example_factors')}</h3>
      <ul className="sheet__factors">
        <li>
          <span aria-hidden="true">{DIRECTION_SYMBOLS.increases}</span>{' '}
          {t('home.example_factor_pressure')} {t('report.factor_increases')}
        </li>
        <li>
          <span aria-hidden="true">{DIRECTION_SYMBOLS.increases}</span>{' '}
          {t('home.example_factor_age')} {t('report.factor_increases')}
        </li>
        <li>
          <span aria-hidden="true">{DIRECTION_SYMBOLS.decreases}</span>{' '}
          {t('home.example_factor_bmi')} {t('report.factor_decreases')}
        </li>
      </ul>
    </section>
  )
}

/** The newest saved result; the example takes its place until there is one. */
function LatestResult() {
  const api = useApi()
  const [latest, setLatest] = useState<AssessmentSummary | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    api
      .listAssessments()
      .then((list) => {
        if (active) setLatest(list[0] ?? null)
      })
      // The history page reports a failure; here the example is enough.
      .catch(() => {
        if (active) setLatest(null)
      })
    return () => {
      active = false
    }
  }, [api])

  if (latest === undefined) {
    return (
      <div className="sheet">
        <p>{t('generic.loading')}</p>
      </div>
    )
  }
  if (latest === null) {
    return <ExampleReport />
  }

  return (
    <section className="sheet" aria-labelledby="latest-title">
      <h2 id="latest-title">{t('home.latest_title')}</h2>
      <p className="sheet__note">{t('home.latest_date', { date: formatDate(latest.created_at) })}</p>
      {latest.risks.map((risk) => (
        <SheetRisk key={risk.target} {...risk} />
      ))}
      {/* The disclaimer is mandatory next to every result (NFR-06). */}
      <p className="sheet__note">{t('home.cannot_diagnosis')}</p>
      <Link to={`/report/${latest.id}`}>{t('home.latest_open')}</Link>
    </section>
  )
}

/**
 * The model information block (FR-09). It is loaded through the API adapter; in
 * mock mode it shows the placeholders of the mock adapter.
 */
function ModelInfoBlock() {
  const api = useApi()
  const [model, setModel] = useState<ModelInfo | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .getCurrentModel()
      .then((info) => {
        if (active) setModel(info)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : String(cause))
      })
    return () => {
      active = false
    }
  }, [api])

  if (error) {
    return <p className="field__error">{error}</p>
  }
  if (!model) {
    return <p>{t('generic.loading')}</p>
  }

  return (
    <>
      {api.mode === 'mock' ? <p className="notice">{t('home.model_pending')}</p> : null}
      <dl className="definition-list">
        <dt>{t('home.model_version')}</dt>
        <dd className="mono">{model.version}</dd>
        <dt>{t('home.model_trained_at')}</dt>
        <dd>{model.trained_at.slice(0, 10)}</dd>
        <dt>{t('home.model_datasets')}</dt>
        <dd>{model.datasets.join(', ')}</dd>
        <dt>{t('home.model_metrics')}</dt>
        <dd>
          {Object.entries(model.metrics).map(([name, value]) => (
            <span className="metric" key={name}>
              <span className="mono">{name}</span>: {value}
            </span>
          ))}
        </dd>
      </dl>
    </>
  )
}
