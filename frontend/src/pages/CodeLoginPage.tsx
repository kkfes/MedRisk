import { Mail } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import { useSession } from '../auth/SessionContext'
import { validateEmail } from '../auth/credentials'
import { letterError } from '../auth/letterError'
import { CodeForm } from '../components/CodeForm'
import { getLocale, t } from '../i18n'
import { usePageTitle } from './usePageTitle'

/** The sign-in without a password (FR-15): first the e-mail, then the code from the letter. */
export function CodeLoginPage() {
  const api = useApi()
  const { session } = useSession()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  usePageTitle(t('email.login_title'))

  if (session) {
    return <Navigate to={from ?? '/history'} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const found = validateEmail(email)
    setError(found)
    if (found) {
      emailRef.current?.focus()
      return
    }
    setSubmitting(true)
    try {
      await api.requestCode(email.trim(), getLocale())
      setSentTo(email.trim())
    } catch (cause) {
      setError(letterError(cause))
    }
    setSubmitting(false)
  }

  return (
    <div className="auth">
      <span className="icon-tile icon-tile--large" aria-hidden="true">
        <Mail />
      </span>
      <h1>{t('email.login_title')}</h1>
      <p role="status">
        {sentTo ? t('email.sent', { email: sentTo }) : t('email.login_intro')}
      </p>

      {sentTo ? (
        <div className="card">
          <CodeForm
            submitCode={(code) => api.loginWithCode(sentTo, code)}
            requestCode={() => api.requestCode(sentTo, getLocale())}
          />
        </div>
      ) : (
        <form className="card" noValidate onSubmit={handleSubmit} aria-busy={submitting}>
          <div className={`field${error ? ' field--invalid' : ''}`}>
            <label className="field__label" htmlFor="email">
              {t('auth.email_label')}
            </label>
            <input
              className="field__input"
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              ref={emailRef}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-describedby={error ? 'email-error' : undefined}
              aria-invalid={error ? 'true' : undefined}
            />
            {error ? (
              <p className="field__error" id="email-error" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <button className="btn btn--block" type="submit" disabled={submitting}>
            {t(submitting ? 'auth.submitting' : 'email.get_code')}
          </button>
        </form>
      )}

      {sentTo ? (
        <p>
          <button className="link-button" type="button" onClick={() => setSentTo(null)}>
            {t('email.other_address')}
          </button>
        </p>
      ) : null}
      <p>
        <Link to="/login" state={location.state}>
          {t('email.password_link')}
        </Link>
      </p>
    </div>
  )
}
