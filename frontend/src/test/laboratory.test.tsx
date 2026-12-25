import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import type { MedRiskApi } from '../api/port'
import type { LabConnection, LabReport } from '../api/types'
import type { SessionStore } from '../auth/sessionStore'
import { t } from '../i18n'
import { EXAMPLES, isPlausible, TEST_IDS } from '../testLab/fhir'
import { TestLabPage } from '../testLab/TestLabPage'
import type { LabTestId } from '../labs/tests'
import { signedInMock } from './signedIn'

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const RECEIVED: LabReport = {
  id: 'report-1',
  created_at: '2026-12-25T10:00:00Z',
  taken_on: '2026-12-25',
  sex: 'female',
  entries: [
    { test_id: 'glucose', value: '6.6', unit: 'mmol/L', printed_range: { low: 3.9, high: 5.5 } },
    { test_id: 'tsh', value: '2.3', unit: 'mIU/L', printed_range: { low: 0.5, high: 4 } },
  ],
  others: [],
  conditions: null,
  received_from: 'test_lab',
  is_new: true,
}

/** The part of the server that talks to the laboratory. */
function withLaboratory(api: MedRiskApi, reports: LabReport[] = [], start: Partial<LabConnection> = {}) {
  const state: LabConnection = {
    available: true, code: null, consented_at: null, new_reports: [], ...start,
  }
  const connected = Object.assign(Object.create(api) as MedRiskApi, {
    listLabReports: async () => reports,
    getLabConnection: vi.fn(async () => ({
      ...state,
      new_reports: reports.filter(({ is_new }) => is_new).map(({ id }) => id),
    })),
    connectLab: vi.fn(async () => {
      Object.assign(state, { code: '48291736', consented_at: '2026-12-25T09:00:00Z' })
      return { ...state }
    }),
    disconnectLab: vi.fn(async () => {
      Object.assign(state, { code: null, consented_at: null })
    }),
    markLabReportOpened: vi.fn(async (id: string) => {
      const report = reports.find((entry) => entry.id === id)
      if (report) report.is_new = false
    }),
  })
  return connected
}

function open(api: MedRiskApi, session: SessionStore, path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('the connection in the account (FR-31)', () => {
  it('says what the person agrees to, shows the code and can be ended', async () => {
    const { api, session } = await signedInMock()
    const server = withLaboratory(api)
    const user = open(server, session, '/account')

    const card = await screen.findByRole('region', { name: 'Laboratory' })
    expect(card).toHaveTextContent('test laboratory')
    expect(card).toHaveTextContent('saved at once')
    expect(server.connectLab).not.toHaveBeenCalled()

    await user.click(within(card).getByRole('button', { name: 'Agree and connect' }))
    expect(await within(card).findByText('4829 1736')).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: 'Notifications' })).toHaveAttribute('href', '/app')

    await user.click(within(card).getByRole('button', { name: 'Disconnect' }))
    expect(await within(card).findByText(/old code no longer works/)).toBeInTheDocument()
    expect(within(card).queryByText('4829 1736')).not.toBeInTheDocument()
  })

  it('is not offered by a server without a laboratory', async () => {
    const { api, session } = await signedInMock()
    open(api, session, '/account')

    await screen.findByRole('heading', { name: 'Your data' })
    expect(screen.queryByRole('region', { name: 'Laboratory' })).not.toBeInTheDocument()
  })
})

describe('a result from the laboratory (FR-31)', () => {
  it('is announced on an open page and opens with its explanation', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { api, session } = await signedInMock()
    const reports: LabReport[] = []
    const server = withLaboratory(api, reports, { code: '48291736' })
    open(server, session, '/screenings')
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await waitFor(() => expect(server.getLabConnection).toHaveBeenCalled())
    expect(screen.queryByText('A new test result is ready.')).not.toBeInTheDocument()

    reports.push({ ...RECEIVED })
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    const news = await screen.findByText('A new test result is ready.')
    // The values stay behind the link.
    expect(news.closest('.notice')).not.toHaveTextContent('6.6')

    await user.click(screen.getByRole('link', { name: 'Read the explanation' }))

    expect(await screen.findByText(/came from the test laboratory/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t('labs.title'))
    expect(screen.getByRole('link', { name: 'Compare with earlier results' })).toBeInTheDocument()
    expect(screen.getByText('The results are saved in your account.')).toBeInTheDocument()
    expect(server.markLabReportOpened).toHaveBeenCalledWith('report-1')
    await waitFor(() =>
      expect(screen.queryByText('A new test result is ready.')).not.toBeInTheDocument(),
    )
  })

  it('says when the result of a notification is gone', async () => {
    const { api, session } = await signedInMock()
    open(withLaboratory(api), session, '/labs/received/deleted')

    expect(await screen.findByRole('alert')).toHaveTextContent('not in your account')
  })

  it('is marked in the history', async () => {
    const { api, session } = await signedInMock()
    open(withLaboratory(api, [{ ...RECEIVED }]), session, '/history/labs')

    expect(await screen.findByText('Test laboratory · New')).toBeInTheDocument()
  })

  it('is not asked for without an account', async () => {
    const { api, session } = await signedInMock()
    session.end('signed_out')
    const server = withLaboratory(api)
    open(server, session, '/screenings')

    expect(server.getLabConnection).not.toHaveBeenCalled()
  })
})

describe('the page of the test laboratory (FR-31)', () => {
  /** What MedRisk answers to the message. */
  function answer(status: number, body: unknown) {
    const send = vi.fn(async (_url: string, _request: RequestInit) => new Response(JSON.stringify(body), { status }))
    vi.stubGlobal('fetch', send)
    return send
  }

  async function fillIn() {
    const user = userEvent.setup()
    render(<TestLabPage />)
    await user.type(screen.getByLabelText('Patient code'), '4829 1736')
    await user.click(screen.getByLabelText('Female'))
    await user.click(screen.getByRole('button', { name: 'Today, worse' }))
    return user
  }

  const sendButton = () => screen.getByRole('button', { name: 'Send to MedRisk' })

  it('sends an example as a FHIR transaction', async () => {
    const send = answer(200, { entry: [{ response: { status: '201 Created' } }] })
    const user = await fillIn()
    await user.click(sendButton())

    expect(await screen.findByText(/^Sent\./)).toBeInTheDocument()
    const [url, request] = send.mock.calls[0]
    expect(url).toBe('/fhir')
    expect(request.headers).toEqual({ 'Content-Type': 'application/fhir+json' })
    const bundle = JSON.parse(String(request.body))
    expect(bundle).toMatchObject({ resourceType: 'Bundle', type: 'transaction' })
    const [patient, report, ...observations] = bundle.entry
    expect(patient.resource.identifier[0].value).toBe('48291736')
    expect(report.resource.result.map(({ reference }: { reference: string }) => reference)).toEqual(
      observations.map(({ fullUrl }: { fullUrl: string }) => fullUrl),
    )
    expect(observations[0].resource).toMatchObject({
      code: { coding: [{ code: '14749-6' }] },
      valueQuantity: { value: 6.6, code: 'mmol/L' },
      referenceRange: [{ low: { value: 3.9 }, high: { value: 5.5 } }],
    })
  })

  it('checks the entries before it sends', async () => {
    const send = answer(200, {})
    const user = userEvent.setup()
    render(<TestLabPage />)
    await user.click(sendButton())
    expect(screen.getByText('Enter the eight digits of the code.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Patient code'), '48291736')
    await user.click(sendButton())
    expect(screen.getByText(/^Choose the sex/)).toBeInTheDocument()
    await user.click(screen.getByLabelText('Male'))
    await user.click(sendButton())
    expect(screen.getByText('Add at least one result.')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Add a test'), 'glucose')
    await user.type(screen.getByRole('textbox', { name: 'Glucose' }), '550')
    await user.click(sendButton())
    expect(screen.getByText('Check the value: Glucose')).toBeInTheDocument()
    expect(send).not.toHaveBeenCalled()
  })

  it.each([
    [200, { entry: [{ response: { status: '200 OK' } }] }, /already has this result/],
    [422, { issue: [{ code: 'not-found', diagnostics: '' }] }, /does not know this code/],
    [422, { issue: [{ code: 'invalid', diagnostics: 'the date' }] }, /did not accept.*the date/],
    [401, { issue: [{ code: 'login' }] }, /not set up/],
    [503, { issue: [{ code: 'transient' }] }, /not set up/],
    [502, 'Bad Gateway', /does not answer/],
  ])('explains the answer %i', async (status, body, text) => {
    answer(status, body)
    const user = await fillIn()
    await user.click(sendButton())

    expect(await screen.findByText(text)).toBeInTheDocument()
  })

  it('has examples with possible values', () => {
    for (const { values } of EXAMPLES) {
      for (const [testId, value] of Object.entries(values)) {
        expect(TEST_IDS).toContain(testId)
        expect(isPlausible(testId as LabTestId, value)).toBe(true)
      }
    }
  })
})
