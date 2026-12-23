import { Mail } from 'lucide-react'
import { useApi } from '../api/ApiContext'
import { getLocale, t } from '../i18n'
import { CodeForm } from './CodeForm'
import type { SendResultState } from './useSendResult'

/** The button of the report that sends the result to the address of the account (FR-15). */
export function SendButton({ state }: { state: SendResultState }) {
  return (
    <button
      className="btn btn--secondary"
      type="button"
      disabled={state.step === 'sending' || state.step === 'confirming'}
      onClick={state.start}
    >
      <Mail aria-hidden="true" />
      {t(state.step === 'sending' ? 'email.sending' : 'email.send_result')}
    </button>
  )
}

/** What happened after the click, and the code while the address is not confirmed. */
export function SendStatus({ state, email }: { state: SendResultState; email: string }) {
  const api = useApi()
  if (state.error) {
    return (
      <p className="disclaimer-top" role="alert">
        {state.error}
      </p>
    )
  }
  if (state.step === 'sent') {
    return (
      <p className="notice" role="status">
        {t('email.result_sent', { email })}
      </p>
    )
  }
  if (state.step === 'confirming') {
    return (
      <section className="card confirm-email" aria-labelledby="confirm-title">
        <h2 id="confirm-title">{t('email.confirm_title')}</h2>
        <p>{t('email.confirm_intro', { email })}</p>
        <CodeForm
          submitCode={(code) => api.loginWithCode(email, code)}
          requestCode={() => api.requestCode(email, getLocale())}
          onDone={state.send}
        />
      </section>
    )
  }
  return null
}
