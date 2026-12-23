import { useState } from 'react'
import { useApi } from '../api/ApiContext'
import { useSession, useSessionStore } from '../auth/SessionContext'
import { t } from '../i18n'
import { EMPTY_DRAFT, useDraft } from '../questionnaire/draft'
import { formatDate } from '../risk/trend'
import { usePageTitle } from './usePageTitle'

/** The account of the signed-in user and its deletion (FR-05, NFR-04). */
export function AccountPage() {
  const api = useApi()
  const store = useSessionStore()
  const { session } = useSession()
  const [, setDraft] = useDraft()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  usePageTitle(t('account.title'))

  async function handleDelete() {
    setError(null)
    setDeleting(true)
    try {
      await api.deleteAccount()
      setDraft(EMPTY_DRAFT)
      store.end('account_deleted')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('auth.error'))
      setDeleting(false)
    }
  }

  return (
    <>
      <h1>{t('account.title')}</h1>
      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : null}

      {session ? (
        <dl className="card definition-list">
          <dt>{t('account.email')}</dt>
          <dd>{session.user.email}</dd>
          <dt>{t('account.created')}</dt>
          <dd>{formatDate(session.user.created_at)}</dd>
        </dl>
      ) : null}

      <section className="card section" aria-labelledby="account-title">
        <h2 id="account-title">{t('history.account_title')}</h2>
        <p>{t('history.account_intro')}</p>
        {confirming ? (
          <>
            <p className="disclaimer-top" role="alert">
              {t('history.delete_account_confirm')}
            </p>
            <p className="actions">
              <button
                className="btn btn--danger"
                type="button"
                autoFocus
                disabled={deleting}
                onClick={handleDelete}
              >
                {t('history.delete_account_yes')}
              </button>
              <button
                className="btn btn--secondary"
                type="button"
                onClick={() => setConfirming(false)}
              >
                {t('history.delete_cancel')}
              </button>
            </p>
          </>
        ) : (
          <button
            className="btn btn--secondary"
            type="button"
            onClick={() => setConfirming(true)}
          >
            {t('history.delete_account')}
          </button>
        )}
      </section>
    </>
  )
}
