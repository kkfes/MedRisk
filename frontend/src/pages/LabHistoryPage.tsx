import { FlaskConical, Info } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { LabReport } from '../api/types'
import { HistoryHeader } from '../components/HistoryHeader'
import { LabStatusBadge } from '../components/LabStatusBadge'
import { LabTrend } from '../components/LabTrend'
import { formatNumber, t } from '../i18n'
import { unitText } from '../i18n/serverText'
import {
  buildSeries,
  compareLast,
  difference,
  exactPoints,
  hasMixedSex,
  toLabState,
  type LabChange,
  type LabSeries,
} from '../labs/history'
import { useLabs } from '../labs/store'
import { formatDay, otherName, rangeText } from '../labs/text'
import { usePageTitle } from './usePageTitle'

/** What a person should look at first stands first. */
const ATTENTION: LabChange[] = ['left', 'further', 'outside', 'closer']
const STEADY: LabChange[] = ['normal', 'unknown']

/** The saved laboratory reports and how every test changed between them (FR-14). */
export function LabHistoryPage() {
  const api = useApi()
  const navigate = useNavigate()
  const [, setLabs] = useLabs()
  const [reports, setReports] = useState<LabReport[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  usePageTitle(t('labs.history_title'))

  useEffect(() => {
    let active = true
    api
      .listLabReports()
      .then((list) => {
        if (active) setReports(list)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setFailed(true)
        setError(cause instanceof Error ? cause.message : t('labs.history_error'))
      })
    return () => {
      active = false
    }
  }, [api])

  useEffect(() => {
    if (pendingDelete) confirmRef.current?.focus()
  }, [pendingDelete])

  async function handleDelete(id: string) {
    setError(null)
    try {
      await api.deleteLabReport(id)
      setReports((current) => (current ?? []).filter((report) => report.id !== id))
      setLabs((current) => (current.saved?.id === id ? { ...current, saved: null } : current))
      setStatus(t('labs.report_deleted'))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('history.delete_error'))
    }
    setPendingDelete(null)
  }

  function open(report: LabReport) {
    setLabs(toLabState(report))
    navigate('/labs')
  }

  return (
    <>
      <HistoryHeader intro={t('labs.history_intro')} />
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

      {reports === null ? (
        failed ? null : <p className="loading">{t('labs.history_loading')}</p>
      ) : reports.length === 0 ? (
        <div className="card empty">
          <span className="icon-tile icon-tile--large" aria-hidden="true">
            <FlaskConical />
          </span>
          <p>{t('labs.history_empty')}</p>
          <Link className="btn" to="/labs">
            {t('labs.history_add')}
          </Link>
        </div>
      ) : (
        <>
          <Changes reports={reports} />
          <section className="card section" aria-labelledby="lab-reports-title">
            <h2 id="lab-reports-title">{t('labs.reports_title')}</h2>
            <table className="result-table history-table">
              <caption>{t('labs.reports_caption')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('labs.date_label')}</th>
                  <th scope="col">{t('labs.reports_values')}</th>
                  <th scope="col">{t('labs.reports_outside')}</th>
                  <th scope="col">{t('labs.column_actions')}</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id}>
                    <th scope="row">{formatDay(report.taken_on)}</th>
                    <td data-label={t('labs.reports_values')}>
                      {report.entries.length + report.others.length}
                    </td>
                    <td data-label={t('labs.reports_outside')}>{outsideCount(report, reports)}</td>
                    <td>
                      {pendingDelete === report.id ? (
                        <div className="history__confirm">
                          <p>{t('labs.report_delete_confirm')}</p>
                          <p className="actions">
                            <button
                              className="btn btn--danger btn--small"
                              type="button"
                              ref={confirmRef}
                              onClick={() => handleDelete(report.id)}
                            >
                              {t('labs.report_delete_yes')}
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
                          <button
                            className="btn btn--secondary btn--small"
                            type="button"
                            onClick={() => open(report)}
                          >
                            {t('labs.report_open')}
                          </button>
                          <button
                            className="btn btn--secondary btn--small"
                            type="button"
                            onClick={() => {
                              setStatus(null)
                              setPendingDelete(report.id)
                            }}
                          >
                            {t('labs.remove')}
                          </button>
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="actions labs-history__add">
              <Link className="btn" to="/labs">
                {t('labs.history_add')}
              </Link>
            </p>
          </section>
        </>
      )}
    </>
  )
}

/** The number of values outside, with the ranges that the comparison uses. */
function outsideCount(report: LabReport, reports: LabReport[]): number {
  return buildSeries(reports)
    .flatMap(({ points }) => points)
    .filter(({ reportId, status }) => reportId === report.id && status && status !== 'normal').length
}

function Changes({ reports }: { reports: LabReport[] }) {
  if (reports.length < 2) {
    return (
      <p className="note" role="note">
        <Info aria-hidden="true" />
        <span>{t('labs.history_one')}</span>
      </p>
    )
  }
  const all = buildSeries(reports)
  const compared = all
    .filter((series) => exactPoints(series).length > 1)
    .map((series) => ({ series, change: compareLast(exactPoints(series)) }))
  const group = (changes: LabChange[]) =>
    changes.flatMap((change) => compared.filter((item) => item.change === change))
  const [attention, returned, steady] = [group(ATTENTION), group(['returned']), group(STEADY)]
  const single = all.length - compared.length

  return (
    <>
      <p className="note" role="note">
        <Info aria-hidden="true" />
        <span>
          {t('labs.history_note')}
          {hasMixedSex(reports) ? ` ${t('labs.history_mixed')}` : ''}
        </span>
      </p>
      {compared.length === 0 ? <p className="notice">{t('labs.history_nothing')}</p> : null}
      {attention.length > 0 ? (
        <section className="section" aria-labelledby="lab-attention">
          <h2 id="lab-attention">{t('labs.group_attention', { count: attention.length })}</h2>
          <Cards items={attention} />
        </section>
      ) : null}
      {returned.length > 0 ? (
        <section className="section" aria-labelledby="lab-returned">
          <h2 id="lab-returned">{t('labs.group_returned', { count: returned.length })}</h2>
          <Cards items={returned} />
        </section>
      ) : null}
      {steady.length > 0 ? (
        <details className="section labs-history__steady" open={attention.length + returned.length === 0}>
          <summary>{t('labs.group_steady', { count: steady.length })}</summary>
          <Cards items={steady} />
        </details>
      ) : null}
      {single > 0 && compared.length > 0 ? (
        <p className="field__hint labs-history__single">{t('labs.history_single', { count: single })}</p>
      ) : null}
    </>
  )
}

function Cards({ items }: { items: Array<{ series: LabSeries; change: LabChange }> }) {
  return (
    <div className="risk-grid labs-history__cards">
      {items.map((item) => (
        <ChangeCard key={item.series.key} {...item} />
      ))}
    </div>
  )
}

function ChangeCard({ series, change }: { series: LabSeries; change: LabChange }) {
  const points = exactPoints(series)
  const [before, last] = points.slice(-2)
  const name = series.testId ? t(`labs.${series.testId}`) : otherName(series)
  const unit = unitText(series.unit)
  const step = difference(before.value, last.value)
  const id = `change-${series.key}`
  return (
    <article className="card finding" aria-labelledby={id}>
      <div className="finding__head">
        <h3 id={id}>{name}</h3>
        {last.status ? <LabStatusBadge status={last.status} /> : null}
      </div>
      <p className="finding__value">
        <strong>{formatNumber(last.value)}</strong> {unit}
      </p>
      <p>
        <strong>{t(`labs.change_${change}`)}.</strong>{' '}
        {step === 0
          ? t('labs.change_same', { date: formatDay(before.takenOn) })
          : t(step > 0 ? 'labs.change_up' : 'labs.change_down', {
              step: Math.abs(step),
              before: before.value,
              date: formatDay(before.takenOn),
            })}
      </p>
      <LabTrend
        points={points}
        unit={series.unit}
        summary={t('labs.trend_label', {
          test: name,
          count: points.length,
          from: formatDay(points[0].takenOn),
          to: formatDay(last.takenOn),
        })}
      />
      {points.some(({ range }) => range) ? (
        <p className="lab-trend__legend">
          <span aria-hidden="true" />
          {t('labs.trend_range')}
        </p>
      ) : null}
      <details className="labs-history__values">
        <summary>{t('labs.trend_values')}</summary>
        <ul>
          {[...series.points].reverse().map(({ reportId, takenOn, printed, value, range }) => (
            <li key={reportId}>
              <strong>{formatDay(takenOn)}</strong>
              <span>
                {`${formatNumber(printed.value)} ${unitText(printed.unit)}`}
                {printed.unit !== series.unit && value !== null
                  ? ` = ${formatNumber(value)} ${unit}`
                  : ''}
                {range ? `, ${t('labs.trend_norm', { range: rangeText(range) })}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </article>
  )
}
