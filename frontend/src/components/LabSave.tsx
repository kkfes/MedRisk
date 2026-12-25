import { History, Save } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api'
import { useApi } from '../api/ApiContext'
import type { Sex } from '../api/types'
import { useSession } from '../auth/SessionContext'
import { t } from '../i18n'
import { toReportInput } from '../labs/history'
import { useLabs } from '../labs/store'
import { EARLIEST_DATE, isPossibleDate, today } from '../labs/takenOn'

/** Saves the values of the page in the account, only when the person asks for it (FR-14). */
export function LabSave({ sex }: { sex: Sex | '' }) {
  const api = useApi()
  const { session } = useSession()
  const [labs, setLabs] = useLabs()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<{ text: string; field: boolean } | null>(null)
  const dateRef = useRef<HTMLInputElement>(null)

  const report = toReportInput(labs, sex)
  if (report.entries.length + report.others.length === 0) return null

  // Without the sex that the page filled in: a report opened again is not a changed one.
  const content = JSON.stringify(toReportInput(labs, ''))
  const isSaved = labs.saved?.content === content

  async function save() {
    setError(null)
    if (!isPossibleDate(report.taken_on)) {
      setError({ text: t('labs.date_error'), field: true })
      dateRef.current?.focus()
      return
    }
    setSaving(true)
    try {
      const { id } = await send()
      setLabs((current) => ({ ...current, saved: { id, content } }))
    } catch (cause) {
      const isCopy = cause instanceof ApiError && cause.status === 409
      setError({
        text: isCopy || !(cause instanceof Error) ? t('labs.save_copy') : cause.message,
        field: false,
      })
    } finally {
      setSaving(false)
    }
  }

  async function send() {
    if (!labs.saved) return api.createLabReport(report)
    try {
      return await api.updateLabReport(labs.saved.id, report)
    } catch (cause) {
      // Deleted in the meantime, for example in another tab.
      if (cause instanceof ApiError && cause.status === 404) return api.createLabReport(report)
      throw cause
    }
  }

  return (
    <section className="card section" aria-labelledby="labs-save-title">
      <h2 id="labs-save-title">{t('labs.save_title')}</h2>
      <p>{t(session ? 'labs.save_text' : 'labs.save_guest')}</p>
      {session ? (
        <>
          <div className={`field labs-date${error?.field ? ' field--invalid' : ''}`}>
            <label className="field__label" htmlFor="labs-date">
              {t('labs.date_label')}
            </label>
            <p className="field__hint" id="labs-date-hint">
              {t('labs.date_hint')}
            </p>
            <input
              className="field__input"
              id="labs-date"
              type="date"
              ref={dateRef}
              min={EARLIEST_DATE}
              max={today()}
              value={labs.takenOn}
              onChange={(event) => {
                const takenOn = event.target.value
                setError(null)
                setLabs((current) => ({ ...current, takenOn }))
              }}
              aria-describedby={error?.field ? 'labs-date-hint labs-date-error' : 'labs-date-hint'}
              aria-invalid={error?.field ? 'true' : undefined}
            />
            {error?.field ? (
              <p className="field__error" id="labs-date-error">
                {error.text}
              </p>
            ) : null}
          </div>
          {error && !error.field ? (
            <p className="disclaimer-top" role="alert">
              {error.text}
            </p>
          ) : null}
          <div role="status">
            {isSaved ? <p className="notice">{t('labs.save_done')}</p> : null}
          </div>
          <p className="actions">
            {isSaved ? (
              <Link className="btn" to="/history/labs">
                <History aria-hidden="true" />
                {t('labs.history_link')}
              </Link>
            ) : (
              <button className="btn" type="button" disabled={saving} aria-busy={saving} onClick={save}>
                <Save aria-hidden="true" />
                {t(labs.saved ? 'labs.save_changes' : 'labs.save_button')}
              </button>
            )}
          </p>
        </>
      ) : (
        <p className="actions">
          <Link className="btn" to="/login" state={{ from: '/labs' }}>
            {t('nav.sign_in')}
          </Link>
          <Link className="btn btn--secondary" to="/register" state={{ from: '/labs' }}>
            {t('nav.register')}
          </Link>
        </p>
      )}
    </section>
  )
}
