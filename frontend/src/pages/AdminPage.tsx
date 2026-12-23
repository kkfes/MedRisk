import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useApi } from '../api/ApiContext'
import type { AdminModel, AdminUser, AdminUserPage } from '../api/types'
import { useSession } from '../auth/SessionContext'
import { formatNumber, t } from '../i18n'
import { serverText } from '../i18n/serverText'
import { riskTargetTitle } from '../risk/format'
import { formatDate } from '../risk/trend'
import { usePageTitle } from './usePageTitle'

const PAGE_SIZE = 20

/** The administration (FR-08): accounts and model versions, without health data. */
export function AdminPage() {
  const { session } = useSession()
  usePageTitle(t('admin.title'))

  return (
    <>
      <h1>{t('admin.title')}</h1>
      {/* Only a hint for the visitor: the API checks the role on every request. */}
      {session?.user.role === 'admin' ? (
        <>
          <p className="lead">{t('admin.intro')}</p>
          <Accounts ownId={session.user.id} />
          <Models />
        </>
      ) : (
        <p className="notice">{t('admin.forbidden')}</p>
      )}
    </>
  )
}

function messageOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : t('admin.error')
}

function Accounts({ ownId }: { ownId: string }) {
  const api = useApi()
  const [searchText, setSearchText] = useState('')
  const [query, setQuery] = useState({ search: '', limit: PAGE_SIZE, offset: 0 })
  const [page, setPage] = useState<AdminUserPage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let active = true
    api
      .listUsers(query)
      .then((loaded) => {
        if (active) {
          setPage(loaded)
          setError(null)
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(messageOf(cause))
      })
    return () => {
      active = false
    }
  }, [api, query])

  useEffect(() => {
    if (pending) {
      confirmRef.current?.focus()
    }
  }, [pending])

  function show(changes: Partial<typeof query>) {
    setPending(null)
    setStatus(null)
    setQuery((current) => ({ ...current, ...changes }))
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    show({ search: searchText.trim(), offset: 0 })
  }

  async function setActive(user: AdminUser, active: boolean) {
    setError(null)
    setStatus(null)
    setSaving(true)
    try {
      const changed = await api.setUserActive(user.id, active)
      setPage(
        (current) =>
          current && {
            ...current,
            items: current.items.map((item) => (item.id === changed.id ? changed : item)),
          },
      )
      setStatus(t(active ? 'admin.activated' : 'admin.deactivated', { email: user.email }))
    } catch (cause) {
      setError(messageOf(cause))
    }
    setPending(null)
    setSaving(false)
  }

  const end = page ? query.offset + page.items.length : 0

  return (
    <section className="card section" aria-labelledby="users-title">
      <h2 id="users-title">{t('admin.users_title')}</h2>

      <form className="admin-search" role="search" onSubmit={handleSearch}>
        <div className="field">
          <label className="field__label" htmlFor="user-search">
            {t('admin.search_label')}
          </label>
          <input
            className="field__input"
            id="user-search"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
        <button className="btn btn--secondary" type="submit">
          {t('admin.search_submit')}
        </button>
      </form>

      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : null}
      {status ? (
        <p className="notice" role="status">
          {status}
        </p>
      ) : null}

      {page === null ? (
        error ? null : (
          <p className="loading">{t('admin.loading')}</p>
        )
      ) : page.items.length === 0 ? (
        <p>{t('admin.users_empty')}</p>
      ) : (
        <table className="result-table history-table admin-table">
          <caption>
            {t('admin.users_caption', { from: query.offset + 1, to: end, total: page.total })}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t('admin.column_email')}</th>
              <th scope="col">{t('admin.column_created')}</th>
              <th scope="col">{t('admin.column_assessments')}</th>
              <th scope="col">{t('admin.column_status')}</th>
              <th scope="col">{t('admin.column_actions')}</th>
            </tr>
          </thead>
          <tbody>
            {page.items.map((user) => (
              <tr key={user.id}>
                <th scope="row">
                  {user.email}
                  {user.role === 'admin' ? (
                    <span className="admin-table__note">{t('admin.role_admin')}</span>
                  ) : null}
                </th>
                <td data-label={t('admin.column_created')}>{formatDate(user.created_at)}</td>
                <td data-label={t('admin.column_assessments')}>{user.assessments}</td>
                <td data-label={t('admin.column_status')}>
                  {t(user.is_active ? 'admin.active' : 'admin.inactive')}
                </td>
                <td>
                  {user.id === ownId ? (
                    t('admin.own_account')
                  ) : pending === user.id ? (
                    <div className="history__confirm">
                      <p>{t('admin.deactivate_confirm')}</p>
                      <p className="actions">
                        <button
                          className="btn btn--danger btn--small"
                          type="button"
                          ref={confirmRef}
                          disabled={saving}
                          onClick={() => setActive(user, false)}
                        >
                          {t('admin.deactivate_yes')}
                        </button>
                        <button
                          className="btn btn--secondary btn--small"
                          type="button"
                          onClick={() => setPending(null)}
                        >
                          {t('admin.cancel')}
                        </button>
                      </p>
                    </div>
                  ) : (
                    <button
                      className="btn btn--secondary btn--small"
                      type="button"
                      disabled={saving}
                      aria-label={t(
                        user.is_active ? 'admin.deactivate_label' : 'admin.activate_label',
                        { email: user.email },
                      )}
                      onClick={() => {
                        setStatus(null)
                        if (user.is_active) {
                          setPending(user.id)
                        } else {
                          void setActive(user, true)
                        }
                      }}
                    >
                      {t(user.is_active ? 'admin.deactivate' : 'admin.activate')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {page && (query.offset > 0 || end < page.total) ? (
        <nav className="actions admin-pages" aria-label={t('admin.pages_label')}>
          <button
            className="btn btn--secondary btn--small"
            type="button"
            disabled={query.offset === 0}
            onClick={() => show({ offset: Math.max(0, query.offset - PAGE_SIZE) })}
          >
            {t('admin.previous')}
          </button>
          <button
            className="btn btn--secondary btn--small"
            type="button"
            disabled={end >= page.total}
            onClick={() => show({ offset: query.offset + PAGE_SIZE })}
          >
            {t('admin.next')}
          </button>
        </nav>
      ) : null}
    </section>
  )
}

function Models() {
  const api = useApi()
  const [models, setModels] = useState<AdminModel[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .listModels()
      .then((loaded) => {
        if (active) setModels(loaded)
      })
      .catch((cause: unknown) => {
        if (active) setError(messageOf(cause))
      })
    return () => {
      active = false
    }
  }, [api])

  return (
    <section className="card section" aria-labelledby="models-title">
      <h2 id="models-title">{t('admin.models_title')}</h2>
      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : models === null ? (
        <p className="loading">{t('admin.loading')}</p>
      ) : (
        <table className="result-table history-table admin-table">
          <caption>{t('admin.models_caption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('admin.column_risk')}</th>
              <th scope="col">{t('admin.column_version')}</th>
              <th scope="col">{t('admin.column_trained')}</th>
              <th scope="col">{t('admin.column_data')}</th>
              <th scope="col">{t('admin.column_auc')}</th>
              <th scope="col">{t('admin.column_brier')}</th>
              <th scope="col">{t('admin.column_results')}</th>
            </tr>
          </thead>
          <tbody>
            {models.map((model) => (
              <tr key={`${model.version}-${model.target}`}>
                <th scope="row">
                  {riskTargetTitle(model.target)}
                </th>
                <td data-label={t('admin.column_version')}>
                  {model.version}
                  {model.is_current ? (
                    <span className="admin-table__note">{t('admin.model_current')}</span>
                  ) : null}
                </td>
                <td data-label={t('admin.column_trained')}>{formatDate(model.trained_at)}</td>
                <td data-label={t('admin.column_data')}>{model.training_data.split(', ').map(serverText).join(', ')}</td>
                <td data-label={t('admin.column_auc')}>{metric(model, 'roc_auc')}</td>
                <td data-label={t('admin.column_brier')}>{metric(model, 'brier')}</td>
                <td data-label={t('admin.column_results')}>{model.results}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function metric(model: AdminModel, name: string): string {
  const value = model.metrics[name]
  return typeof value === 'number' ? formatNumber(value.toFixed(3)) : '—'
}
