import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import { t } from '../i18n'
import { toLabState } from '../labs/history'
import { useLabs } from '../labs/store'
import { usePageTitle } from './usePageTitle'

/** Opens a report that a laboratory sent, with its explanation on the lab page (FR-31). */
export function ReceivedLabPage() {
  const api = useApi()
  const navigate = useNavigate()
  const { id } = useParams()
  const [, setLabs] = useLabs()
  const [error, setError] = useState<string | null>(null)
  usePageTitle(t('labs.title'))

  useEffect(() => {
    let active = true
    async function open() {
      const report = (await api.listLabReports()).find((entry) => entry.id === id)
      if (!active) return
      if (!report) {
        setError(t('laboratory.missing'))
        return
      }
      // Without this note the report only stays new.
      await api.markLabReportOpened(report.id).catch(() => undefined)
      if (!active) return
      setLabs(toLabState(report))
      navigate('/labs', { replace: true, state: { arrived: true } })
    }
    open().catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('labs.history_error'))
    })
    return () => {
      active = false
    }
  }, [api, id, navigate, setLabs])

  return (
    <>
      <h1>{t('labs.title')}</h1>
      {error ? (
        <>
          <p className="disclaimer-top" role="alert">
            {error}
          </p>
          <Link className="btn" to="/history/labs">
            {t('labs.history_title')}
          </Link>
        </>
      ) : (
        <p className="loading">{t('laboratory.opening')}</p>
      )}
    </>
  )
}
