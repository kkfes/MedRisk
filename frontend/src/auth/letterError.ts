import { ApiError } from '../api'
import { t } from '../i18n'

/** What the visitor reads after a failed request for a letter. */
export function letterError(cause: unknown): string {
  if (cause instanceof ApiError && cause.status >= 500 && cause.message !== t('email.demo')) {
    return t('email.unavailable')
  }
  return cause instanceof Error ? cause.message : t('auth.error')
}
