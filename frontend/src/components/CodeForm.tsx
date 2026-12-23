import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../api'
import type { AuthSession } from '../api'
import { letterError } from '../auth/letterError'
import { useSessionStore } from '../auth/SessionContext'
import { t } from '../i18n'

/** The code of a letter that is already on its way (FR-15). A right code starts the session. */
export function CodeForm({
  submitCode,
  requestCode,
  onDone,
}: {
  submitCode: (code: string) => Promise<AuthSession>
  requestCode: () => Promise<unknown>
  onDone?: () => void
}) {
  const store = useSessionStore()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [resent, setResent] = useState(false)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function refuse(message: string) {
    setError(message)
    inputRef.current?.focus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    // People copy the code with spaces around or inside it.
    const digits = code.replace(/\s/g, '')
    if (!/^[0-9]{6}$/.test(digits)) {
      refuse(t('email.code_invalid'))
      return
    }
    setError(null)
    setBusy(true)
    try {
      store.start(await submitCode(digits))
    } catch (cause) {
      const wrong = cause instanceof ApiError && cause.status === 401
      refuse(wrong ? t('email.code_wrong') : letterError(cause))
      setBusy(false)
      return
    }
    onDone?.()
  }

  async function handleResend() {
    setError(null)
    setResent(false)
    setBusy(true)
    try {
      await requestCode()
      setCode('')
      setResent(true)
    } catch (cause) {
      setError(letterError(cause))
    }
    setBusy(false)
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={busy}>
      <div className={`field${error ? ' field--invalid' : ''}`}>
        <label className="field__label" htmlFor="code">
          {t('email.code_label')}
        </label>
        <p className="field__hint" id="code-hint" role="status">
          {t(resent ? 'email.resent' : 'email.check_spam')}
        </p>
        <input
          className="field__input field__input--code"
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          ref={inputRef}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-describedby={error ? 'code-hint code-error' : 'code-hint'}
          aria-invalid={error ? 'true' : undefined}
        />
        {error ? (
          <p className="field__error" id="code-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <button className="btn btn--block" type="submit" disabled={busy}>
        {t(busy ? 'auth.submitting' : 'email.code_submit')}
      </button>
      <p className="code-form__resend">
        <button className="link-button" type="button" disabled={busy} onClick={handleResend}>
          {t('email.resend')}
        </button>
      </p>
    </form>
  )
}
