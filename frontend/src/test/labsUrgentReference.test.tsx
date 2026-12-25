import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { MockMedRiskApi } from '../api/mock'
import type { LabReport } from '../api/types'
import { AppRoutes, AppShell } from '../App'
import { buildSheet } from '../doctor/sheet'
import { t } from '../i18n'
import { NO_CONDITIONS } from '../labs/conditions'
import { otherUrgentId, type OtherResult } from '../labs/interpret'
import { findLinks } from '../labs/links'
import type { ReferenceId } from '../labs/reference'

const blood = (name: string, value: string, unit: string, more: Partial<OtherResult> = {}): OtherResult =>
  ({ name, value, unit, sample: 'blood', ...more })

describe('urgent values of the tests without an explanation (FR-27)', () => {
  it.each([
    ['Натрий', '120', 'mmol/L', 'sodium.low'],
    ['Натрий', '121', 'mmol/L', null],
    ['Sodium', '160', 'mmol/L', 'sodium.high'],
    ['Sodium', '159', 'mmol/L', null],
    ['Кальций общий', '1,8', 'mmol/L', 'calcium.low'],
    ['Кальций общий', '1,81', 'mmol/L', null],
    ['Кальций общий', '3,5', 'mmol/L', 'calcium.high'],
    ['Calcium', '14.1', 'mg/dL', 'calcium.high'],
    ['Calcium', '13.9', 'mg/dL', null],
    ['Нейтрофилы', '0,5', '10⁹/L', 'neutrophils.low'],
    ['Нейтрофилы', '0,51', '10⁹/L', null],
    ['Нейтрофилы', '<0.5', '10⁹/L', 'neutrophils.low'],
    ['Нейтрофилы', '>0.4', '10⁹/L', null],
    ['Нейтрофилы', '', '10⁹/L', null],
    // Other tests with a similar name.
    ['Нейтрофилы', '0,4', '%', null],
    ['Палочкоядерные нейтрофилы', '0,1', '10⁹/L', null],
    ['Кальций ионизированный', '1,2', 'mmol/L', null],
    ['Кальций ионизированный', '4,8', 'mg/dL', null],
  ])('judges %s %s %s as %s', (name, value, unit, id) => {
    expect(otherUrgentId(blood(name, value, unit))).toBe(id)
  })

  it('takes a printed range beyond the limit for another test', () => {
    const calcium = (low: number, high: number) => blood('Кальций', '1.1', 'mmol/L', { printedRange: { low, high } })
    expect(otherUrgentId(calcium(1.15, 1.3))).toBeNull()
    expect(otherUrgentId(calcium(2.15, 2.55))).toBe('calcium.low')
    expect(otherUrgentId(blood('Натрий', '110', 'mmol/L', { sample: 'urine' }))).toBeNull()
  })

  it('makes the card of a combination urgent', () => {
    const others = [
      { result: blood('Кальций общий', '3.6', 'mmol/L'), status: 'high', urgent: true } as const,
      { result: blood('Паратгормон', '80', 'pg/mL'), status: 'high' } as const,
    ]
    const [link] = findLinks([], others, { sex: '', age: null }, NO_CONDITIONS)
    expect(link).toMatchObject({ id: 'calcium_parathyroid', urgent: true })
  })

  it('stands among the urgent values of the sheet for the doctor', () => {
    const report: LabReport = {
      id: '1', created_at: '2026-12-01T10:00:00Z', taken_on: '2026-12-01', sex: 'female', entries: [],
      others: [{ name: 'Sodium', value: '117', unit: 'mmol/L', sample: 'blood', printed_range: { low: 136, high: 145 } }],
    }
    expect(buildSheet(null, [], [report]).urgent).toEqual(['Sodium 117 mmol/L (2026-12-01)'])
  })
})

describe('the lab page with such a value', () => {
  afterEach(() => window.localStorage.clear())

  function open() {
    render(
      <MemoryRouter initialEntries={['/labs']}>
        <AppShell api={new MockMedRiskApi()}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    return userEvent.setup()
  }

  async function add(user: ReturnType<typeof userEvent.setup>, id: ReferenceId, value: string) {
    await user.selectOptions(screen.getByLabelText(t('labs.add_label')), `ref.${id}`)
    await user.type(screen.getByRole('textbox', { name: new RegExp(`^${t(`labs.ref.${id}`)}`) }), value)
  }

  it('asks to contact a doctor today and explains why', async () => {
    const user = open()
    await add(user, 'sodium', '117')
    const brief = within(screen.getByRole('region', { name: t('labs.verdict_urgent_one') }))
    expect(brief.getByRole('alert')).toHaveTextContent('Sodium: 117 mmol/L')
    expect(brief.getByText('Today:').parentElement).toHaveTextContent('Today: Sodium.')
    expect(document.querySelector(brief.getAllByRole('link')[0].getAttribute('href') as string)).not.toBeNull()
    expect(screen.getByText(t('urgent.sodium.low.do'))).toBeInTheDocument()
    expect(screen.queryByText(t('labs.others_text'))).toBeNull()
  })

  it('does not advise to repeat low white cells in a few weeks beside it', async () => {
    const user = open()
    await user.selectOptions(screen.getByLabelText(t('labs.add_label')), 'leukocytes')
    await user.type(screen.getByRole('textbox', { name: new RegExp(`^${t('labs.leukocytes')}`) }), '0.9')
    expect(screen.getByText(t('labs.leukocytes.low_advice'))).toBeInTheDocument()
    await add(user, 'neutrophils', '0.3')
    expect(screen.getByText(t('urgent.neutrophils.low.do'))).toBeInTheDocument()
    expect(screen.queryByText(t('labs.leukocytes.low_advice'))).toBeNull()
  })
})
