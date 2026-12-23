import { ChartSpline } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { AssessmentSummary, RiskTarget } from '../api/types'
import { TrendChart } from '../components/TrendChart'
import { t } from '../i18n'
import { RiskBadge } from '../components/RiskLevel'
import { RISK_TARGETS, formatProbability } from '../risk/format'
import { buildTrendPoints, formatDate } from '../risk/trend'
import { usePageTitle } from './usePageTitle'

/**
 * The history and the trend (FR-06, FR-07, NFR-04).
 *
 * The screen lists every assessment of the account with its date, every risk and
 * their category, allows the deletion of a single record and shows the trend of
 * the risk over time as soon as there are two assessments.
 */
export function HistoryPage() {
  const api = useApi()
  const [assessments, setAssessments] = useState<AssessmentSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  usePageTitle(t('history.title'))

  useEffect(() => {
    let active = true
    api
      .listAssessments()
      .then((list) => {
        if (active) setAssessments(list)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : t('history.load_error'))
          setAssessments([])
        }
      })
    return () => {
      active = false
    }
  }, [api])

  // The confirmation button gets the focus, so that the keyboard user stays in
  // the context of the action.
  useEffect(() => {
    if (pendingDelete) {
      confirmRef.current?.focus()
    }
  }, [pendingDelete])

  async function handleDelete(id: string) {
    setError(null)
    try {
      await api.deleteAssessment(id)
      setAssessments((current) => (current ?? []).filter((item) => item.id !== id))
      setStatus(t('history.deleted'))
      setPendingDelete(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('history.delete_error'))
      setPendingDelete(null)
    }
  }

  const points = buildTrendPoints(assessments ?? [])

  return (
    <>
      <h1>{t('history.title')}</h1>
      <p className="lead">{t('history.intro')}</p>

      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : null}

      {status ? (
        <p className="notice" role="status">
          {status}
        </p>
      ) : null}

      <section className="card section" aria-labelledby="trend-title">
        <h2 id="trend-title">
          {t('history.trend_title')}
        </h2>
        <p>{t('history.trend_intro')}</p>
        {assessments === null ? (
          <p className="loading">{t('history.loading')}</p>
        ) : (
          <TrendChart points={points} />
        )}
      </section>

      <section className="card section" aria-labelledby="list-title">
        <h2 id="list-title">
          {t('history.list_title')}
        </h2>

        {assessments === null ? (
          <p className="loading">{t('history.loading')}</p>
        ) : assessments.length === 0 ? (
          <div className="empty">
            <span className="icon-tile icon-tile--large" aria-hidden="true">
              <ChartSpline />
            </span>
            <p>{t('history.empty')}</p>
            <Link className="btn" to="/assessment">
              {t('history.start')}
            </Link>
          </div>
        ) : (
          <table className="result-table history-table">
            <caption>{t('history.list_caption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('history.column_date')}</th>
                {RISK_TARGETS.map((target) => (
                  <th key={target} scope="col">
                    {t(`risk_short.${target}`)}
                  </th>
                ))}
                <th scope="col">{t('history.column_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {assessments.map((assessment) => (
                <tr key={assessment.id}>
                  <th scope="row">
                    {formatDate(assessment.created_at)}
                    <span className="history__model">
                      {t('history.model', { version: assessment.model_version })}
                    </span>
                  </th>
                  {RISK_TARGETS.map((target) => (
                    <td key={target} data-label={t(`risk_short.${target}`)}>
                      <RiskCell assessment={assessment} target={target} />
                    </td>
                  ))}
                  <td>
                    {pendingDelete === assessment.id ? (
                      <div className="history__confirm">
                        <p>{t('history.delete_confirm')}</p>
                        <p className="actions">
                          <button
                            className="btn btn--danger btn--small"
                            type="button"
                            ref={confirmRef}
                            onClick={() => handleDelete(assessment.id)}
                          >
                            {t('history.delete_yes')}
                          </button>
                          <button
                            className="btn btn--secondary btn--small"
                            type="button"
                            onClick={() => setPendingDelete(null)}
                          >
                            {t('history.delete_cancel')}
                          </button>
                        </p>
                      </div>
                    ) : (
                      <p className="actions">
                        <Link
                          className="btn btn--secondary btn--small"
                          to={`/report/${assessment.id}`}
                        >
                          {t('history.open_report')}
                        </Link>
                        <button
                          className="btn btn--secondary btn--small"
                          type="button"
                          onClick={() => {
                            setStatus(null)
                            setPendingDelete(assessment.id)
                          }}
                        >
                          {t('history.delete')}
                        </button>
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}

/** One cell of the table: the probability and the category of a risk. */
function RiskCell({
  assessment,
  target,
}: {
  assessment: AssessmentSummary
  target: RiskTarget
}) {
  const risk = assessment.risks.find((entry) => entry.target === target)
  if (!risk) {
    return <span className="history__missing">—</span>
  }

  return (
    <>
      <span className="history__probability">{formatProbability(risk.probability)}</span>{' '}
      <RiskBadge category={risk.category} />
    </>
  )
}
