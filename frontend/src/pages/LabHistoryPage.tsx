import { FlaskConical, Info, Stethoscope } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { LabReport } from '../api/types'
import { HistoryHeader } from '../components/HistoryHeader'
import { LabSigns } from '../components/LabSigns'
import { LabStatusBadge } from '../components/LabStatusBadge'
import { LabTrend } from '../components/LabTrend'
import { LabVariation, VariationMethod } from '../components/LabVariation'
import { formatNumber, t } from '../i18n'
import { unitText } from '../i18n/serverText'
import {
  buildSeries,
  comparedSeries,
  difference,
  exactPoints,
  hasMixedSex,
  toLabState,
  type ComparedSeries,
} from '../labs/history'
import { usePerson, type Person } from '../labs/person'
import { useLabs } from '../labs/store'
import { formatDay, rangeText, seriesName } from '../labs/text'
import { usePageTitle } from './usePageTitle'

/** The saved laboratory reports and how every test changed between them (FR-14, FR-20). */
export function LabHistoryPage() {
  const api = useApi()
  const navigate = useNavigate()
  const [, setLabs] = useLabs()
  const person = usePerson()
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
    if (report.is_new) {
      navigate(`/labs/received/${report.id}`)
      return
    }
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
          <LabSigns reports={reports} />
          <Changes reports={reports} person={person} />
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
                    <th scope="row">
                      {formatDay(report.taken_on)}
                      {report.received_from ? (
                        <span className="labs-history__source">
                          {t('laboratory.badge')}
                          {report.is_new ? ` · ${t('laboratory.badge_new')}` : ''}
                        </span>
                      ) : null}
                    </th>
                    <td data-label={t('labs.reports_values')}>
                      {report.entries.length + report.others.length}
                    </td>
                    <td data-label={t('labs.reports_outside')}>{outsideCount(report, reports, person)}</td>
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
              <Link className="btn btn--secondary" to="/doctor">
                <Stethoscope aria-hidden="true" />
                {t('doctor.open')}
              </Link>
            </p>
          </section>
        </>
      )}
    </>
  )
}

/** The number of values outside, with the ranges that the comparison uses. */
function outsideCount(report: LabReport, reports: LabReport[], person: Person): number {
  return buildSeries(reports, person)
    .flatMap(({ points }) => points)
    .filter(({ reportId, status }) => reportId === report.id && status && status !== 'normal').length
}

function Changes({ reports, person }: { reports: LabReport[]; person: Person }) {
  if (reports.length < 2) {
    return (
      <p className="note" role="note">
        <Info aria-hidden="true" />
        <span>{t('labs.history_one')}</span>
      </p>
    )
  }
  const all = buildSeries(reports, person)
  const compared = comparedSeries(all)
  const returned = compared.filter(({ change }) => change === 'returned')
  const steady = compared.filter(({ change }) => change === 'normal' || change === 'unknown')
  const attention = compared.filter((item) => !returned.includes(item) && !steady.includes(item))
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
      {compared.length > 0 ? <VariationMethod /> : null}
    </>
  )
}

function Cards({ items }: { items: ComparedSeries[] }) {
  return (
    <div className="risk-grid labs-history__cards">
      {items.map((item) => (
        <ChangeCard key={item.series.key} {...item} />
      ))}
    </div>
  )
}

function ChangeCard({ series, change }: ComparedSeries) {
  const [before, last] = exactPoints(series).slice(-2)
  const unit = unitText(series.unit)
  const step = difference(before.value, last.value)
  const id = `change-${series.key}`
  return (
    <article className="card finding" aria-labelledby={id}>
      <div className="finding__head">
        <h3 id={id}>{seriesName(series)}</h3>
        {last.status ? <LabStatusBadge status={last.status} /> : null}
      </div>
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
      <LabVariation series={series} />
      <LabTrend series={series} />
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
