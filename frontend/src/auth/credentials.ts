import type { Credentials } from '../api/types'
import { t } from '../i18n'

export type CredentialErrors = Partial<Record<keyof Credentials, string>>

export const PASSWORD_MIN_LENGTH = 8
/** The limit of bcrypt, counted in bytes: a Cyrillic letter takes two. */
export const PASSWORD_MAX_BYTES = 72

/** The problem with an e-mail address, or `null`. */
export function validateEmail(email: string): string | null {
  if (email.trim() === '') {
    return t('auth.email_required')
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : t('auth.email_invalid')
}

/**
 * Checks the sign-in and the registration form. The rules for a new password
 * apply to the registration only: a wrong password at the sign-in is answered
 * by the API, without a hint about its shape.
 */
export function validateCredentials(
  { email, password }: Credentials,
  mode: 'login' | 'register',
): CredentialErrors {
  const errors: CredentialErrors = {}

  const emailError = validateEmail(email)
  if (emailError) {
    errors.email = emailError
  }

  if (password === '') {
    errors.password = t('auth.password_required')
  } else if (mode === 'register') {
    if (password.length < PASSWORD_MIN_LENGTH) {
      errors.password = t('auth.password_short', { min: PASSWORD_MIN_LENGTH })
    } else if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
      errors.password = t('auth.password_long')
    }
  }

  return errors
}
