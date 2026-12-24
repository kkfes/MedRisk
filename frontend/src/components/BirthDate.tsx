import { useRef, useState } from 'react'
import { useApi } from '../api/ApiContext'
import { t } from '../i18n'
import { ageOn } from '../questionnaire/prefill'
import { QUESTIONS, type NumberQuestion } from '../questionnaire/questions'

const { min: MIN_AGE, max: MAX_AGE } = QUESTIONS.find(({ id }) => id === 'age') as NumberQuestion

function isPossible(birthDate: string): boolean {
  if (!birthDate) return false
  const age = ageOn(birthDate, new Date())
  return age >= MIN_AGE && age <= MAX_AGE
}

/** The field for the date of birth, from which the questionnaire fills in the age (FR-18). */
export function BirthDate({
  saved = null,
  onSaved,
}: {
  saved?: string | null
  onSaved: (birthDate: string | null) => void
}) {
  const api = useApi()
  const [value, setValue] = useState(saved ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ text: string; field: boolean } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function save(birthDate: string | null) {
    setError(null)
    if (birthDate !== null && !isPossible(birthDate)) {
      setError({ text: t('birth.error', { min: MIN_AGE, max: MAX_AGE }), field: true })
      inputRef.current?.focus()
      return
    }
    setBusy(true)
    try {
      await api.saveProfile({ birth_date: birthDate })
      setBusy(false)
      if (birthDate === null) setValue('')
      onSaved(birthDate)
    } catch (cause) {
      setError({ text: cause instanceof Error ? cause.message : t('auth.error'), field: false })
      setBusy(false)
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void save(value)
      }}
    >
      <div className={`field birth-date${error?.field ? ' field--invalid' : ''}`}>
        <label className="field__label" htmlFor="birth-date">
          {t('birth.label')}
        </label>
        <input
          className="field__input"
          id="birth-date"
          type="date"
          autoComplete="bday"
          ref={inputRef}
          value={value}
          onChange={(event) => {
            setError(null)
            setValue(event.target.value)
          }}
          aria-describedby={error?.field ? 'birth-date-error' : undefined}
          aria-invalid={error?.field ? 'true' : undefined}
        />
        {error?.field ? (
          <p className="field__error" id="birth-date-error">
            {error.text}
          </p>
        ) : null}
      </div>
      {error && !error.field ? (
        <p className="disclaimer-top" role="alert">
          {error.text}
        </p>
      ) : null}
      <p className="actions">
        <button className="btn btn--secondary" type="submit" disabled={busy || value === (saved ?? '')}>
          {t('birth.save')}
        </button>
        {saved ? (
          <button
            className="btn btn--secondary"
            type="button"
            disabled={busy}
            onClick={() => void save(null)}
          >
            {t('birth.remove')}
          </button>
        ) : null}
      </p>
    </form>
  )
}
