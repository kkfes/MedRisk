import { FlaskConical } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { LabConnection } from '../api/types'
import { t } from '../i18n'
import { formatDate } from '../risk/trend'

/** The consent to receive results from the laboratory, the code for it and its end (FR-31). */
export function LabConnectionCard() {
  const api = useApi()
  const [connection, setConnection] = useState<LabConnection | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ended, setEnded] = useState(false)

  useEffect(() => {
    let active = true
    api
      .getLabConnection()
      .then((loaded) => {
        if (active) setConnection(loaded)
      })
      // The rest of the account works without this card.
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [api])

  // A connection made before stays in reach when the server no longer has a laboratory.
  if (!connection || (!connection.available && !connection.code && !ended)) return null
  const { code, consented_at } = connection

  async function change(action: () => Promise<LabConnection>) {
    setBusy(true)
    setError(null)
    setEnded(false)
    try {
      const changed = await action()
      setConnection(changed)
      setEnded(changed.code === null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('laboratory.error'))
    } finally {
      setBusy(false)
    }
  }

  async function disconnect(current: LabConnection): Promise<LabConnection> {
    await api.disconnectLab()
    return { ...current, code: null, consented_at: null }
  }

  return (
    <section className="card section" aria-labelledby="laboratory-title">
      <span className="icon-tile icon-tile--blue" aria-hidden="true">
        <FlaskConical />
      </span>
      <h2 id="laboratory-title">{t('laboratory.title')}</h2>
      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : null}
      <div role="status">
        {ended ? <p className="notice">{t('laboratory.disconnected')}</p> : null}
        {code ? (
          <>
            <p className="lab-code">
              <span>{t('laboratory.code_label')}</span>
              <strong>{`${code.slice(0, 4)} ${code.slice(4)}`}</strong>
            </p>
            <p>{t('laboratory.code_hint')}</p>
          </>
        ) : null}
      </div>
      {code ? (
        <>
          <p>{t('laboratory.notify')}</p>
          <p className="field__hint">
            {consented_at ? t('laboratory.since', { date: formatDate(consented_at) }) : null}
          </p>
          <p className="actions">
            <Link className="btn" to="/app">
              {t('laboratory.notify_link')}
            </Link>
            <button
              className="btn btn--secondary"
              type="button"
              disabled={busy}
              onClick={() => change(() => disconnect(connection))}
            >
              {t('laboratory.disconnect')}
            </button>
          </p>
        </>
      ) : (
        <>
          <p>{t('laboratory.text')}</p>
          <h3>{t('laboratory.consent_title')}</h3>
          <ul>
            <li>{t('laboratory.consent_stored')}</li>
            <li>{t('laboratory.consent_code')}</li>
            <li>{t('laboratory.consent_notice')}</li>
            <li>{t('laboratory.consent_end')}</li>
          </ul>
          <button
            className="btn"
            type="button"
            disabled={busy}
            onClick={() => change(() => api.connectLab())}
          >
            {t('laboratory.connect')}
          </button>
        </>
      )}
    </section>
  )
}
