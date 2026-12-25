import { ChartSpline, Info, Stethoscope } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Comparison } from '../account/Comparison'
import { LabCharts } from '../account/LabCharts'
import { LabConnectionCard } from '../account/LabConnectionCard'
import { LatestResult } from '../account/LatestResult'
import { MeasureCharts } from '../account/MeasureCharts'
import { PrefillCard } from '../account/PrefillCard'
import { RiskCharts } from '../account/RiskCharts'
import { ScreeningsTeaser } from '../components/ScreeningLinks'
import { useApi } from '../api/ApiContext'
import type { AssessmentSummary } from '../api/types'
import { useSession, useSessionStore } from '../auth/SessionContext'
import { t } from '../i18n'
import { useComplaints } from '../complaints/store'
import { NO_COMPLAINTS } from '../complaints/symptoms'
import { EMPTY_LABS, useLabs } from '../labs/store'
import { EMPTY_DRAFT, useDraft } from '../questionnaire/draft'
import { withoutWithheld } from '../risk/format'
import { formatDate } from '../risk/trend'
import { usePageTitle } from './usePageTitle'

/**
 * The account of the signed-in user: the last result, the charts (FR-07, FR-14), the
 * comparison of two results and the deletion of the account (FR-05, NFR-04). The
 * list of all records, with the deletion of a single one, is the history page.
 */
export function AccountPage() {
  const api = useApi()
  const store = useSessionStore()
  const { session } = useSession()
  const [, setDraft] = useDraft()
  const [, setLabs] = useLabs()
  const [, setComplaints] = useComplaints()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [assessments, setAssessments] = useState<AssessmentSummary[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  usePageTitle(t('account.title'))

  useEffect(() => {
    let active = true
    api
      .listAssessments()
      .then((list) => {
        if (active) setAssessments(list.map(withoutWithheld))
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof Error ? cause.message : t('history.load_error'))
      })
    return () => {
      active = false
    }
  }, [api])

  async function handleDelete() {
    setError(null)
    setDeleting(true)
    try {
      await api.deleteAccount()
      setDraft(EMPTY_DRAFT)
      setLabs(EMPTY_LABS)
      setComplaints(NO_COMPLAINTS)
      store.end('account_deleted')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('auth.error'))
      setDeleting(false)
    }
  }

  return (
    <>
      <h1>{t('account.title')}</h1>
      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : null}

      {session ? (
        <dl className="card definition-list">
          <dt>{t('account.email')}</dt>
          <dd>{session.user.email}</dd>
          <dt>{t('account.created')}</dt>
          <dd>{formatDate(session.user.created_at)}</dd>
          {assessments ? (
            <>
              <dt>{t('account.count')}</dt>
              <dd>{assessments.length}</dd>
            </>
          ) : null}
        </dl>
      ) : null}

      {loadError ? (
        <p className="disclaimer-top section" role="alert">
          {loadError}
        </p>
      ) : assessments === null ? (
        <p className="loading section">{t('history.loading')}</p>
      ) : (
        <Overview assessments={assessments} />
      )}

      <LabConnectionCard />

      <LabCharts />

      <ScreeningsTeaser />

      <section className="card section" aria-labelledby="account-doctor-title">
        <h2 id="account-doctor-title">{t('doctor.title')}</h2>
        <p>{t('doctor.card_text')}</p>
        <Link className="btn btn--secondary" to="/doctor">
          <Stethoscope aria-hidden="true" />
          {t('doctor.open')}
        </Link>
      </section>

      <PrefillCard />

      <section className="card section" aria-labelledby="account-app-title">
        <h2 id="account-app-title">{t('install.title')}</h2>
        <p>{t('install.intro')}</p>
        <Link className="btn btn--secondary" to="/app">
          {t('app.install_link')}
        </Link>
      </section>

      <section className="card section" aria-labelledby="account-title">
        <h2 id="account-title">{t('history.account_title')}</h2>
        <p>{t('history.account_intro')}</p>
        {confirming ? (
          <>
            <p className="disclaimer-top" role="alert">
              {t('history.delete_account_confirm')}
            </p>
            <p className="actions">
              <button
                className="btn btn--danger"
                type="button"
                autoFocus
                disabled={deleting}
                onClick={handleDelete}
              >
                {t('history.delete_account_yes')}
              </button>
              <button
                className="btn btn--secondary"
                type="button"
                onClick={() => setConfirming(false)}
              >
                {t('history.delete_cancel')}
              </button>
            </p>
          </>
        ) : (
          <button
            className="btn btn--secondary"
            type="button"
            onClick={() => setConfirming(true)}
          >
            {t('history.delete_account')}
          </button>
        )}
      </section>
    </>
  )
}

/** Everything that is made from the stored assessments, the newest first. */
function Overview({ assessments }: { assessments: AssessmentSummary[] }) {
  if (assessments.length === 0) {
    return (
      <section className="card section empty">
        <span className="icon-tile icon-tile--large" aria-hidden="true">
          <ChartSpline />
        </span>
        <p>{t('account.empty')}</p>
        <Link className="btn" to="/assessment">
          {t('history.start')}
        </Link>
      </section>
    )
  }

  return (
    <>
      <p className="note section" role="note">
        <Info aria-hidden="true" />
        <span>{t('account.disclaimer')}</span>
      </p>
      <nav className="page-links" aria-label={t('account.sections')}>
        <a href="#trend-title">{t('history.trend_title')}</a>
        {assessments.length > 1 ? <a href="#compare-title">{t('compare.title')}</a> : null}
        <a href="#measures-title">{t('measure.title')}</a>
        <a href="#lab-charts-title">{t('labs.charts_title')}</a>
        <a href="#account-title">{t('history.account_title')}</a>
      </nav>
      <LatestResult assessments={assessments} />
      <RiskCharts assessments={assessments} />
      {assessments.length > 1 ? <Comparison assessments={assessments} /> : null}
      <MeasureCharts assessments={assessments} />
    </>
  )
}
