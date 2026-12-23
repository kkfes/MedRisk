import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { EXAMPLE_RECORDS } from '../api/mock'
import type { AssessmentResult } from '../api/types'
import { signedInMock } from './signedIn'

async function renderHistory(seed?: AssessmentResult[], path = '/history') {
  const { api, session } = await signedInMock(seed)
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return { user, api, session }
}

describe('the assessment history', () => {
  it('lists every assessment with its date, every risk and their category (FR-06)', async () => {
    await renderHistory()

    await waitFor(() =>
      expect(screen.getByRole('table')).toBeInTheDocument(),
    )

    const rows = screen.getAllByRole('row')
    // The header row and the two example records.
    expect(rows).toHaveLength(3)

    expect(screen.getByRole('rowheader', { name: /^2026-06-04/ })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: /^2026-01-12/ })).toBeInTheDocument()
    expect(screen.getByText('7 %')).toBeInTheDocument()
    expect(screen.getByText('9 %')).toBeInTheDocument()
    expect(screen.getAllByText('Low risk')).toHaveLength(6)
  })

  it('links every record to its report', async () => {
    await renderHistory()

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument())
    const links = screen.getAllByRole('link', { name: 'Open the report' })
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute('href', '/report/mock-assessment-2')
  })

  it('shows the trend chart when there are two assessments (FR-07)', async () => {
    await renderHistory()

    await waitFor(() => expect(screen.getByRole('img')).toBeInTheDocument())
    const chart = screen.getByRole('img')
    expect(chart).toHaveAccessibleName(
      /Cardiovascular disease: rose from 7 % to 9 %; Type 2 diabetes: rose from 4 % to 5 %; Chronic kidney disease: stayed the same, 3 % and 3 %; Fatty liver disease: fell from 18 % to 15 %/,
    )
    // One series per disease, each with a point per assessment.
    expect(document.querySelectorAll('.chart__point--cvd')).toHaveLength(2)
    expect(document.querySelectorAll('.chart__point--t2d')).toHaveLength(2)
    expect(document.querySelectorAll('.chart__point--fld')).toHaveLength(2)
  })

  it('keeps the records that were made before a disease was added', async () => {
    const [first, second] = EXAMPLE_RECORDS
    const old = { ...first, risks: first.risks.slice(0, 2) }
    await renderHistory([old, second])

    await waitFor(() => expect(screen.getByRole('img')).toBeInTheDocument())
    expect(screen.getByRole('img')).not.toHaveAccessibleName(/Fatty liver/)
    expect(document.querySelectorAll('.chart__point--fld')).toHaveLength(1)
    expect(within(screen.getAllByRole('row')[2]).getAllByText('—')).toHaveLength(2)
  })

  it('shows a hint instead of the chart with less than two assessments (FR-07)', async () => {
    await renderHistory([])

    await waitFor(() =>
      expect(
        screen.getByText('Make at least two assessments to see the trend of your risk over time.'),
      ).toBeInTheDocument(),
    )
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('asks before a record is deleted and deletes it after the confirmation (FR-06)', async () => {
    const { user } = await renderHistory()

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument())
    const buttons = screen.getAllByRole('button', { name: 'Delete this record' })
    await user.click(buttons[0])

    expect(screen.getByText('Delete this record? It cannot be undone.')).toBeInTheDocument()
    // Nothing is deleted before the confirmation.
    expect(screen.getAllByRole('row')).toHaveLength(3)

    await user.click(screen.getByRole('button', { name: 'Yes, delete the record' }))

    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(2))
    expect(screen.getByText('The record was deleted.')).toBeInTheDocument()
  })

  it('keeps the record when the confirmation is cancelled', async () => {
    const { user } = await renderHistory()

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument())
    await user.click(screen.getAllByRole('button', { name: 'Delete this record' })[0])
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.getAllByRole('row')).toHaveLength(3)
    expect(screen.queryByText('The record was deleted.')).toBeNull()
  })

  it('deletes the account with all its records and ends the session (NFR-04)', async () => {
    const { user, api, session } = await renderHistory(undefined, '/account')

    await user.click(screen.getByRole('button', { name: 'Delete my account' }))
    expect(
      screen.getByText('Delete the account and all its records? This cannot be undone.'),
    ).toBeInTheDocument()
    expect(session.getState().session).not.toBeNull()

    await user.click(screen.getByRole('button', { name: 'Yes, delete the account' }))

    await waitFor(() =>
      expect(screen.getByText('The account and all its records were deleted.')).toBeInTheDocument(),
    )
    expect(session.getState().session).toBeNull()
    await expect(api.listAssessments()).rejects.toMatchObject({ status: 401 })
  })

  it('shows an empty state when there is no assessment', async () => {
    await renderHistory([])

    await waitFor(() => expect(screen.getByText('There is no assessment yet.')).toBeInTheDocument())
    expect(screen.getByRole('link', { name: 'Make an assessment' })).toHaveAttribute(
      'href',
      '/assessment',
    )
  })

  it('shows the model version of every record', async () => {
    await renderHistory()

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument())
    const row = screen.getAllByRole('row')[1]
    expect(within(row).getAllByText(/mock-illustrative-1\.0/).length).toBeGreaterThan(0)
  })
})
