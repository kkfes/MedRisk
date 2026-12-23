import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { HttpMedRiskApi } from '../api/client'
import { DEMO_ADMIN_EMAIL } from '../api/mock'
import { CREDENTIALS, connectedMock, signedInMock } from './signedIn'

type Connected = ReturnType<typeof connectedMock>

const ADMIN = { ...CREDENTIALS, email: DEMO_ADMIN_EMAIL }

function renderApp({ api, session }: Connected, path = '/admin') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

/** An administrator is signed in, the given accounts exist. */
async function adminMock(emails: string[] = [CREDENTIALS.email]) {
  const connected = connectedMock()
  for (const email of emails) {
    await connected.api.register({ ...CREDENTIALS, email })
  }
  connected.session.start(await connected.api.register(ADMIN))
  return connected
}

describe('the administration page (FR-08)', () => {
  it('is closed for an ordinary user, who does not see the link either', async () => {
    renderApp(await signedInMock())

    expect(screen.getByText('This page is for administrators only.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Administration' })).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('lists the accounts and the models', async () => {
    renderApp(await adminMock())

    const row = await screen.findByRole('row', { name: /user@example\.com/ })
    expect(within(row).getByText('Active')).toBeInTheDocument()
    expect(within(row).getByText('2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Administration' })).toBeInTheDocument()
    expect(await screen.findAllByText('in use')).toHaveLength(2)
  })

  it('deactivates an account after a confirmation and activates it again', async () => {
    const connected = await adminMock()
    const user = renderApp(connected)

    await user.click(
      await screen.findByRole('button', { name: 'Deactivate user@example.com' }),
    )
    const confirm = screen.getByRole('button', { name: 'Yes, deactivate' })
    expect(confirm).toHaveFocus()
    await user.click(confirm)

    expect(await screen.findByText('user@example.com is deactivated.')).toBeInTheDocument()
    await expect(connected.api.login(CREDENTIALS)).rejects.toMatchObject({ status: 403 })

    await user.click(screen.getByRole('button', { name: 'Activate user@example.com' }))
    expect(await screen.findByText('user@example.com is active again.')).toBeInTheDocument()
    await expect(connected.api.login(CREDENTIALS)).resolves.toBeTruthy()
  })

  it('offers no button for the own account', async () => {
    renderApp(await adminMock([]))

    const row = await screen.findByRole('row', { name: /admin@example\.com/ })
    expect(within(row).getByText('Your account')).toBeInTheDocument()
    expect(within(row).queryByRole('button')).toBeNull()
  })

  it('searches by e-mail', async () => {
    const user = renderApp(await adminMock(['anna@example.com', 'berik@example.com']))

    await user.type(await screen.findByLabelText('Search by e-mail'), 'anna')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('Accounts 1–1 of 1, newest first.')).toBeInTheDocument()
    expect(screen.queryByText('berik@example.com')).toBeNull()
  })

  it('turns the pages of a long list', async () => {
    const connected = await adminMock([])
    const all = Array.from({ length: 25 }, (_, index) => ({
      id: String(index),
      email: `user${index}@example.com`,
      role: 'user' as const,
      created_at: '2026-12-23T00:00:00Z',
      is_active: true,
      assessments: 0,
    }))
    connected.api.listUsers = async ({ limit, offset }) => ({
      total: all.length,
      items: all.slice(offset, offset + limit),
    })
    const user = renderApp(connected)

    await user.click(await screen.findByRole('button', { name: 'Older accounts' }))

    expect(await screen.findByText('Accounts 21–25 of 25, newest first.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Older accounts' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Newer accounts' })).toBeEnabled()
  })
})

describe('the answers of the sign-in', () => {
  async function signIn(response: Response) {
    const { session } = connectedMock()
    const api = new HttpMedRiskApi({ baseUrl: '', fetchImpl: async () => response })
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppShell api={api} session={session}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    await user.type(screen.getByLabelText('E-mail'), CREDENTIALS.email)
    await user.type(screen.getByLabelText('Password'), `${CREDENTIALS.password}{Enter}`)
    return screen.findByRole('alert')
  }

  it('says how long to wait after too many attempts', async () => {
    const alert = await signIn(
      new Response('{}', { status: 429, headers: { 'Retry-After': '601' } }),
    )

    expect(alert).toHaveTextContent('Too many attempts. Please try again in 11 min.')
  })

  it('explains that the account is deactivated', async () => {
    expect(await signIn(new Response('{}', { status: 403 }))).toHaveTextContent(
      'This account is deactivated. Contact the administrator.',
    )
  })
})
