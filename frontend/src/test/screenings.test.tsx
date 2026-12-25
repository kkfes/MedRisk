import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { EXAMPLE_RECORDS } from '../api/mock'
import { covers, planScreenings, readBirthYear, SCREENINGS } from '../screenings/rules'
import { connectedMock, signedInMock } from './signedIn'

const ids = (items: Array<{ screening: { id: string } }>) => items.map(({ screening }) => screening.id)

/** The ages between 18 and 90 at which a screening is due. */
function dueAges(id: string, sex: 'female' | 'male') {
  return Array.from({ length: 73 }, (_, index) => index + 18).filter((age) =>
    ids(planScreenings(2026 - age, sex, 2026).now).includes(id),
  )
}

function steps(from: number, to: number, every: number) {
  return Array.from({ length: (to - from) / every + 1 }, (_, index) => from + index * every)
}

describe('the rules of the screenings (order ҚР ДСМ-174/2020 as amended on 10 July 2026)', () => {
  it('are due at the ages of the order only', () => {
    for (const sex of ['female', 'male'] as const) {
      expect(dueAges('heart', sex)).toEqual(steps(40, 76, 2))
      expect(dueAges('colon', sex)).toEqual(steps(50, 76, 2))
      expect(dueAges('lung', sex)).toEqual(steps(50, 70, 2))
    }
    expect(dueAges('breast', 'female')).toEqual(steps(40, 76, 2))
    expect(dueAges('cervix', 'female')).toEqual([30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70, 74])
    expect(dueAges('stroke', 'male')).toEqual(steps(50, 76, 2))
  })

  it('keep the screenings of one sex away from the other', () => {
    expect(dueAges('breast', 'male')).toEqual([])
    expect(dueAges('cervix', 'male')).toEqual([])
    expect(dueAges('stroke', 'female')).toEqual([])
  })

  it('offer the hepatitis test to every adult in any year', () => {
    for (const age of [18, 19, 47, 90]) {
      expect(ids(planScreenings(2026 - age, 'male', 2026).anyYear)).toEqual(['hepatitis'])
    }
  })

  it('name the next year of what is not due yet', () => {
    const { now, later } = planScreenings(1975, 'female', 2026) // 51
    expect(now).toEqual([])
    expect(later.map(({ screening, year, age }) => [screening.id, year, age])).toEqual([
      ['heart', 2027, 52],
      ['breast', 2027, 52],
      ['colon', 2027, 52],
      ['lung', 2027, 52],
      ['cervix', 2029, 54],
    ])
    expect(planScreenings(1945, 'female', 2026).later).toEqual([])
  })

  it('accept the year of birth of an adult only', () => {
    expect(readBirthYear('1974', 2026)).toBe(1974)
    expect(readBirthYear('2008', 2026)).toBe(2008)
    for (const text of ['', '74', '2009', '1900', '19a4']) expect(readBirthYear(text, 2026)).toBeNull()
  })

  it('cover the ages between two screenings as well', () => {
    const at = (age: number) =>
      SCREENINGS.filter((entry) => covers(entry, { sex: 'female', age })).map(({ id }) => id)
    expect(at(29)).toEqual(['hepatitis'])
    expect(at(31)).toEqual(['cervix', 'hepatitis'])
    expect(at(77)).toEqual(['hepatitis'])
  })
})

function open(path: string, connected = connectedMock()) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={connected.api} session={connected.session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const thisYear = new Date().getFullYear()

describe('the page of the screenings (FR-20)', () => {
  it('shows a guest what is due this year, and the official source', async () => {
    const user = open('/screenings')
    expect(screen.queryByText('Breast cancer')).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Year of birth'), String(thisYear - 50))
    await user.click(screen.getByRole('radio', { name: 'Female' }))

    expect(screen.getByRole('status')).toHaveTextContent(`Screenings by age in ${thisYear}: 5`)
    const now = screen.getByRole('region', { name: /This year/ })
    expect(within(now).getByText('Breast cancer')).toBeInTheDocument()
    expect(within(now).getByText(/a pack a day for 20 years/)).toBeInTheDocument()
    expect(within(now).getAllByText(new RegExp(`in ${thisYear + 2}`))).not.toHaveLength(0)
    expect(screen.queryByText(/risk of a stroke/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /who has a screening/ })).toHaveAttribute(
      'href',
      'https://www.gov.kz/situations/331/858?lang=ru',
    )
    expect(screen.getByText(/changes of 2026-07-10/)).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Male' }))
    expect(screen.queryByText('Breast cancer')).not.toBeInTheDocument()
    expect(screen.getByText(/risk of a stroke/)).toBeInTheDocument()
  })

  it('refuses the year of a child', async () => {
    const user = open('/screenings')
    await user.type(screen.getByLabelText('Year of birth'), String(thisYear - 10))
    expect(screen.getByLabelText('Year of birth')).toHaveAccessibleDescription(/for adults/)
  })

  it('fills in the saved date of birth and lets it be cleared', async () => {
    const connected = await signedInMock([])
    await connected.api.saveProfile({ birth_date: `${thisYear - 50}-05-01` })
    const user = open('/screenings', connected)

    const field = screen.getByLabelText('Year of birth')
    await waitFor(() => expect(field).toHaveValue(String(thisYear - 50)))
    await user.clear(field)
    expect(field).toHaveValue('')
  })
})

describe('the screenings in the report', () => {
  const [record] = EXAMPLE_RECORDS
  const mother = {
    ...record,
    created_at: new Date().toISOString(),
    input: { ...record.input, sex: 'female' as const, age: 62 },
  }

  it('lead to the page for the person of the report, not for the owner of the account', async () => {
    const connected = await signedInMock([mother])
    await connected.api.saveProfile({ birth_date: `${thisYear - 30}-05-01` })
    const user = open(`/report/${mother.id}`, connected)

    const block = await screen.findByRole('region', { name: 'Free screenings in Kazakhstan' })
    expect(within(block).getByText('Cervical cancer')).toBeInTheDocument()
    await user.click(within(block).getByRole('link'))

    expect(await screen.findByRole('radio', { name: 'Female' })).toBeChecked()
    await waitFor(() => expect(screen.getByLabelText('Year of birth')).toHaveValue(''))
  })
})
