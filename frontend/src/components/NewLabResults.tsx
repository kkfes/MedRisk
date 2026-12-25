import { FlaskConical } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import { useSession } from '../auth/SessionContext'
import { t } from '../i18n'

const CHECK_EVERY = 10_000 // milliseconds

/**
 * Says on every page that a laboratory has sent a result (FR-31). It works without the
 * notifications of the device, which need a permission and the internet.
 */
export function NewLabResults() {
  const api = useApi()
  const { session } = useSession()
  const { pathname } = useLocation()
  const userId = session?.user.id
  const [news, setNews] = useState<{ userId: string; ids: string[] } | null>(null)

  useEffect(() => {
    if (!userId) return
    let active = true
    let timer: number | undefined

    async function check(owner: string) {
      try {
        const { available, new_reports } = await api.getLabConnection()
        if (!active) return
        // Without a laboratory only an old result can still wait to be opened.
        setNews(available || new_reports.length > 0 ? { userId: owner, ids: new_reports } : null)
        // A server without a laboratory has nothing to ask for again.
        if (available) timer = window.setTimeout(next, CHECK_EVERY)
      } catch {
        if (active) timer = window.setTimeout(next, CHECK_EVERY)
      }
    }

    // A page in the background waits until it is looked at again.
    function next() {
      timer = undefined
      if (userId && !document.hidden) void check(userId)
    }

    function onReturn() {
      if (!document.hidden && timer === undefined) next()
    }

    void check(userId)
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      active = false
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [api, userId, pathname])

  if (!news || news.userId !== userId) return null
  const { ids } = news
  const isOpening = pathname.startsWith('/labs/received/')
  return (
    <div role="status">
      {ids.length > 0 && !isOpening ? (
        <div className="notice session-notice">
          <span>
            <FlaskConical aria-hidden="true" />{' '}
            <strong>
              {ids.length === 1
                ? t('laboratory.new_one')
                : t('laboratory.new_many', { count: ids.length })}
            </strong>
          </span>
          <Link className="btn btn--small" to={`/labs/received/${ids[0]}`}>
            {t('laboratory.new_open')}
          </Link>
        </div>
      ) : null}
    </div>
  )
}
