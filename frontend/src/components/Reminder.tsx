import { BellRing } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api'
import { useApi } from '../api/ApiContext'
import type { PushDevice, ReminderInterval } from '../api/types'
import { useSession } from '../auth/SessionContext'
import {
  askPermission,
  currentSubscription,
  deviceAddress,
  pushSupport,
  subscribeDevice,
} from '../device/push'
import { getLocale, t } from '../i18n'
import type { TranslationKey } from '../i18n'
import { formatDate } from '../risk/trend'

const INTERVALS: ReminderInterval[] = [1, 3, 6]

/** The reminder to repeat the assessment, for the device in the hands of the user (FR-17). */
export function Reminder() {
  const api = useApi()
  const { session } = useSession()
  const support = api.mode === 'mock' ? 'demo' : pushSupport()

  return (
    <section className="card section" aria-labelledby="remind-title">
      <span className="icon-tile icon-tile--blue" aria-hidden="true">
        <BellRing />
      </span>
      <h2 id="remind-title">{t('remind.title')}</h2>
      <p>{t('remind.intro')}</p>
      {support !== 'ready' ? (
        <p className="notice">{t(`remind.${support}`)}</p>
      ) : session ? (
        <ReminderSettings />
      ) : (
        <>
          <p>{t('remind.sign_in')}</p>
          <Link className="btn" to="/login" state={{ from: '/app' }}>
            {t('nav.sign_in')}
          </Link>
        </>
      )}
    </section>
  )
}

function ReminderSettings() {
  const api = useApi()
  const [serverKey, setServerKey] = useState<string | null>(null)
  const [device, setDevice] = useState<PushDevice | null>(null)
  const [interval, setInterval] = useState<ReminderInterval>(3)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<TranslationKey | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      const key = await api.getPushKey()
      const [subscription, devices] = await Promise.all([
        currentSubscription(key),
        api.listPushDevices(),
      ])
      if (!active) return
      const own = devices.find(({ endpoint }) => endpoint === subscription?.endpoint)
      setServerKey(key)
      if (own) {
        setDevice(own)
        setInterval(own.interval_months)
      }
    }
    load().catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('remind.error'))
    })
    return () => {
      active = false
    }
  }, [api])

  async function run(action: () => Promise<TranslationKey | null>) {
    setBusy(true)
    setStatus(null)
    setError(null)
    try {
      setStatus(await action())
    } catch (cause) {
      // A refusal of the browser has a technical text, an answer of the server a readable one.
      setError(cause instanceof ApiError ? cause.message : t('remind.error'))
    } finally {
      setBusy(false)
    }
  }

  async function save(key: string, months: ReminderInterval) {
    // The permission comes first: Safari asks only directly after a click.
    if (!(await askPermission())) {
      setError(t('remind.denied'))
      return null
    }
    const subscription = await subscribeDevice(key)
    setDevice(
      await api.savePushDevice({
        ...deviceAddress(subscription),
        interval_months: months,
        language: getLocale(),
      }),
    )
    return null
  }

  function choose(months: ReminderInterval) {
    setInterval(months)
    if (device && serverKey) void run(() => save(serverKey, months))
  }

  async function sendTest(id: string): Promise<TranslationKey | null> {
    try {
      await api.testPushDevice(id)
      return 'remind.tested'
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.status : 0
      if (code !== 410 && code !== 502) throw cause
      if (code === 410) {
        // The browser keeps a dead subscription; the next one has to be new.
        if (serverKey) await (await currentSubscription(serverKey))?.unsubscribe()
        setDevice(null)
      }
      setError(t(code === 410 ? 'remind.gone' : 'remind.failed'))
      return null
    }
  }

  async function turnOff(id: string): Promise<TranslationKey> {
    await api.deletePushDevice(id)
    setDevice(null)
    if (serverKey) await (await currentSubscription(serverKey))?.unsubscribe()
    return 'remind.turned_off'
  }

  return (
    <>
      <fieldset className="choice-group" disabled={busy}>
        <legend className="choice-group__legend">{t('remind.interval')}</legend>
        <div className="choice-group__options">
          {INTERVALS.map((months) => (
            <label className="choice" key={months}>
              <input
                type="radio"
                name="remind-interval"
                checked={interval === months}
                onChange={() => choose(months)}
              />
              {t(`remind.months_${months}`)}
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : null}
      <div role="status">
        {device ? (
          <p>
            <strong>{t('remind.on', { date: formatDate(device.next_reminder_at) })}</strong>{' '}
            {t('remind.signed_out')}
          </p>
        ) : null}
        {status ? <p>{t(status)}</p> : null}
      </div>

      {device ? (
        <p className="actions">
          <button
            className="btn"
            type="button"
            disabled={busy}
            onClick={() => run(() => sendTest(device.id))}
          >
            {t('remind.test')}
          </button>
          <button
            className="btn btn--secondary"
            type="button"
            disabled={busy}
            onClick={() => run(() => turnOff(device.id))}
          >
            {t('remind.turn_off')}
          </button>
        </p>
      ) : (
        <button
          className="btn"
          type="button"
          disabled={busy || !serverKey}
          onClick={() => serverKey && run(() => save(serverKey, interval))}
        >
          {t(busy ? 'remind.turning_on' : 'remind.turn_on')}
        </button>
      )}
    </>
  )
}
