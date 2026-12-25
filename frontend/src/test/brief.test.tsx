import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { EXAMPLE_RECORDS, MockMedRiskApi } from '../api/mock'
import type { AssessmentResult, RecommendationId } from '../api/types'
import { t } from '../i18n'
import { en } from '../i18n/en'
import { groupByPace, LINK_PACE, paceOf, PREGNANCY_PACE, type PaceRow } from '../labs/pace'
import { firstSteps } from '../risk/firstSteps'

const text = (key: string) => (en as Record<string, string>)[key]

const row = (change: Partial<PaceRow>): PaceRow => ({
  testId: 'glucose',
  amount: 7.3,
  status: 'high',
  urgent: false,
  diabetesRange: false,
  note: null,
  pregnancyFinding: null,
  ...change,
})

describe('how soon a doctor should see a value (FR-30)', () => {
  it('says the same as the advice of the combinations', () => {
    for (const key of Object.keys(en)) {
      const id = /^links\.(\w+)\.advice$/.exec(key)?.[1]
      if (!id) continue
      const expected = /in the coming days/.test(text(key))
        ? 'days'
        : /within a day or two/.test(text(key))
          ? 'tomorrow'
          : undefined
      expect(LINK_PACE[id as keyof typeof LINK_PACE], key).toBe(expected)
    }
  })

  it('says the same as the advice in a pregnancy', () => {
    for (const finding of ['glucose', 'diabetes', 'hemoglobin', 'creatinine', 'liver', 'platelets', 'ferritin', 'tsh'] as const) {
      const advice = text(`pregnancy.${finding}_advice`)
      const expected = /today or tomorrow/.test(advice)
        ? 'tomorrow'
        : /in the coming days/.test(advice)
          ? 'days'
          : undefined
      expect(PREGNANCY_PACE[finding === 'tsh' ? 'tsh_high' : finding], finding).toBe(expected)
    }
    expect(PREGNANCY_PACE.tsh_low).toBe(PREGNANCY_PACE.tsh_high)
  })

  it('knows the values with a time of their own', () => {
    expect(paceOf(row({ urgent: true }))).toBe('today')
    expect(paceOf(row({ diabetesRange: true }))).toBe('days')
    expect(paceOf(row({}))).toBeNull()
    expect(paceOf(row({ testId: 'triglycerides', amount: 10 }))).toBeNull()
    expect(paceOf(row({ testId: 'triglycerides', amount: 10.1 }))).toBe('days')
    expect(paceOf(row({ testId: 'potassium', status: 'low' }))).toBe('days')
    const kidneys = { id: 'kidneys_potassium', replaces: 'advice', sources: [] } satisfies PaceRow['note']
    expect(paceOf(row({ testId: 'potassium', note: kidneys }))).toBe('tomorrow')
    const platelets = { testId: 'platelets', status: 'low', pregnancyFinding: 'platelets' } as const
    expect(paceOf(row({ ...platelets, amount: 99 }))).toBe('today')
    expect(paceOf(row({ ...platelets, amount: 100 }))).toBe('days')
  })

  it('names a test once, under the shortest time', () => {
    const value = { value: '1', unit: '', status: 'high' as const }
    const groups = groupByPace(
      [row({ testId: 'potassium' })],
      [
        {
          id: 'kidneys_potassium',
          urgent: false,
          values: [{ test: 'creatinine', ...value }, { test: 'potassium', ...value }, { test: 'urea', ...value, status: 'normal' }],
        },
      ],
    )
    expect(groups).toEqual({ today: [], tomorrow: ['potassium', 'creatinine'], days: [] })
  })
})

function open(path: string, result?: AssessmentResult) {
  const api = new MockMedRiskApi()
  if (result) api.getAssessment = async () => result
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={api}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const isBefore = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('the brief result of the lab page (FR-30)', () => {
  afterEach(() => window.localStorage.clear())

  async function add(user: ReturnType<typeof userEvent.setup>, id: 'glucose' | 'potassium' | 'tsh', value: string) {
    await user.selectOptions(screen.getByLabelText(t('labs.add_label')), id)
    const name = t(`labs.${id}`).replace(/[()]/g, '\\$&')
    await user.type(screen.getByRole('textbox', { name: new RegExp(`^${name}`) }), value)
  }

  it('stands before the questions and links every value to its explanation', async () => {
    const user = open('/labs')
    await add(user, 'glucose', '7.3')
    await add(user, 'tsh', '2')
    const brief = screen.getByRole('region', { name: 'One value needs attention' })
    expect(isBefore(brief, screen.getByRole('heading', { name: t('complaints.title') }))).toBe(true)
    expect(brief).toHaveTextContent('1 of 2 values is outside its range.')
    expect(brief).toHaveTextContent('In the coming days: Glucose.')
    for (const link of within(brief).getAllByRole('link')) {
      const target = link.getAttribute('href') as string
      expect(document.querySelector(target), target).not.toBeNull()
    }
  })

  it('shows an urgent value first', async () => {
    const user = open('/labs')
    await add(user, 'glucose', '7.3')
    await add(user, 'potassium', '6.9')
    const brief = within(screen.getByRole('region', { name: 'One value should not wait' }))
    expect(brief.getByRole('alert')).toHaveTextContent(t('labs.urgent_title'))
    expect(brief.getByRole('alert')).toHaveTextContent('Potassium: 6.9 mmol/L')
    expect(brief.getByRole('alert')).toHaveTextContent('This value is far outside the range.')
    expect(brief.getByText('Today:').parentElement).toHaveTextContent('Today: Potassium.')
  })

  it('offers the emergency number for an urgent complaint', async () => {
    const user = open('/labs')
    await add(user, 'glucose', '5')
    const card = within(screen.getByRole('region', { name: t('complaints.title') }))
    await user.click(card.getByLabelText('Yes'))
    await user.click(card.getByLabelText(t('complaints.chest_pain')))
    const brief = within(screen.getByRole('region', { name: t('complaints.verdict_call') }))
    expect(brief.getByRole('link', { name: t('complaints.call_button') })).toHaveAttribute('href', 'tel:103')
  })
})

describe('the brief result of the report (FR-30)', () => {
  const recommend = (...ids: Array<[RecommendationId, 'today' | 'change' | 'tests' | 'doctor']>) => ({
    ...EXAMPLE_RECORDS[0],
    recommendations: ids.map(([id, group]) => ({ id, group })),
  })

  it('leaves out no value that a doctor should see', () => {
    const result = recommend(
      ['quit_smoking', 'change'], ['move_more', 'change'], ['eat_well', 'change'],
      ['check_lipids', 'tests'], ['check_kidneys', 'tests'],
      ['pressure_high', 'doctor'], ['glucose_high', 'doctor'], ['raised_estimates', 'doctor'],
    )
    expect(firstSteps(result, false)).toEqual([
      'pressure_high', 'glucose_high', 'quit_smoking', 'move_more', 'check_lipids',
    ])
    const well = recommend(['eat_well', 'change'], ['routine_visit', 'doctor'])
    expect(firstSteps(well, false)).toEqual(['eat_well', 'routine_visit'])
    expect(firstSteps(well, true)).toEqual(['eat_well'])
  })

  it('names what is urgent, the strongest factor of a raised estimate and the doubts', async () => {
    const result: AssessmentResult = {
      ...recommend(['pressure_urgent', 'today'], ['eat_well', 'change']),
      risks: [
        { target: 'cvd', probability: 0.4, category: 'very_high', summary: 'Heart.', warnings: ['Doubt.'] },
        { target: 't2d', probability: 0.02, category: 'low', summary: 'Sugar.' },
      ],
      factors: [
        { name: 'Age', target: 'cvd', direction: 'increases', contribution: 0.2 },
        { name: 'Smoking status', target: 'cvd', direction: 'increases', contribution: 0.3 },
        { name: 'Physical activity', target: 'cvd', direction: 'decreases', contribution: 0.9 },
        { name: 'Body weight', target: 't2d', direction: 'increases', contribution: 2 },
      ],
    }
    open('/report/a1', result)
    const brief = await screen.findByRole('region', { name: t('report.overview_title') })
    expect(within(brief).getByRole('alert')).toHaveTextContent(t('advice.pressure_urgent.title'))
    expect(brief).toHaveTextContent('Heart and vessels40 %')
    expect(brief).toHaveTextContent(`${t('brief.raises')}Smoking status${t('brief.start')}`)
    expect(brief).toHaveTextContent('Read this estimate with care: heart and vessels.')
    expect(isBefore(brief, screen.getByRole('heading', { name: t('complaints.title') }))).toBe(true)
    for (const link of within(brief).getAllByRole('link')) {
      const target = link.getAttribute('href') as string
      expect(document.querySelector(target), target).not.toBeNull()
    }
  })
})
