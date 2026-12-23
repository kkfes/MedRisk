import { Mail, UserRound } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ApiError } from '../api'
import { useApi } from '../api/ApiContext'
import type { Credentials } from '../api/types'
import { useSession, useSessionStore } from '../auth/SessionContext'
import {
  PASSWORD_MIN_LENGTH,
  validateCredentials,
  type CredentialErrors,
} from '../auth/credentials'
import { CodeForm } from '../components/CodeForm'
import { getLocale, t } from '../i18n'
import { usePageTitle } from './usePageTitle'

function errorText(cause: unknown): string {
  return cause instanceof Error ? cause.message : t('auth.error')
}

/** The sign-in and the registration (FR-05): the same two fields, other rules. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const api = useApi()
  const store = useSessionStore()
  const { session, notice } = useSession()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [errors, setErrors] = useState<CredentialErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  /** The new account whose code is on its way (FR-15). */
  const [confirming, setConfirming] = useState<Credentials | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const isLogin = mode === 'login'
  usePageTitle(t(isLogin ? 'auth.login_title' : 'auth.register_title'))

  if (session) {
    return <Navigate to={from ?? (isLogin ? '/history' : '/assessment')} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) {
      return
    }

    const found = validateCredentials({ email, password }, mode)
    setErrors(found)
    setFormError(null)
    if (found.email || found.password) {
      ;(found.email ? emailRef : passwordRef).current?.focus()
      return
    }

    setSubmitting(true)
    try {
      const credentials = { email: email.trim(), password }
      if (isLogin) {
        store.start(await api.login(credentials))
        return
      }
      const { code_required } = await api.requestRegistrationCode(credentials.email, getLocale())
      if (code_required) {
        setConfirming(credentials)
        setSubmitting(false)
      } else {
        store.start(await api.register(credentials))
      }
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : null
      if (isLogin && status === 401) {
        setFormError(t('auth.login_failed'))
      } else if (isLogin && status === 403) {
        setFormError(t('auth.deactivated'))
      } else if (!isLogin && status === 409) {
        setErrors({ email: t('auth.email_taken') })
        emailRef.current?.focus()
      } else {
        setFormError(!isLogin && status === 502 ? t('email.refused') : errorText(cause))
      }
      setSubmitting(false)
    }
  }

  if (confirming) {
    return (
      <div className="auth">
        <span className="icon-tile icon-tile--large" aria-hidden="true">
          <Mail />
        </span>
        <h1>{t('email.confirm_title')}</h1>
        <p role="status">{t('email.register_intro', { email: confirming.email })}</p>
        <div className="card">
          <CodeForm
            submitCode={(code) => api.register(confirming, code)}
            requestCode={() => api.requestRegistrationCode(confirming.email, getLocale())}
          />
        </div>
        <p>
          <button className="link-button" type="button" onClick={() => setConfirming(null)}>
            {t('email.other_address')}
          </button>
        </p>
      </div>
    )
  }

  return (
    <div className="auth">
      <span className="icon-tile icon-tile--large" aria-hidden="true">
        <UserRound />
      </span>
      <h1>{t(isLogin ? 'auth.login_title' : 'auth.register_title')}</h1>
      <p>{t(isLogin ? 'auth.login_intro' : 'auth.register_intro')}</p>
      {from && !notice ? <p className="notice">{t('auth.from_notice')}</p> : null}

      <form className="card" noValidate onSubmit={handleSubmit} aria-busy={submitting}>
        {formError ? (
          <p className="disclaimer-top" role="alert">
            {formError}
          </p>
        ) : null}

        <div className={`field${errors.email ? ' field--invalid' : ''}`}>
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
            aria-describedby={errors.email ? 'email-error' : undefined}
            aria-invalid={errors.email ? 'true' : undefined}
          />
          {errors.email ? (
            <p className="field__error" id="email-error">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className={`field${errors.password ? ' field--invalid' : ''}`}>
          <div className="field__label-row">
            <label className="field__label" htmlFor="password">
              {t('auth.password_label')}
            </label>
            <button
              className="link-button"
              type="button"
              onClick={() => setPasswordVisible((visible) => !visible)}
            >
              {t(passwordVisible ? 'auth.password_hide' : 'auth.password_show')}
            </button>
          </div>
          {isLogin ? null : (
            <p className="field__hint" id="password-hint">
              {t('auth.password_hint', { min: PASSWORD_MIN_LENGTH })}
            </p>
          )}
          <input
            className="field__input"
            id="password"
            name="password"
            type={passwordVisible ? 'text' : 'password'}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            ref={passwordRef}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-describedby={
              [isLogin ? '' : 'password-hint', errors.password ? 'password-error' : '']
                .filter(Boolean)
                .join(' ') || undefined
            }
            aria-invalid={errors.password ? 'true' : undefined}
          />
          {errors.password ? (
            <p className="field__error" id="password-error">
              {errors.password}
            </p>
          ) : null}
        </div>

        {api.mode === 'mock' ? <p className="field__hint">{t('auth.demo_note')}</p> : null}

        <button className="btn btn--block" type="submit" disabled={submitting} aria-busy={submitting}>
          {submitting
            ? t('auth.submitting')
            : t(isLogin ? 'auth.login_submit' : 'auth.register_submit')}
        </button>
      </form>

      {isLogin ? (
        <p>
          <Link to="/login/code" state={location.state}>
            {t('email.login_link')}
          </Link>
        </p>
      ) : null}
      <p>
        {t(isLogin ? 'auth.login_other' : 'auth.register_other')}{' '}
        <Link to={isLogin ? '/register' : '/login'} state={location.state}>
          {t(isLogin ? 'auth.register_title' : 'auth.login_title')}
        </Link>
      </p>
      <p>
        <Link to="/assessment">{t('auth.guest')}</Link>
      </p>
    </div>
  )
}
