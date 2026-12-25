import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import type { LabReport } from '../api/types'
import { buildSeries } from '../labs/history'
import { LAB_TESTS } from '../labs/tests'
import { changeLimits, limitsOf, variationOf, WITHIN_SUBJECT_CV } from '../labs/variation'
import { signedInMock } from './signedIn'

type Entry = LabReport['entries'][number]

const entry = (test_id: string, value: string, unit: string, low: number | null = null, high: number | null = null): Entry => ({
  test_id, value, unit, printed_range: low === null && high === null ? null : { low, high },
})
const report = (taken_on: string, entries: Entry[], others: LabReport['others'] = []): LabReport => ({
  id: taken_on, created_at: `${taken_on}T10:00:00Z`, taken_on, sex: null, entries, others,
})
/** One test over several months. */
const seriesOf = (id: string, unit: string, ...values: string[]) =>
  buildSeries(values.map((value, month) => report(`2026-0${month + 1}-10`, [entry(id, value, unit)])))[0]

describe('the reference change value (FR-22)', () => {
  it('gives the limits that EuBIVAS published for serum iron', () => {
    // Clin Chem Lab Med 2022, doi 10.1515/cclm-2022-1091, table 1: one direction, z = 1.645.
    // The published limits come from unrounded variations, hence the tolerance.
    for (const [cv, down, up] of [[24.9, 43.5, 76.9], [38.3, 57.7, 136.1], [25.6, 44, 78.5]]) {
      const limits = changeLimits(cv, 1.9, 1.645)
      expect(Math.abs(limits.up - up)).toBeLessThan(2)
      expect(Math.abs(limits.down - down)).toBeLessThan(0.5)
    }
  })

  it('knows every test except the sedimentation rate', () => {
    expect(LAB_TESTS.filter(({ id }) => !WITHIN_SUBJECT_CV[id]).map(({ id }) => id)).toEqual(['esr'])
    expect(limitsOf('esr')).toBeNull()
    expect(limitsOf(undefined)).toBeNull()
  })

  it.each([
    // Limits for glucose: +16.4 % and -14.1 %.
    ['glucose', 'mmol/L', '5.0', '5.8', false],
    ['glucose', 'mmol/L', '5.0', '5.9', true],
    ['glucose', 'mmol/L', '5.0', '4.3', false],
    ['glucose', 'mmol/L', '5.0', '4.2', true],
    ['hba1c', '%', '5.6', '5.8', false],
    ['hba1c', '%', '5.6', '6.0', true],
    ['triglycerides', 'mmol/L', '1.2', '1.9', false],
    ['triglycerides', 'mmol/L', '1.2', '2.4', true],
    // KDIGO 2024 calls a fall of the eGFR by 20 % more than variability; that is about this rise.
    ['creatinine', 'µmol/L', '80', '95', true],
  ])('%s in %s from %s to %s: larger than fluctuation is %s', (id, unit, from, to, real) => {
    expect(variationOf(seriesOf(id, unit, from, to))?.real).toBe(real)
  })

  it('judges the way back like the way there', () => {
    for (const { id, units } of LAB_TESTS) {
      if (id === 'esr') continue
      const there = variationOf(seriesOf(id, units[0].label, '100', '115'))
      const back = variationOf(seriesOf(id, units[0].label, '115', '100'))
      expect(back?.real, id).toBe(there?.real)
    }
  })

  it('compares values of different units', () => {
    const [series] = buildSeries([
      report('2026-01-10', [entry('glucose', '90', 'mg/dL')]),
      report('2026-02-10', [entry('glucose', '5.1', 'mmol/L')]),
    ])
    expect(variationOf(series)?.real).toBe(false)
  })

  it('sees a slow change behind small steps', () => {
    expect(variationOf(seriesOf('ldl', 'mmol/L', '3.0', '3.5', '4.1'))).toMatchObject({
      real: false, drift: { since: { takenOn: '2026-01-10' } },
    })
    expect(variationOf(seriesOf('ldl', 'mmol/L', '3.0', '3.3', '3.1'))?.drift).toBeNull()
  })

  it('has no verdict for a zero', () => {
    expect(variationOf(seriesOf('crp', 'mg/L', '0', '3'))).toBeNull()
    expect(variationOf(seriesOf('crp', 'mg/L', '3', '0'))).toBeNull()
  })
})

describe('the verdict on the page', () => {
  async function show(...reports: LabReport[]) {
    const mock = await signedInMock()
    for (const one of reports) await mock.api.createLabReport(one)
    render(
      <MemoryRouter initialEntries={['/history/labs']}>
        <AppShell api={mock.api} session={mock.session}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
  }

  it('says that a small change of a high value does not make it normal', async () => {
    await show(
      report('2026-01-10', [entry('glucose', '6.4', 'mmol/L', 3.9, 6.1)]),
      report('2026-06-10', [entry('glucose', '6.6', 'mmol/L', 3.9, 6.1)]),
    )
    const card = await screen.findByRole('article', { name: 'Glucose' })
    expect(card).toHaveTextContent('This difference may be chance.')
    expect(card).toHaveTextContent('The value itself is outside the range, so it still needs attention.')
    expect(card).toHaveTextContent('Rise: 3.1 %. Usual fluctuation: up to 16.4 %.')
  })

  it('names a slow change instead of calling its last step chance', async () => {
    await show(
      report('2026-01-10', [entry('ldl', '3.1', 'mmol/L', null, 3)]),
      report('2026-06-10', [entry('ldl', '3.6', 'mmol/L', null, 3)]),
      report('2026-12-10', [entry('ldl', '4.2', 'mmol/L', null, 3)]),
    )
    const card = await screen.findByRole('article', { name: /LDL/ })
    expect(card).toHaveTextContent('since your first result (2026-01-10) the change is larger')
    expect(card).toHaveTextContent('Rise: 35.5 %. Usual fluctuation: up to 26.5 %.')
    expect(card).not.toHaveTextContent('may be chance')
  })

  it('names a large change, the method and its sources', async () => {
    await show(
      report('2026-01-10', [entry('glucose', '7.3', 'mmol/L', 3.9, 6.1)]),
      report('2026-06-10', [entry('glucose', '5.4', 'mmol/L', 3.9, 6.1)]),
    )
    const card = await screen.findByRole('article', { name: 'Glucose' })
    expect(card).toHaveTextContent('Probably a real change.')
    expect(card).toHaveTextContent('Fall: 26 %. Usual fluctuation: up to 14.1 %.')
    expect(card).not.toHaveTextContent('needs attention')
    await userEvent.click(screen.getByText('How MedRisk tells a real change from chance'))
    expect(screen.getByRole('link', { name: /EFLM Biological Variation Database, the/ })).toBeVisible()
  })

  it('gives no verdict without data and stays silent when nothing changed', async () => {
    const other = { name: 'Lymphocytes', unit: '%', sample: 'blood' as const, printed_range: { low: 19, high: 37 } }
    await show(
      report('2026-01-10', [entry('esr', '5', 'mm/h', null, 15), entry('alt', '20', 'U/L', null, 33)], [{ ...other, value: '20' }]),
      report('2026-06-10', [entry('esr', '9', 'mm/h', null, 15), entry('alt', '20', 'U/L', null, 33)], [{ ...other, value: '30' }]),
    )
    await screen.findByRole('article', { name: 'Lymphocytes' })
    expect(screen.getAllByText(/has no published data/)).toHaveLength(2)
    const alt = screen.getByRole('article', { name: /ALT/ })
    expect(within(alt).queryByText(/chance|real change|published data/)).toBeNull()
  })
})
