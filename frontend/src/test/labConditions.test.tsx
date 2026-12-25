import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { dictionaries, t, type TranslationKey } from '../i18n'
import { EFFECTS, effectsOn, MEDICINES, NO_CONDITIONS, relevantCauses } from '../labs/conditions'
import { interpret, questionnaireAnswers } from '../labs/interpret'
import { signedInMock } from './signedIn'

const glucose = (value: string) => ({ testId: 'glucose' as const, value, unit: 'mmol/L' })
const result = (status: 'low' | 'normal' | 'high', urgent = false) => ({ status, urgent })

describe('the conditions of a lab test (FR-23)', () => {
  it('explains a result only with an answer that the person gave', () => {
    const keys = (conditions: Partial<typeof NO_CONDITIONS>) =>
      effectsOn('glucose', result('high'), { ...NO_CONDITIONS, ...conditions }).map(({ key }) => key)
    expect(keys({})).toEqual([])
    expect(keys({ fasting: 'unknown', ill: 'unknown' })).toEqual([])
    expect(keys({ fasting: 'yes', ill: 'no' })).toEqual([])
    expect(keys({ fasting: 'no', ill: 'yes', medicines: ['steroids', 'statins'] })).toEqual([
      'conditions.food.glucose', 'conditions.illness.glucose', 'conditions.steroids.glucose',
    ])
  })

  it('looks at the direction: a cause that raises a value does not explain a low one', () => {
    const conditions = { ...NO_CONDITIONS, fasting: 'no', ill: 'yes' } as const
    expect(effectsOn('glucose', result('low'), conditions)).toEqual([])
    expect(effectsOn('ferritin', result('normal'), conditions)).toHaveLength(1)
    expect(effectsOn('ferritin', result('low'), conditions)).toEqual([])
  })

  it('never explains away an urgent result', () => {
    const conditions = { fasting: 'no', ill: 'yes', medicines: [...MEDICINES] } as const
    for (const { testId, results } of EFFECTS) {
      for (const status of results) {
        expect(effectsOn(testId, result(status, true), { ...conditions, medicines: [...MEDICINES] })).toEqual([])
      }
    }
  })

  it('has a source for every effect and asks about every medicine for a reason', () => {
    for (const { source } of EFFECTS) expect(source.url).toMatch(/^https:\/\//)
    for (const medicine of MEDICINES) expect(EFFECTS.some(({ cause }) => cause === medicine)).toBe(true)
    expect([...relevantCauses([glucose('5')])]).toEqual(['food', 'illness', 'steroids', 'glucose_lowering'])
  })

  it('tells nobody to stop a medicine', () => {
    const stop = /\b(stop|skip|pause|quit)\b|прекрат|отмен|перестан|пропус|тоқтат|өткізіп/i
    for (const dictionary of Object.values(dictionaries)) {
      for (const { key } of EFFECTS) expect(dictionary[key]).not.toMatch(stop)
      // The hint is the only text that speaks of it, and it says not to.
      expect(dictionary['conditions.medicines_hint' as TranslationKey]).toMatch(stop)
    }
  })

  it('uses the higher limit for diabetes after a meal and keeps such glucose out of the questionnaire', () => {
    expect(interpret(glucose('7.3'), '').diabetesRange).toBe(true)
    expect(interpret(glucose('7.3'), '', null, 'yes').diabetesRange).toBe(true)
    expect(interpret(glucose('7.3'), '', null, 'no')).toMatchObject({ diabetesRange: false, status: 'high' })
    expect(interpret(glucose('11.1'), '', null, 'no').diabetesRange).toBe(true)
    expect(questionnaireAnswers([glucose('7.3')], 'no')).toEqual({})
    expect(questionnaireAnswers([glucose('7.3')], 'unknown')).toEqual({ fasting_glucose: '7.3' })
  })

  async function renderLabs() {
    const mock = await signedInMock()
    render(
      <MemoryRouter initialEntries={['/labs']}>
        <AppShell api={mock.api} session={mock.session}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    const user = userEvent.setup()
    const add = async (test: string, value: string) => {
      await user.selectOptions(screen.getByLabelText('Add a test by hand'), test)
      const row = screen.getByRole('row', { name: new RegExp(`^${test.replace(/[()]/g, '\\$&')}`) })
      await user.type(within(row).getByRole('textbox'), value)
    }
    return { user, add, api: mock.api }
  }

  it('asks only what matters and marks the results at once', async () => {
    const { user, add } = await renderLabs()
    expect(screen.queryByRole('region', { name: t('conditions.title') })).toBeNull()
    await add('Glucose', '7.3')
    await add('Ferritin (iron stores)', '30')
    await user.click(screen.getByLabelText('Female'))
    const card = screen.getByRole('region', { name: t('conditions.title') })
    expect(within(card).queryByLabelText(/^Statins/)).toBeNull()

    const fasting = within(card).getByRole('group', { name: t('conditions.fasting') })
    const ill = within(card).getByRole('group', { name: t('conditions.ill') })
    await user.click(within(fasting).getByLabelText('Yes'))
    expect(within(card).getByRole('status')).toBeEmptyDOMElement()
    await user.click(within(ill).getByLabelText('No'))
    expect(within(card).getByRole('status')).toHaveTextContent(t('conditions.not_affected'))
    expect(screen.getByRole('article', { name: 'Glucose' })).toHaveTextContent(t('labs.diabetes_range'))

    await user.click(within(fasting).getByLabelText('No'))
    await user.click(within(ill).getByLabelText('Yes'))
    const finding = screen.getByRole('article', { name: 'Glucose' })
    expect(finding).toHaveTextContent(t('conditions.food.glucose'))
    expect(finding).toHaveTextContent(t('conditions.illness.glucose'))
    expect(finding).toHaveTextContent(t('conditions.may_explain_note'))
    expect(finding).not.toHaveTextContent(t('labs.diabetes_range'))
    expect(within(card).getByRole('status')).toHaveTextContent(
      'This may have changed: glucose, ferritin (iron stores).',
    )
    // A normal value that looks better than it is.
    expect(screen.getByRole('region', { name: t('conditions.hidden_title') })).toHaveTextContent(
      t('conditions.illness.ferritin'),
    )
  })

  it('does not call an urgent result clear', async () => {
    const { user, add } = await renderLabs()
    await add('Glucose', '26')
    const card = screen.getByRole('region', { name: t('conditions.title') })
    await user.click(within(card).getAllByLabelText('No')[0])
    await user.click(within(card).getAllByLabelText('No')[1])
    expect(within(card).getByRole('status')).toBeEmptyDOMElement()
    expect(screen.getByRole('article', { name: 'Glucose' })).not.toHaveTextContent(t('conditions.may_explain'))
  })

  it('saves the answers with the report and shows them when it is opened again', async () => {
    const { user, add, api } = await renderLabs()
    await add('Glucose', '7.3')
    await user.click(screen.getByLabelText(/^Steroid hormones/))
    await user.type(screen.getByLabelText('Date of the sample'), '2026-03-05')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('The results are saved in your account.')
    expect((await api.listLabReports())[0].conditions).toEqual({
      fasting: null, ill: null, medicines: ['steroids'], pregnancy: null,
    })

    await user.click(screen.getByRole('button', { name: 'Remove all values' }))
    await user.click(screen.getByRole('link', { name: 'History of lab results' }))
    await user.click(await screen.findByRole('button', { name: 'Open' }))
    expect(screen.getByLabelText(/^Steroid hormones/)).toBeChecked()
    expect(screen.getByText('The results are saved in your account.')).toBeInTheDocument()
  })
})
