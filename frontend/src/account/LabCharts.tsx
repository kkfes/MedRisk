import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { LabReport } from '../api/types'
import { LabSignsHint } from '../components/LabSigns'
import { LabTrend } from '../components/LabTrend'
import { t } from '../i18n'
import { buildSeries, comparedSeries } from '../labs/history'
import { usePerson } from '../labs/person'
import { seriesName } from '../labs/text'

/** More charts than this would hide the rest of the account page. */
const SHOWN = 4

/** The lab values over time (FR-14); the history of lab results has all of them. */
export function LabCharts() {
  const api = useApi()
  const person = usePerson()
  const [reports, setReports] = useState<LabReport[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .listLabReports()
      .then((list) => {
        if (active) setReports(list)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : t('labs.history_error'))
      })
    return () => {
      active = false
    }
  }, [api])

  const compared = comparedSeries(buildSeries(reports ?? [], person))
  const hint =
    reports === null
      ? t('labs.history_loading')
      : reports.length === 0
        ? t('labs.history_empty')
        : reports.length === 1
          ? t('labs.history_one')
          : t('labs.history_nothing')

  return (
    <section className="section" aria-labelledby="lab-charts-title">
      <h2 id="lab-charts-title">{t('labs.charts_title')}</h2>
      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : compared.length === 0 ? (
        <p className="notice">{hint}</p>
      ) : (
        <>
          <LabSignsHint reports={reports ?? []} />
          <p>{t('labs.charts_intro')}</p>
          <div className="chart-grid chart-grid--wide">
            {compared.slice(0, SHOWN).map(({ series }) => (
              <article className="card chart-card" key={series.key}>
                <h3>{seriesName(series)}</h3>
                <LabTrend series={series} />
              </article>
            ))}
          </div>
        </>
      )}
      <p>
        {reports?.length === 0 ? (
          <Link to="/labs">{t('labs.history_add')}</Link>
        ) : (
          <Link to="/history/labs">
            {compared.length > SHOWN
              ? t('labs.charts_all', { count: compared.length })
              : t('labs.history_open')}
          </Link>
        )}
      </p>
    </section>
  )
}
