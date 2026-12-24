import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import type { LabReport } from '../api/types'
import { buildSeries, compareLast, difference, exactPoints, hasMixedSex } from '../labs/history'
import { findTakenOn } from '../labs/takenOn'
import { connectedMock, CREDENTIALS, signedInMock } from './signedIn'

type Entry = LabReport['entries'][number]
type Other = LabReport['others'][number]

const entry = (test_id: string, value: string, unit: string, low: number | null = null, high: number | null = null): Entry => ({
  test_id, value, unit, printed_range: low === null && high === null ? null : { low, high },
})
const other = (name: string, value: string, unit = '%', high: number | null = 10): Other => ({
  name, value, unit, sample: 'blood', printed_range: { low: null, high },
})
const report = (taken_on: string, entries: Entry[], others: Other[] = [], sex: LabReport['sex'] = null): LabReport => ({
  id: taken_on, created_at: `${taken_on}T10:00:00Z`, taken_on, sex, entries, others,
})

describe('the date of the sample', () => {
  it.each([
    ['Дата взятия: 12.12.2026 08:15', '2026-12-12'],
    ['Дата рождения: 01.02.1980 Дата взятия образца: 03.04.2026 Дата печати: 05.04.2026', '2026-04-03'],
    ['Взятие биоматериала 3.4.26', '2026-04-03'],
    ['Дата забора крови: 5 марта 2026 г.', '2026-03-05'],
    ['Collected: 2026-03-05 07:30', '2026-03-05'],
    ['COLLECTED: 03/25/2026', '2026-03-25'],
    ['Date collected: Mar 5, 2026  Date reported: Mar 6, 2026', '2026-03-05'],
    // Two readings, another date, no real day, a day that has not come.
    ['Collected: 03/04/2026', ''],
    ['Дата рождения: 01.02.1980', ''],
    ['Дата взятия: Дата печати: 05.04.2026', ''],
    ['Дата взятия: 31.02.2026', ''],
    ['Дата взятия: 01.01.2199', ''],
  ])('reads "%s" as "%s"', (line, date) => {
    expect(findTakenOn([line])).toBe(date)
  })

  it('reads a date below its heading and does not choose between two', () => {
    expect(findTakenOn(['Дата взятия', '12.03.2026 08:15'])).toBe('2026-03-12')
    expect(findTakenOn(['Дата печати Дата взятия', '12.03.2026 11.03.2026'])).toBe('')
    expect(findTakenOn(['Дата взятия: 12.03.2026', 'Дата взятия: 13.03.2026'])).toBe('')
  })
})

describe('the comparison of reports', () => {
  it('puts values of different units into the unit of the newest report', () => {
    const [glucose] = buildSeries([
      report('2026-06-01', [entry('glucose', '5.5', 'mmol/L', 3.9, 6.1)]),
      report('2026-01-01', [entry('glucose', '126', 'mg/dL', 70, 99)]),
    ])
    expect(glucose.unit).toBe('mmol/L')
    expect(glucose.points.map(({ value }) => value)).toEqual([6.99, 5.5])
    expect(glucose.points[0].range).toEqual({ low: 3.88, high: 5.49 })
    expect(glucose.points[0].printed).toEqual({ value: '126', unit: 'mg/dL' })
  })

  it('matches unknown tests by name, but not across units', () => {
    const keys = buildSeries([
      report('2026-01-01', [], [other('Лимфоциты, %', '30'), other('Железо', '5', 'мг/л')]),
      report('2026-06-01', [], [other('лимфоциты %', '31'), other('Железо', '5', 'мкмоль/л')]),
    ]).map(({ points }) => points.length)
    expect(keys).toEqual([2, 1, 1])
  })

  it('does not treat "<0.25" as an exact value', () => {
    const [series] = buildSeries([
      report('2026-01-01', [], [other('X', '<0.25')]),
      report('2026-06-01', [], [other('X', '3')]),
    ])
    expect(series.points).toHaveLength(2)
    expect(exactPoints(series)).toHaveLength(1)
  })

  it.each([
    ['5', 1, 6, '7', 1, 6, 'left'],
    ['7', 1, 6, '9', 1, 6, 'further'],
    ['9', 1, 6, '7', 1, 6, 'closer'],
    ['7', 1, 6, '7.1', 1, 6, 'outside'],
    ['7', 1, 6, '0.5', 1, 6, 'outside'],
    ['7', 1, 6, '5', 1, 6, 'returned'],
    ['4', 1, 6, '5', 1, 6, 'normal'],
    // The same number under the range of another laboratory.
    ['5.8', 1, 6, '5.8', 1, 5.5, 'left'],
  ])('compares %s (%s to %s) with %s (%s to %s): %s', (a, low1, high1, b, low2, high2, change) => {
    const [series] = buildSeries([
      report('2026-01-01', [entry('potassium', a, 'mmol/L', low1, high1)]),
      report('2026-06-01', [entry('potassium', b, 'mmol/L', low2, high2)]),
    ])
    expect(compareLast(exactPoints(series))).toBe(change)
  })

  it('takes the sex of another report only while the reports agree', () => {
    const old = report('2026-01-01', [entry('hemoglobin', '125', 'g/L')])
    const female = report('2026-02-01', [entry('hemoglobin', '125', 'g/L')], [], 'female')
    const male = report('2026-03-01', [entry('hemoglobin', '125', 'g/L')], [], 'male')
    expect(buildSeries([old, female])[0].points[0].status).toBe('normal')
    expect(buildSeries([old, female, male])[0].points[0].status).toBeNull()
    expect(hasMixedSex([old, female])).toBe(false)
    expect(hasMixedSex([female, male])).toBe(true)
  })

  it('subtracts without noise', () => {
    expect(difference(6.42, 5.1)).toBe(-1.32)
  })
})

function renderAt(path: string, { api, session }: ReturnType<typeof connectedMock>) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('saving and the history page', () => {
  async function addGlucose(user: ReturnType<typeof userEvent.setup>, value: string) {
    await user.selectOptions(screen.getByLabelText('Add a test by hand'), 'Glucose')
    await user.type(screen.getByLabelText('Glucose, value in mmol/L'), value)
  }

  it('saves on request only, with a date, and then saves a correction', async () => {
    const mock = await signedInMock()
    const user = renderAt('/labs', mock)
    await addGlucose(user, '7,3')
    expect(await mock.api.listLabReports()).toEqual([])

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByLabelText('Date of the sample')).toHaveFocus()
    expect(await mock.api.listLabReports()).toEqual([])

    await user.type(screen.getByLabelText('Date of the sample'), '2026-03-05')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('The results are saved in your account.')).toBeInTheDocument()
    expect(await mock.api.listLabReports()).toMatchObject([
      { taken_on: '2026-03-05', entries: [{ test_id: 'glucose', value: '7.3' }] },
    ])

    await user.type(screen.getByLabelText('Glucose, value in mmol/L'), '1')
    await user.click(screen.getByRole('button', { name: 'Save the changes' }))
    await screen.findByText('The results are saved in your account.')
    const saved = await mock.api.listLabReports()
    expect(saved).toHaveLength(1)
    expect(saved[0].entries[0].value).toBe('7.31')
  })

  it('keeps the values of a guest during the sign-in and says when a report is a copy', async () => {
    const mock = connectedMock()
    await mock.api.register(CREDENTIALS)
    const user = renderAt('/labs', mock)
    await addGlucose(user, '5')
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'Sign in' }))
    await user.type(screen.getByLabelText(/^E-mail/), CREDENTIALS.email)
    await user.type(screen.getByLabelText('Password'), CREDENTIALS.password)
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByLabelText('Glucose, value in mmol/L')).toHaveValue('5')

    await mock.api.createLabReport({
      ...report('2026-03-05', [entry('glucose', '5', 'mmol/L')]),
    })
    await user.type(screen.getByLabelText('Date of the sample'), '2026-03-05')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('You have already saved this report.')
  })

  it('shows the changes, opens a report and deletes one', async () => {
    const mock = await signedInMock()
    await mock.api.createLabReport(
      report('2026-01-10', [entry('glucose', '7.3', 'mmol/L', 3.9, 6.1), entry('alt', '20', 'U/L', null, 33)]),
    )
    await mock.api.createLabReport(
      report('2026-06-10', [entry('glucose', '6.4', 'mmol/L', 3.9, 6.1), entry('alt', '22', 'U/L', null, 33), entry('crp', '1', 'mg/L')]),
    )
    const user = renderAt('/labs/history', mock)

    const card = await screen.findByRole('article', { name: 'Glucose' })
    expect(card).toHaveTextContent('Still outside the range, but closer to it. Down by 0.9: it was 7.3 on 2026-01-10.')
    expect(within(card).getByRole('img', { name: 'Line chart. Glucose: 7.3 mmol/L on 2026-01-10, 6.4 mmol/L on 2026-06-10' })).toBeInTheDocument()
    expect(screen.getByText('Need attention: 1')).toBeInTheDocument()
    expect(screen.getByText('Other values: 1')).toBeInTheDocument()
    expect(screen.getByText(/only one exact value so far, not shown here: 1/)).toBeInTheDocument()

    const row = screen.getByRole('row', { name: /^2026-01-10/ })
    await user.click(within(row).getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))
    await waitFor(() => expect(screen.queryByRole('article')).toBeNull())
    expect(screen.getByText(/One report is saved/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByLabelText('Glucose, value in mmol/L')).toHaveValue('6.4')
    expect(screen.getByText('The results are saved in your account.')).toBeInTheDocument()
  })

  it('draws the values in the account with the range of each report, those outside first', async () => {
    const mock = await signedInMock()
    const steady = ['alt', 'ast', 'creatinine', 'potassium']
    await mock.api.createLabReport(
      report('2026-01-10', [...steady.map((id) => entry(id, '20', 'U/L', 10, 33)), entry('glucose', '5', 'mmol/L', 3.9, 6.1)]),
    )
    await mock.api.createLabReport(
      report('2026-06-10', [...steady.map((id) => entry(id, '20', 'U/L', 10, 33)), entry('glucose', '5.8', 'mmol/L', 3.9, 5.5)]),
    )
    renderAt('/account', mock)

    const charts = await screen.findByRole('region', { name: 'How your lab results change' })
    await within(charts).findAllByRole('article')
    expect(within(charts).getAllByRole('article')).toHaveLength(4)
    expect(within(charts).getByRole('link', { name: 'All values that can be compared: 5' })).toHaveAttribute('href', '/history/labs')

    const first = within(charts).getAllByRole('article')[0]
    expect(first).toHaveTextContent('Glucose5.8 mmol/L 2026-06-10 Above the range (3.9 to 5.5)')
    const [january, june] = first.querySelectorAll('.line-chart__range')
    expect(Number(june.getAttribute('height'))).toBeLessThan(Number(january.getAttribute('height')))
    expect(first.querySelectorAll('circle.is-outside')).toHaveLength(1)

    const chart = within(first).getByRole('img')
    chart.getBoundingClientRect = () => ({ left: 0, width: 320 }) as DOMRect
    fireEvent.pointerDown(chart, { clientX: 50 })
    expect(first).toHaveTextContent('5 mmol/L 2026-01-10 Normal (3.9 to 6.1)')
  })

  it('keeps two reports of one day apart', async () => {
    const mock = await signedInMock()
    await mock.api.createLabReport(report('2026-01-10', [entry('glucose', '5', 'mmol/L', 3.9, 6.1)]))
    await mock.api.createLabReport(report('2026-01-10', [entry('glucose', '6', 'mmol/L', 3.9, 6.1)]))
    renderAt('/history/labs', mock)
    const card = await screen.findByRole('article', { name: 'Glucose' })
    const places = [...card.querySelectorAll('circle')].map((point) => point.getAttribute('cx'))
    expect(new Set(places).size).toBe(2)
  })

  it('shows a range without a lower end also when every value lies above it', async () => {
    const mock = await signedInMock()
    await mock.api.createLabReport(report('2026-01-10', [entry('ldl', '4.1', 'mmol/L', null, 3)]))
    await mock.api.createLabReport(report('2026-06-10', [entry('ldl', '3.2', 'mmol/L', null, 3)]))
    renderAt('/history/labs', mock)
    const card = await screen.findByRole('article', { name: /LDL/ })
    const area = card.querySelector('.line-chart__range')
    expect(Number(area?.getAttribute('height'))).toBeGreaterThan(10)
  })

  it('stands next to the risks on the history page, also under its first address', async () => {
    const user = renderAt('/labs/history', await signedInMock())
    const parts = screen.getByRole('navigation', { name: 'Parts of the history' })
    expect(within(parts).getByRole('link', { name: 'Lab results' })).toHaveAttribute('aria-current', 'page')
    expect(await screen.findByText(/no saved results yet/)).toBeInTheDocument()

    await user.click(within(parts).getByRole('link', { name: 'Risks' }))
    expect(await screen.findByRole('heading', { name: 'All assessments' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Risks' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page')
  })

  it('sends a guest to the sign-in', () => {
    renderAt('/labs/history', connectedMock())
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in')
  })
})
