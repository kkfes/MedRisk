import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { ApiError } from '../api'
import type { MedRiskApi } from '../api/port'
import type { PushDevice, PushDeviceInput } from '../api/types'
import type { SessionStore } from '../auth/sessionStore'
import { listenForInstallOffer } from '../device/install'
import { connectedMock, signedInMock } from './signedIn'

const KEY = 'AQID' // the bytes 1, 2, 3
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) Safari/604.1'

const bytes = (...values: number[]) => new Uint8Array(values).buffer

/** A browser with notifications. jsdom has none of these interfaces. */
function fakeBrowser(permission: NotificationPermission = 'granted') {
  let current: PushSubscription | null = null
  const subscription = (key: ArrayBuffer) =>
    ({
      endpoint: 'https://web.push.apple.com/device',
      options: { applicationServerKey: key, userVisibleOnly: true },
      getKey: (name: string) => (name === 'auth' ? bytes(250, 251) : bytes(255, 254)),
      unsubscribe: vi.fn(async () => {
        current = null
        return true
      }),
    }) as unknown as PushSubscription
  const pushManager = {
    getSubscription: async () => current,
    subscribe: vi.fn(async () => {
      if (current) throw new DOMException('another key', 'InvalidStateError')
      current = subscription(bytes(1, 2, 3))
      return current
    }),
  }
  const worker = Object.assign(new EventTarget(), {
    ready: Promise.resolve({ pushManager }),
    getRegistration: async () => ({ pushManager }),
  })
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('PushManager', class {})
  vi.stubGlobal('Notification', { requestPermission: vi.fn(async () => permission) })
  Object.defineProperty(navigator, 'serviceWorker', { value: worker, configurable: true })
  return { pushManager, worker, keep: (key: ArrayBuffer) => (current = subscription(key)) }
}

/** The part of the server that keeps the devices. */
function live(api: MedRiskApi, devices: PushDevice[] = []): MedRiskApi {
  return Object.assign(Object.create(api) as MedRiskApi, {
    mode: 'live',
    getPushKey: async () => KEY,
    listPushDevices: async () => devices,
    savePushDevice: vi.fn(async ({ keys: _, ...device }: PushDeviceInput) => ({
      ...device,
      id: 'device-1',
      next_reminder_at: '2027-03-25T09:00:00Z',
    })),
    deletePushDevice: vi.fn(async () => {}),
    testPushDevice: vi.fn(async () => {}),
  })
}

const DEVICE: PushDevice = {
  id: 'device-1',
  endpoint: 'https://web.push.apple.com/device',
  interval_months: 6,
  language: 'en',
  next_reminder_at: '2027-06-24T09:00:00Z',
}

function open(api: MedRiskApi, session: SessionStore, path = '/app') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
}

const button = (name: RegExp) => screen.findByRole('button', { name })

beforeEach(() => vi.stubGlobal('isSecureContext', true))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'serviceWorker')
})

describe('the reminder', () => {
  it('is turned on for this device, changed and turned off', async () => {
    const { pushManager } = fakeBrowser()
    const { api, session } = await signedInMock()
    const server = live(api)
    open(server, session)
    const user = userEvent.setup()

    await user.click(screen.getByRole('radio', { name: 'Every month' }))
    expect(server.savePushDevice).not.toHaveBeenCalled()
    await vi.waitFor(async () => expect(await button(/turn on the reminder/i)).toBeEnabled())
    await user.click(await button(/turn on the reminder/i))

    expect(await screen.findByText(/the next one comes on 2027-03-25/i)).toBeInTheDocument()
    expect(server.savePushDevice).toHaveBeenLastCalledWith({
      endpoint: 'https://web.push.apple.com/device',
      keys: { p256dh: '__4', auth: '-vs' },
      interval_months: 1,
      language: 'en',
    })

    await user.click(screen.getByRole('radio', { name: 'Every 6 months' }))
    expect(server.savePushDevice).toHaveBeenLastCalledWith(
      expect.objectContaining({ interval_months: 6 }),
    )
    expect(pushManager.subscribe).toHaveBeenCalledTimes(1)

    await user.click(await button(/send a test/i))
    expect(await screen.findByText(/appears in a few seconds/i)).toBeInTheDocument()
    expect(server.testPushDevice).toHaveBeenCalledWith('device-1')

    await user.click(await button(/turn off/i))
    expect(await screen.findByText('The reminder is off.')).toBeInTheDocument()
    expect(server.deletePushDevice).toHaveBeenCalledWith('device-1')
    expect(await pushManager.getSubscription()).toBeNull()
  })

  it('shows what is turned on already', async () => {
    fakeBrowser().keep(bytes(1, 2, 3))
    const { api, session } = await signedInMock()
    open(live(api, [DEVICE]), session)

    expect(await screen.findByText(/2027-06-24/)).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Every 6 months' })).toBeChecked()
  })

  it('subscribes again after the key of the server has changed', async () => {
    const { keep, pushManager } = fakeBrowser()
    keep(bytes(9, 9, 9))
    const { api, session } = await signedInMock()
    open(live(api, [DEVICE]), session)

    await vi.waitFor(async () => expect(await button(/turn on the reminder/i)).toBeEnabled())
    await userEvent.click(await button(/turn on the reminder/i))

    expect(await screen.findByText(/the reminder is on/i)).toBeInTheDocument()
    expect(pushManager.subscribe).toHaveBeenCalledTimes(1)
  })

  it('explains a refused permission', async () => {
    const { pushManager } = fakeBrowser('denied')
    const { api, session } = await signedInMock()
    open(live(api), session)

    await vi.waitFor(async () => expect(await button(/turn on the reminder/i)).toBeEnabled())
    await userEvent.click(await button(/turn on the reminder/i))

    expect(await screen.findByRole('alert')).toHaveTextContent(/are blocked/i)
    expect(pushManager.subscribe).not.toHaveBeenCalled()
  })

  it('offers to start again when the device was forgotten', async () => {
    const { keep, pushManager } = fakeBrowser()
    keep(bytes(1, 2, 3))
    const { api, session } = await signedInMock()
    const server = live(api, [DEVICE])
    server.testPushDevice = async () => {
      throw new ApiError('gone', 410)
    }
    open(server, session)

    await userEvent.click(await button(/send a test/i))

    expect(await screen.findByRole('alert')).toHaveTextContent(/no longer accepts/i)
    expect(await button(/turn on the reminder/i)).toBeEnabled()
    expect(await pushManager.getSubscription()).toBeNull()
  })

  it('asks a guest to sign in', () => {
    fakeBrowser()
    const { api, session } = connectedMock()
    open(live(api), session)

    expect(screen.getByText(/sign in to turn on the reminder/i)).toBeInTheDocument()
  })

  it('says what is missing', async () => {
    const { api, session } = await signedInMock()
    open(api, session)
    expect(screen.getByText(/the demo mode sends no notifications/i)).toBeInTheDocument()
  })

  it.each([
    ['an iPhone outside the app', IPHONE, true, /work only in the app/i],
    ['an address without https', 'Chrome', false, /need a protected address/i],
    ['an old browser', 'Chrome', true, /cannot show notifications/i],
  ])('says what is missing on %s', async (_, userAgent, secure, text) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
    vi.stubGlobal('isSecureContext', secure)
    const { api, session } = await signedInMock()
    open(live(api), session)

    expect(screen.getByText(text)).toBeInTheDocument()
  })
})

describe('the installation', () => {
  it('explains the steps for an iPhone only on an iPhone', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
    const { api, session } = connectedMock()
    open(api, session)

    expect(screen.getByText(/add to home screen/i)).toBeInTheDocument()
    expect(screen.queryByText('Android and computer')).not.toBeInTheDocument()
  })

  it('uses the offer of the browser once', async () => {
    listenForInstallOffer()
    const { api, session } = connectedMock()
    open(api, session)
    const prompt = vi.fn(async () => {})
    act(() => {
      window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt }))
    })

    await userEvent.click(await button(/install medrisk/i))

    expect(prompt).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /install medrisk/i })).not.toBeInTheDocument()
  })
})

describe('a click on a reminder', () => {
  it('opens the questionnaire in the open page', async () => {
    const { worker } = fakeBrowser()
    const { api, session } = await signedInMock()
    open(api, session)

    act(() => {
      worker.dispatchEvent(new MessageEvent('message', { data: { open: '/reminder' } }))
    })

    expect(await screen.findByRole('spinbutton')).toBeInTheDocument()
    expect(screen.queryByText('MedRisk as an app')).not.toBeInTheDocument()
  })

  it('asks for the sign-in first, because the result has to be saved', async () => {
    const { api, session } = connectedMock()
    open(api, session, '/reminder')

    expect(await screen.findByRole('heading', { name: /sign in/i, level: 1 })).toBeInTheDocument()
  })
})
