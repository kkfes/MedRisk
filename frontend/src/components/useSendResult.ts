import { useState } from 'react'
import { ApiError } from '../api'
import { useApi } from '../api/ApiContext'
import { useSession } from '../auth/SessionContext'
import { letterError } from '../auth/letterError'
import { getLocale } from '../i18n'

export interface SendResultState {
  step: 'idle' | 'sending' | 'confirming' | 'sent'
  error: string | null
  start: () => void
  /** Sends the result once the address is confirmed. */
  send: () => void
}

/** Sends a stored result by e-mail; an address that is not confirmed gets a code first (FR-15). */
export function useSendResult(id: string | undefined): SendResultState {
  const api = useApi()
  const { session } = useSession()
  const [step, setStep] = useState<SendResultState['step']>('idle')
  const [error, setError] = useState<string | null>(null)

  async function run(confirmed: boolean) {
    if (!id || !session) return
    setError(null)
    setStep('sending')
    try {
      if (confirmed) {
        try {
          await api.emailAssessment(id, getLocale())
          setStep('sent')
          return
        } catch (cause) {
          // 409: the server does not count the address as confirmed, whatever the session says.
          if (!(cause instanceof ApiError && cause.status === 409)) throw cause
        }
      }
      await api.requestCode(session.user.email, getLocale())
      setStep('confirming')
    } catch (cause) {
      setError(letterError(cause))
      setStep('idle')
    }
  }

  return {
    step,
    error,
    start: () => void run(session?.user.email_confirmed === true),
    send: () => void run(true),
  }
}
