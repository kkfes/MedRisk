import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { HttpMedRiskApi } from '../api/client'
import { MockMedRiskApi } from '../api/mock'

function renderApp(path = '/') {
  const api = new MockMedRiskApi()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return api
}

describe('the application shell', () => {
  it('shows the start page with the heading of the application', () => {
    renderApp()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Estimate your risk of disease',
    )
  })

  it('names every disease that the service assesses', () => {
    renderApp()
    const list = within(
      screen.getByRole('region', { name: 'Which diseases MedRisk assesses' }),
    )
    expect(list.getAllByRole('heading', { level: 3 }).map((title) => title.textContent)).toEqual([
      'Cardiovascular disease',
      'Type 2 diabetes',
      'Chronic kidney disease',
      'Fatty liver disease',
    ])
  })

  it('has a skip link that points to the main landmark', () => {
    renderApp()
    const skipLink = screen.getByRole('link', { name: 'Skip to the main content' })
    expect(skipLink).toHaveAttribute('href', '#main-content')
    expect(document.getElementById('main-content')).not.toBeNull()
  })

  it('has a main landmark and a navigation with a label', () => {
    renderApp()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
  })

  it('shows a visible notice that the data is an illustrative example in mock mode', () => {
    renderApp()
    expect(screen.getByText(/Demo mode/)).toBeInTheDocument()
  })

  it('does not show the mock notice in live mode', () => {
    const api = new HttpMedRiskApi({
      baseUrl: 'http://api.test',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            version: 'test-1.0',
            trained_at: '2026-01-01T00:00:00.000Z',
            datasets: [],
            metrics: {},
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    })
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell api={api}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    expect(screen.queryByText(/Demo mode/)).toBeNull()
  })

  it('offers the questionnaire and an account as the next steps', () => {
    renderApp()
    // On the first screen and again under the example report.
    const links = screen.getAllByRole('link', { name: 'Start the assessment' })
    expect(links).toHaveLength(2)
    links.forEach((link) => expect(link).toHaveAttribute('href', '/assessment'))
    const hero = screen.getByRole('main')
    expect(within(hero).getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it('states that the tool does not diagnose', () => {
    renderApp()
    expect(
      screen.getByText(
        'It does not diagnose. A risk estimate is a probability, not a conclusion about your health.',
      ),
    ).toBeInTheDocument()
  })
})

describe('the routes', () => {
  it('routes to the questionnaire', () => {
    renderApp('/assessment')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Health questionnaire')
    expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument()
  })

  it('sends a visitor without a session from the history to the sign-in', () => {
    renderApp('/history')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in')
  })

  it('shows the not-found page for an unknown address', () => {
    renderApp('/does-not-exist')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found')
  })
})
