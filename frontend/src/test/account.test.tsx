import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { EXAMPLE_RECORDS } from '../api/mock'
import type { AssessmentInput, AssessmentResult, FactorContribution } from '../api/types'
import { answerChanges, driversOf, riskChanges } from '../risk/compare'
import { chartTicks, modelChanges, riskPoints } from '../risk/trend'
import { signedInMock } from './signedIn'

const [FIRST, SECOND] = EXAMPLE_RECORDS

function factor(name: string, signed: number): FactorContribution {
  return {
    name,
    target: 'cvd',
    direction: signed > 0 ? 'increases' : 'decreases',
    contribution: Math.abs(signed),
  }
}

function record(
  base: AssessmentResult,
  factors: FactorContribution[],
  input: Partial<AssessmentInput> = {},
): AssessmentResult {
  return { ...base, factors, input: { ...base.input, ...input } }
}

const OLD = record(FIRST, [factor('Age', 0.5), factor('Body mass index', 0.4), factor('Smoking', 0.3)], {
  weight_kg: 80,
  smoking_status: 'yes',
})
const NEW = record(SECOND, [factor('Age', 0.52), factor('Body mass index', 0.1), factor('Smoking', -0.2)], {
  weight_kg: 70,
  smoking_status: 'no',
})

async function renderAccount(seed?: AssessmentResult[]) {
  const connected = await signedInMock(seed)
  render(
    <MemoryRouter initialEntries={['/account']}>
      <AppShell api={connected.api} session={connected.session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return { ...connected, user: userEvent.setup() }
}

const region = (name: string) => screen.findByRole('region', { name })

describe('the account page', () => {
  it('shows the last result with the change since the one before', async () => {
    await renderAccount()

    const latest = within(await region('Your latest result'))
    expect(latest.getByText('9 %')).toBeInTheDocument()
    expect(latest.getByText('2 pp higher')).toBeInTheDocument()
    expect(latest.getByText('3 pp lower')).toBeInTheDocument()
    expect(latest.getByText('no change')).toBeInTheDocument()
    expect(latest.getByRole('link', { name: 'Open the report' })).toHaveAttribute(
      'href',
      '/report/mock-assessment-2',
    )
    expect(screen.getByText(/not a diagnosis\. Discuss/)).toBeInTheDocument()
  })

  it('draws a chart for every disease, with the same values as a table (FR-07)', async () => {
    await renderAccount()

    const trend = within(await region('Trend of your risk over time'))
    expect(trend.getAllByRole('img').map((chart) => chart.getAttribute('aria-label'))).toEqual([
      'Line chart. Cardiovascular disease: 7 % on 2026-01-12, 9 % on 2026-06-04',
      'Line chart. Type 2 diabetes: 4 % on 2026-01-12, 5 % on 2026-06-04',
      'Line chart. Chronic kidney disease: 3 % on 2026-01-12, 3 % on 2026-06-04',
      'Line chart. Fatty liver disease: 18 % on 2026-01-12, 15 % on 2026-06-04',
    ])
    expect(trend.getAllByRole('row', { hidden: true })[2]).toHaveTextContent('7 %4 %3 %18 %')
  })

  it('shows the value under the pointer', async () => {
    await renderAccount()

    const chart = (await screen.findAllByRole('img'))[0]
    chart.getBoundingClientRect = () => ({ left: 0, width: 320 }) as DOMRect
    const readout = chart.parentElement?.querySelector('.line-chart__readout')
    expect(readout).toHaveTextContent('9 % 2026-06-04')
    fireEvent.pointerMove(chart, { clientX: 50 })
    expect(readout).toHaveTextContent('7 % 2026-01-12')
    fireEvent.pointerLeave(chart)
    expect(readout).toHaveTextContent('9 % 2026-06-04')
  })

  it('compares the answers and what moved the estimate', async () => {
    await renderAccount([OLD, NEW])

    const compare = within(await region('Compare two results'))
    expect(compare.getByText('Weight').closest('div')).toHaveTextContent('80 kg')
    expect(compare.getByText('Weight').closest('div')).toHaveTextContent('70 kg')
    expect(compare.queryByText('Height')).toBeNull()

    await compare.findByText('What moved the estimate')
    const items = compare.getAllByRole('listitem')
    expect(items.map((item) => item.querySelector('.factor__name')?.textContent)).toEqual([
      'Smoking',
      'Body mass index',
      'Age',
    ])
    expect(items[0]).toHaveTextContent('lowered the estimate')
    expect(items[2]).toHaveTextContent('raised the estimate')
    expect(compare.getByText(/does not mean that a treatment helped/)).toBeInTheDocument()
  })

  it('compares any two records, the older one as "before"', async () => {
    const third = { ...OLD, id: 'third', created_at: '2026-09-01T09:30:00.000Z' }
    const { user } = await renderAccount([OLD, NEW, third])

    const compare = within(await region('Compare two results'))
    await user.selectOptions(compare.getByLabelText('Second assessment'), OLD.id)
    expect(compare.getByRole('table')).toHaveAccessibleName(/^Before: 2026-01-12.* After: 2026-06-04/)
    const picked = within(compare.getByLabelText('First assessment'))
    expect(picked.getByRole('option', { name: /2026-01-12/ })).toBeDisabled()
  })

  it('warns about another model version and names no cause then', async () => {
    const old = { ...OLD, model_version: '0.2.0', risks: OLD.risks.slice(0, 2) }
    await renderAccount([old, NEW])

    const compare = within(await region('Compare two results'))
    expect(compare.getByText(/different versions of the model/)).toBeInTheDocument()
    expect(compare.getAllByText('only one of the results has it')).toHaveLength(2)
    await vi.waitFor(() => expect(compare.queryByText('Loading the result …')).toBeNull())
    expect(compare.queryByText('What moved the estimate')).toBeNull()
    expect(document.querySelectorAll('.line-chart__break').length).toBeGreaterThan(0)
  })

  it('shows the measurements and leaves out the ones never given', async () => {
    const skipped = { systolic_bp: undefined, total_cholesterol: undefined }
    await renderAccount([record(OLD, [], { ...skipped, weight_kg: 80 }), record(NEW, [], skipped)])

    const measures = within(await region('Your measurements'))
    const titles = measures.getAllByRole('heading', { level: 3 }).map((title) => title.textContent)
    expect(titles).toEqual(['Weight', 'Body mass index', 'Resting pulse', 'HDL cholesterol', 'Fasting glucose'])
    expect(measures.getByText('Usually from 1.2')).toBeInTheDocument()
    expect(measures.getByText(/^Not given yet: Systolic blood pressure, Total cholesterol, ALT, GGT, Triglycerides\./)).toBeInTheDocument()
  })

  it('explains itself after the first assessment and before it', async () => {
    await renderAccount([SECOND])
    expect(await screen.findByText(/After the next one you will see here/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Compare two results' })).toBeNull()
    expect(screen.getByText(/Make at least two assessments/)).toBeInTheDocument()
  })

  it('invites to the first assessment and keeps the deletion', async () => {
    await renderAccount([])
    expect(await screen.findByRole('link', { name: 'Make an assessment' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete my account' })).toBeInTheDocument()
  })

  it('keeps the deletion of the account when the records cannot be loaded', async () => {
    const connected = await signedInMock()
    vi.spyOn(connected.api, 'listAssessments').mockRejectedValue(new Error('Server down'))
    render(
      <MemoryRouter initialEntries={['/account']}>
        <AppShell api={connected.api} session={connected.session}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Server down')
    expect(screen.getByRole('button', { name: 'Delete my account' })).toBeInTheDocument()
  })
})

describe('the comparison of two records', () => {
  it('computes the difference from the displayed values', () => {
    const with_ = (probability: number) => ({
      risks: [{ target: 'cvd' as const, category: 'low' as const, probability }],
    })
    // 1.04 % and 1.26 % are shown as 1 % and 1.3 %.
    expect(riskChanges(with_(0.0104), with_(0.0126))[0].difference).toBe(0.3)
  })

  it('names a factor that only one record has and does not guess its share', () => {
    const skipped = { ...NEW, factors: NEW.factors.filter(({ name }) => name !== 'Smoking') }
    const found = driversOf(OLD, skipped, 'cvd')
    expect(found?.unmatched).toEqual(['Smoking'])
    expect(found?.drivers.map(({ name }) => name)).toEqual(['Body mass index', 'Age'])
  })

  it('shows an answer that an older record does not have', () => {
    const old = { ...NEW.input, diagnosed_diabetes: undefined }
    expect(answerChanges(old, NEW.input)).toMatchObject([
      { id: 'diabetes', before: 'not answered', after: 'No' },
    ])
  })
})

describe('the data of the charts', () => {
  it('orders the points by time and skips records without the disease', () => {
    const old = { ...FIRST, risks: FIRST.risks.slice(0, 2) }
    expect(riskPoints([SECOND, old], 'cvd').map(({ value }) => value)).toEqual([7, 9])
    expect(riskPoints([SECOND, old], 'fld')).toHaveLength(1)
    expect(modelChanges([SECOND, { ...old, model_version: '0.2.0' }])).toEqual([SECOND.created_at])
  })

  it.each([
    [[7, 9], true, [0, 5, 10]],
    [[70, 80], false, [70, 75, 80]],
    [[80, 80], false, [75, 80, 85]],
    [[1.1, 1.2, 1.3], false, [1.1, 1.2, 1.3]],
  ])('puts round grid lines around %j', (values, fromZero, ticks) => {
    expect(chartTicks(values, fromZero)).toEqual(ticks)
  })

  it.each([[0, 0], [0.1, 0.1], [99, 100], [3.7, 251]])('covers the values %d and %d', (a, b) => {
    for (const fromZero of [true, false]) {
      const ticks = chartTicks([a, b], fromZero)
      expect(ticks[0]).toBeLessThanOrEqual(a)
      expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(b)
      expect(ticks.length).toBeGreaterThan(1)
      expect(ticks.length).toBeLessThan(7)
    }
  })
})
