import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { ApiError } from '../api'
import type { MedRiskApi } from '../api'
import { CREDENTIALS, connectedMock, signedInMock } from './signedIn'

type Connected = ReturnType<typeof connectedMock>

const EMAIL = CREDENTIALS.email

function renderApp({ api, session }: Connected, path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

/** A server with mail: the code 123456 is right. */
async function withMail(connected: Connected) {
  const auth = await connected.api.login(CREDENTIALS)
  const { api } = connected
  api.requestCode = vi.fn(async () => {})
  api.loginWithCode = vi.fn(async (...[, code]: string[]) => {
    if (code !== '123456') throw new ApiError('', 401)
    return { ...auth, user: { ...auth.user, email_confirmed: true } }
  })
  api.emailAssessment = vi.fn(async () => {})
  return connected
}

const heading = () => screen.getByRole('heading', { level: 1 })
const button = (name: string) => screen.getByRole('button', { name })

describe('the sign-in with a code (FR-15)', () => {
  async function askForCode() {
    const connected = connectedMock()
    await connected.api.register(CREDENTIALS)
    await withMail(connected)
    const user = renderApp(connected, '/login')
    await user.click(screen.getByRole('link', { name: 'Sign in with a code from an e-mail' }))
    await user.type(screen.getByLabelText('E-mail'), EMAIL)
    await user.click(button('Get a code'))
    return { user, api: connected.api, code: await screen.findByLabelText('Code from the letter') }
  }

  it('asks for the e-mail, then for the code, and opens the history', async () => {
    const { user, api, code } = await askForCode()
    expect(api.requestCode).toHaveBeenCalledWith(EMAIL, 'en')

    await user.type(code, ' 123 456 ')
    await user.click(button('Confirm'))

    await vi.waitFor(() => expect(heading()).not.toHaveTextContent('Sign in'))
    expect(api.loginWithCode).toHaveBeenCalledWith(EMAIL, '123456')
  })

  it('explains a wrong code and sends a new one', async () => {
    const { user, api, code } = await askForCode()

    await user.type(code, '12')
    await user.click(button('Confirm'))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the 6 digits')
    expect(api.loginWithCode).not.toHaveBeenCalled()

    await user.type(code, '0000')
    await user.click(button('Confirm'))
    expect(await screen.findByText(/wrong or has expired/)).toBeInTheDocument()
    expect(code).toHaveFocus()

    await user.click(button('Send a new code'))
    expect(await screen.findByText(/A new code is on its way/)).toBeInTheDocument()
    expect(api.requestCode).toHaveBeenCalledTimes(2)
  })

  it('says that the demo mode sends no letters', async () => {
    const user = renderApp(connectedMock(), '/login/code')
    await user.type(screen.getByLabelText('E-mail'), EMAIL)
    await user.click(button('Get a code'))

    expect(await screen.findByRole('alert')).toHaveTextContent('demo mode sends no e-mail')
  })
})

describe('the result by e-mail (FR-15)', () => {
  const report = '/report/mock-assessment-1'

  it('confirms the address first and then sends the result', async () => {
    const connected = await withMail(await signedInMock())
    const user = renderApp(connected, report)

    await user.click(await screen.findByRole('button', { name: 'Send to my e-mail' }))
    expect(connected.api.emailAssessment).not.toHaveBeenCalled()
    await user.type(await screen.findByLabelText('Code from the letter'), '123456')
    await user.click(button('Confirm'))

    expect(await screen.findByText(`The result was sent to ${EMAIL}.`)).toBeInTheDocument()
    expect(connected.api.emailAssessment).toHaveBeenCalledWith('mock-assessment-1', 'en')

    // The address is confirmed now: no second code.
    await user.click(button('Send to my e-mail'))
    expect(connected.api.requestCode).toHaveBeenCalledTimes(1)
  })

  it('reports a letter that could not be sent', async () => {
    const connected = await withMail(await signedInMock())
    const auth = await connected.api.login(CREDENTIALS)
    connected.session.start({ ...auth, user: { ...auth.user, email_confirmed: true } })
    connected.api.emailAssessment = async () => {
      throw new ApiError('', 502)
    }
    const user = renderApp(connected, report)

    await user.click(await screen.findByRole('button', { name: 'Send to my e-mail' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('cannot send e-mail now')
  })
})

describe('the registration with a code (FR-15)', () => {
  async function fillIn() {
    const connected = connectedMock([])
    const { api } = connected
    const create = api.register.bind(api)
    api.requestRegistrationCode = vi.fn(async () => ({ code_required: true }))
    api.register = vi.fn(async (...[credentials, code]: Parameters<MedRiskApi['register']>) => {
      if (code !== '123456') throw new ApiError('', 401)
      return create(credentials)
    })
    const user = renderApp(connected, '/register')
    await user.type(screen.getByLabelText('E-mail'), EMAIL)
    await user.type(screen.getByLabelText('Password'), CREDENTIALS.password)
    await user.click(button('Create account'))
    return { user, api }
  }

  it('creates the account only after the right code', async () => {
    const { user, api } = await fillIn()
    const code = await screen.findByLabelText('Code from the letter')
    expect(heading()).toHaveTextContent('Confirm your e-mail')
    expect(api.register).not.toHaveBeenCalled()

    await user.type(code, '000000')
    await user.click(button('Confirm'))
    expect(await screen.findByText(/wrong or has expired/)).toBeInTheDocument()

    await user.clear(code)
    await user.type(code, '123456')
    await user.click(button('Confirm'))
    await vi.waitFor(() => expect(heading()).toHaveTextContent('Health questionnaire'))
    expect(api.register).toHaveBeenLastCalledWith(CREDENTIALS, '123456')
  })

  it('goes back to the form to correct the address', async () => {
    const { user } = await fillIn()

    await user.click(await screen.findByRole('button', { name: 'Use another e-mail' }))

    expect(screen.getByLabelText('E-mail')).toHaveValue(EMAIL)
  })
})
