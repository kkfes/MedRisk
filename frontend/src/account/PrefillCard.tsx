import { useEffect, useState } from 'react'
import { useApi } from '../api/ApiContext'
import { BirthDate } from '../components/BirthDate'
import { t } from '../i18n'

/** The date of birth on the account page: here it can be changed and removed (FR-18). */
export function PrefillCard() {
  const api = useApi()
  const [birthDate, setBirthDate] = useState<string | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let active = true
    api
      .getProfile()
      .then((profile) => {
        if (active) setBirthDate(profile.birth_date)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : t('auth.error'))
      })
    return () => {
      active = false
    }
  }, [api])

  return (
    <section className="card section" aria-labelledby="account-prefill-title">
      <h2 id="account-prefill-title">{t('birth.title')}</h2>
      <p>{t('birth.text')}</p>
      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : birthDate === undefined ? (
        <p className="loading">{t('questionnaire.loading')}</p>
      ) : (
        <BirthDate
          saved={birthDate}
          onSaved={(saved) => {
            setBirthDate(saved)
            setDone(true)
          }}
        />
      )}
      <div role="status">
        {done ? <p className="notice">{t(birthDate ? 'birth.saved' : 'birth.removed')}</p> : null}
      </div>
    </section>
  )
}
