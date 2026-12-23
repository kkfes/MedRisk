import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { HttpMedRiskApi } from '../api/client'
import { SessionStore } from '../auth/sessionStore'
import { CREDENTIALS, connectedMock, signedInMock } from './signedIn'

type Connected = ReturnType<typeof connectedMock>

function renderApp({ api, session }: Connected, path: string) {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return user
}

async function submit(
  user: ReturnType<typeof userEvent.setup>,
  { email, password }: { email: string; password: string },
) {
  await user.type(screen.getByLabelText('E-mail'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('main').querySelector('button[type="submit"]') as Element)
}

const heading = () => screen.getByRole('heading', { level: 1 })

describe('the accounts (FR-05)', () => {
  it('registers a user and opens the questionnaire', async () => {
    const connected = connectedMock([])
    const user = renderApp(connected, '/register')

    await submit(user, CREDENTIALS)

    await waitFor(() => expect(heading()).toHaveTextContent('Health questionnaire'))
    expect(screen.getByText(CREDENTIALS.email)).toBeInTheDocument()
  })

  it('returns to the requested page after the sign-in', async () => {
    const connected = connectedMock()
    await connected.api.register(CREDENTIALS)
    const user = renderApp(connected, '/account')

    expect(heading()).toHaveTextContent('Sign in')
    await submit(user, CREDENTIALS)

    await waitFor(() => expect(heading()).toHaveTextContent('Your account'))
  })

  it('answers a wrong password and an unknown e-mail with the same message', async () => {
    const connected = connectedMock()
    await connected.api.register(CREDENTIALS)
    const user = renderApp(connected, '/login')

    await submit(user, { ...CREDENTIALS, password: 'wrong password' })
    expect(await screen.findByRole('alert')).toHaveTextContent(/e-mail or the password is wrong/)

    await user.clear(screen.getByLabelText('E-mail'))
    await submit(user, { email: 'nobody@example.com', password: 'x' })
    expect(await screen.findByRole('alert')).toHaveTextContent(/e-mail or the password is wrong/)
  })

  it('reports an e-mail that is already registered next to the field', async () => {
    const connected = connectedMock()
    await connected.api.register(CREDENTIALS)
    const user = renderApp(connected, '/register')

    await submit(user, CREDENTIALS)

    expect(await screen.findByText(/already exists/)).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
  })

  it('checks the e-mail and the length of a new password', async () => {
    const user = renderApp(connectedMock(), '/register')

    await submit(user, { email: 'not-an-email', password: 'short' })

    expect(screen.getByText('Enter an e-mail such as name@example.com.')).toBeInTheDocument()
    expect(screen.getByText('Use at least 8 characters.')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveFocus()
  })

  it('counts the limit of the password in bytes', async () => {
    const user = renderApp(connectedMock(), '/register')

    await submit(user, { email: CREDENTIALS.email, password: 'п'.repeat(37) })

    expect(screen.getByText('This password is too long. Use a shorter one.')).toBeInTheDocument()
  })

  it('signs out and closes the saved data', async () => {
    const connected = await signedInMock()
    const user = renderApp(connected, '/history')

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(screen.getByText('You are signed out.')).toBeInTheDocument()
    expect(heading()).toHaveTextContent('Sign in')
  })

  it('shows the latest result on the start page', async () => {
    renderApp(await signedInMock(), '/')

    expect(await screen.findByText('Assessment of 2026-06-04')).toBeInTheDocument()
    expect(screen.queryByText('Example report')).toBeNull()
  })

  it('shows the report to a guest, who cannot load it from the service', async () => {
    const connected = connectedMock()
    const user = renderApp(connected, '/assessment')

    await user.type(screen.getByLabelText(/^Age/), '44')
    await user.click(screen.getByLabelText('Male'))
    await user.type(screen.getByLabelText(/^Height/), '180')
    await user.type(screen.getByLabelText(/^Weight/), '82.5')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    for (const id of ['smoking', 'physical_activity', 'hypertension', 'family_history']) {
      await user.click(screen.getByLabelText('No', { selector: `#${id}-no` }))
    }
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await user.click(screen.getByRole('button', { name: 'Calculate my risk' }))

    await waitFor(() => expect(heading()).toHaveTextContent('Your risk report'))
    expect(screen.getByText('44 years')).toBeInTheDocument()
    expect(screen.getByText(/This result is not saved to an account/)).toBeInTheDocument()
  })

  it('keeps the answers when the session ends before the result is saved', async () => {
    const connected = await signedInMock()
    const user = renderApp(connected, '/assessment')

    await user.type(screen.getByLabelText(/^Age/), '44')
    await user.click(screen.getByLabelText('Male'))
    await user.type(screen.getByLabelText(/^Height/), '180')
    await user.type(screen.getByLabelText(/^Weight/), '82.5')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    for (const id of ['smoking', 'physical_activity', 'hypertension', 'family_history']) {
      await user.click(screen.getByLabelText('No', { selector: `#${id}-no` }))
    }
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    // The service no longer accepts the token.
    await connected.api.deleteAccount()
    await user.click(screen.getByRole('button', { name: 'Calculate my risk' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/Your answers are still here/)

    await connected.api.register(CREDENTIALS)
    await user.click(alert.querySelector('a') as Element)
    await submit(user, CREDENTIALS)
    await user.click(await screen.findByRole('button', { name: 'Calculate my risk' }))
    await waitFor(() => expect(heading()).toHaveTextContent('Your risk report'))
  })
})

describe('the session store', () => {
  const auth = {
    access_token: 'token-1',
    token_type: 'bearer',
    expires_in: 1800,
    user: { id: '1', email: 'user@example.com', created_at: '2026-12-23T00:00:00Z' },
  }

  it('restores a session after a reload, but not an expired one', () => {
    sessionStorage.clear()
    new SessionStore(sessionStorage).start(auth)
    expect(new SessionStore(sessionStorage).accessToken()).toBe('token-1')

    new SessionStore(sessionStorage).start({ ...auth, expires_in: -1 })
    expect(new SessionStore(sessionStorage).accessToken()).toBeNull()
  })

  it('ends when the API rejects the token, but not after a failed sign-in', async () => {
    const onUnauthorized = vi.fn()
    const api = new HttpMedRiskApi({
      baseUrl: '',
      fetchImpl: async () => new Response('{}', { status: 401 }),
      getAccessToken: () => 'token-1',
      onUnauthorized,
    })

    await expect(api.login(CREDENTIALS)).rejects.toMatchObject({ status: 401 })
    expect(onUnauthorized).not.toHaveBeenCalled()
    await expect(api.listAssessments()).rejects.toMatchObject({ status: 401 })
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })
})
