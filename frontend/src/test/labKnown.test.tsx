import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { LabConditions, LabReport } from '../api/types'
import { AppRoutes, AppShell } from '../App'
import { buildSheet } from '../doctor/sheet'
import { dictionaries, t } from '../i18n'
import { diseaseNote, DISEASE_RULES, DISEASES, relevantDiseases, type Disease } from '../labs/diseases'
import { buildSeries, toLabState, toReportInput } from '../labs/history'
import { interpret, otherStatus, type LabEntry } from '../labs/interpret'
import { NO_CONDITIONS } from '../labs/conditions'
import { findLinks } from '../labs/links'
import { asksPregnancy, PREGNANCY_RANGES, PREGNANCY_SOURCES, pregnancyFinding } from '../labs/pregnancy'
import { findSigns } from '../labs/signs'
import { LAB_TESTS, type LabTestId } from '../labs/tests'
import { variationOf } from '../labs/variation'
import { signedInMock } from './signedIn'

type Pregnancy = LabConditions['pregnancy']

const entry = (testId: LabTestId, value: string, unit = LAB_TESTS.find(({ id }) => id === testId)!.units[0].label): LabEntry => ({ testId, value, unit })
const judge = (test: LabEntry, pregnancy: Pregnancy, fasting: LabConditions['fasting'] = null) =>
  interpret(test, 'female', 30, fasting, pregnancy)

describe('lab results in a pregnancy (FR-29)', () => {
  it('judges haemoglobin by the limit of the trimester', () => {
    expect(judge(entry('hemoglobin', '112'), 'no').status).toBe('low')
    expect(judge(entry('hemoglobin', '112'), 'first').status).toBe('normal')
    expect(judge(entry('hemoglobin', '107'), 'second').status).toBe('normal')
    expect(judge(entry('hemoglobin', '107'), 'third').status).toBe('low')
    expect(judge(entry('hemoglobin', '10.4', 'g/dL'), 'second').status).toBe('low')
  })

  it('finds what the ordinary range calls normal', () => {
    for (const test of [entry('creatinine', '85'), entry('glucose', '5.1'), entry('alt', '35'), entry('ferritin', '27')]) {
      expect(judge(test, null).status).toBe('normal')
      expect(judge(test, 'third').status).not.toBe('normal')
    }
  })

  it('does not use the range of the report, which is mostly not meant for pregnancy', () => {
    const printed = { ...entry('creatinine', '85'), printedRange: { low: 44, high: 97 } }
    expect(judge(printed, 'second')).toMatchObject({ status: 'high', range: { low: null, high: 77 } })
    // Unchanged in pregnancy: here the range of the report still comes first.
    const potassium = { ...entry('potassium', '5.2'), printedRange: { low: 3.5, high: 5.3 } }
    expect(judge(potassium, 'second')).toMatchObject({ status: 'normal', pregnancy: 'usual' })
  })

  it('gives no verdict without a reliable range, for every such test', () => {
    for (const { id, plausible } of LAB_TESTS) {
      if (PREGNANCY_RANGES[id]) continue
      const result = judge({ ...entry(id, String(plausible[0])), printedRange: { low: 1, high: 2 } }, 'first')
      expect(result).toMatchObject({ status: null, range: null, pregnancy: 'none' })
    }
  })

  it('never hides an urgent value or one in the diabetes range', () => {
    expect(judge(entry('urea', '31'), 'third')).toMatchObject({ urgent: true, status: 'high' })
    expect(judge(entry('hba1c', '6.5'), 'first')).toMatchObject({ diabetesRange: true, status: 'high' })
    expect(judge(entry('hba1c', '5.4'), 'first').status).toBeNull()
    expect(judge(entry('glucose', '2.4'), 'first', 'no')).toMatchObject({ urgent: true, status: 'low' })
    for (const { id, urgent } of LAB_TESTS) {
      for (const limit of [urgent?.low, urgent?.high]) {
        if (limit == null) continue
        for (const fasting of ['yes', 'no'] as const) {
          expect(judge(entry(id, String(limit)), 'second', fasting)).toMatchObject({ urgent: true })
          expect(judge(entry(id, String(limit)), 'second', fasting).status).not.toBeNull()
        }
      }
    }
  })

  it('does not compare glucose after a meal with the fasting limit', () => {
    expect(judge(entry('glucose', '6'), 'second', 'yes').status).toBe('high')
    expect(judge(entry('glucose', '6'), 'second', 'no').status).toBeNull()
    expect(judge(entry('glucose', '11.1'), 'second', 'no').status).toBe('high')
  })

  it('leaves the other tests of the report without a verdict', () => {
    const sodium = { name: 'Sodium', value: '134', unit: 'mmol/L', sample: 'blood', printedRange: { low: 136, high: 145 } } as const
    expect(otherStatus(sodium, 'female', 'no')).toBe('low')
    expect(otherStatus(sodium, 'female', 'third')).toBeNull()
    expect(otherStatus({ name: 'Amylase', value: '130', unit: 'U/L', sample: 'blood' }, 'female', 'third')).toBe('high')
  })

  it('asks women of the possible age and nobody else', () => {
    expect(asksPregnancy('female', 30)).toBe(true)
    expect(asksPregnancy('female', null)).toBe(true)
    expect(asksPregnancy('female', 70)).toBe(false)
    expect(asksPregnancy('male', 30)).toBe(false)
    expect(asksPregnancy('', null)).toBe(false)
  })

  it('has a source for every range and finding', () => {
    for (const { sources } of Object.values(PREGNANCY_RANGES)) expect(sources.length).toBeGreaterThan(0)
    for (const sources of Object.values(PREGNANCY_SOURCES)) expect(sources.length).toBeGreaterThan(0)
    expect(pregnancyFinding('ast', { status: 'high', diabetesRange: false })).toBe('liver')
    expect(pregnancyFinding('potassium', { status: 'high', diabetesRange: false })).toBeNull()
  })

  const report = (taken_on: string, value: string, pregnancy: Pregnancy, test: LabTestId = 'hemoglobin'): LabReport => ({
    id: taken_on, created_at: `${taken_on}T10:00:00Z`, taken_on, sex: 'female', others: [],
    entries: [{ test_id: test, value, unit: entry(test, value).unit, printed_range: null }],
    conditions: { fasting: null, ill: null, medicines: [], pregnancy },
  })

  it('keeps the answer in the history and draws no sign of a disease from a pregnancy', () => {
    const reports = [report('2026-01-10', '107', 'second'), report('2026-05-10', '112', 'first')]
    const [series] = buildSeries(reports)
    expect(series.points.map(({ status }) => status)).toEqual(['normal', 'normal'])
    expect(variationOf(series)).toBeNull()
    expect(findSigns(reports, null)).toMatchObject({ signs: [], compared: [] })
    const low = reports.map((item) => ({ ...item, conditions: null }))
    expect(findSigns(low, null).signs.map(({ id }) => id)).toEqual(['anaemia'])
    expect(buildSheet(null, [], reports).factors[0]).toContain(t('pregnancy.first'))
  })

  it('opens a report from before this question, and forgets the answer with the other sex', () => {
    const old = { ...report('2026-01-10', '112', null), conditions: { fasting: null, ill: null, medicines: [] } }
    expect(toLabState(old).conditions.pregnancy).toBeNull()
    const state = toLabState(report('2026-01-10', '112', 'first'))
    expect(toReportInput(state, '').conditions?.pregnancy).toBe('first')
    expect(toReportInput({ ...state, sex: 'male' }, '').conditions).toBeNull()
  })
})

describe('diseases that the person already has (FR-29)', () => {
  const note = (test: LabTestId, value: number, status: 'low' | 'normal' | 'high', diseases = [...DISEASES], pregnant = false) =>
    diseaseNote(test, value, { status, urgent: false }, diseases, pregnant)?.id

  it('says nothing without an answer of the person or about an urgent value', () => {
    expect(note('hba1c', 8, 'high', [])).toBeUndefined()
    expect(diseaseNote('potassium', 7, { status: 'high', urgent: true }, ['kidneys'], false)).toBeNull()
  })

  it('uses the goals of the guidelines', () => {
    expect(note('hba1c', 7, 'high')).toBe('diabetes_hba1c_above')
    expect(note('hba1c', 6.9, 'high')).toBe('diabetes_hba1c_goal')
    expect(note('hba1c', 5.4, 'normal')).toBe('diabetes_hba1c_normal')
    expect(note('ldl', 1.4, 'normal')).toBe('heart_ldl')
    expect(note('ldl', 1.3, 'normal')).toBeUndefined()
    expect(note('ldl', 1.7, 'normal', ['kidneys'])).toBeUndefined()
    expect(note('ldl', 2, 'normal', ['diabetes'])).toBe('diabetes_ldl')
  })

  it('does not name these goals in a pregnancy', () => {
    expect(note('hba1c', 7.5, 'high', [...DISEASES], true)).toBeUndefined()
    expect(note('ldl', 3.5, 'high', [...DISEASES], true)).toBeUndefined()
    expect(diseaseNote('creatinine', 90, { status: 'high', urgent: false }, ['kidneys'], true)).toMatchObject({ replaces: null })
  })

  it('has texts and sources for every rule and asks only what matters', () => {
    for (const { id, replaces, sources } of DISEASE_RULES) {
      expect(sources.length).toBeGreaterThan(0)
      for (const dictionary of Object.values(dictionaries)) {
        expect(dictionary).toHaveProperty([`known.${id}`])
        expect(`known.${id}_advice` in dictionary).toBe(replaces === 'card')
      }
    }
    expect(relevantDiseases(['tsh'])).toEqual(['thyroid'])
    expect(relevantDiseases(['esr'])).toEqual([])
  })
})

describe('several values together (FR-28) with a pregnancy or a known disease (FR-29)', () => {
  const values = [
    entry('glucose', '8'), entry('hba1c', '7.2'), entry('triglycerides', '2.5'), entry('hdl', '0.9'),
    entry('creatinine', '120'), entry('urea', '9'), entry('tsh', '9'),
  ]
  const freeT4 = { result: { name: 'Free T4', value: '7', unit: 'pmol/L', sample: 'blood' as const }, status: 'low' as const }
  const links = (pregnancy: Pregnancy, diseases: Disease[] = []) =>
    findLinks(
      values.map((test) => ({ ...test, ...judge(test, pregnancy, 'yes') })),
      [freeT4],
      { sex: 'female', age: 40 },
      { ...NO_CONDITIONS, fasting: 'yes', pregnancy },
      diseases,
    ).map(({ id }) => id)

  it('does not call a disease new that the person already has', () => {
    const all = ['kidneys_urea', 'sugar_both', 'metabolic', 'thyroid_slow']
    expect(links('no')).toEqual(all)
    expect(links('no', ['diabetes'])).toEqual(['kidneys_urea', 'thyroid_slow'])
    expect(links('no', ['kidneys'])).toEqual(['sugar_both', 'metabolic', 'thyroid_slow'])
    expect(links('no', ['thyroid'])).toEqual(['kidneys_urea', 'sugar_both', 'metabolic'])
    expect(links('no', ['hypertension', 'heart'])).toEqual(all)
  })

  it('combines nothing and calculates no filtration rate in a pregnancy', () => {
    for (const trimester of ['first', 'second', 'third'] as const) expect(links(trimester)).toEqual([])
  })
})

describe('the questions on the lab page (FR-29)', () => {
  async function renderLabs(seed?: Parameters<typeof signedInMock>[0]) {
    const mock = await signedInMock(seed)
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

  it('does not tell a person with diabetes that it may be diabetes', async () => {
    const { user, add } = await renderLabs([])
    await add('Glucose', '8')
    const card = () => screen.getByRole('article', { name: 'Glucose' })
    expect(card()).toHaveTextContent(t('labs.diabetes_range'))
    await user.click(screen.getByLabelText(t('known.disease_diabetes')))
    expect(card()).not.toHaveTextContent(t('labs.diabetes_range'))
    expect(card()).not.toHaveTextContent(t('labs.glucose.high'))
    expect(card()).toHaveTextContent(t('known.diabetes_glucose_high'))
    expect(screen.getByText('Your diagnosis matters for: glucose. The details are below.')).toBeInTheDocument()
  })

  it('takes diabetes from the last risk questionnaire until the person changes it', async () => {
    const { EXAMPLE_RECORDS } = await import('../api/mock')
    const [record] = EXAMPLE_RECORDS
    const { user, add } = await renderLabs([
      { ...record, input: { ...record.input, diagnosed_diabetes: 'yes', diagnosed_hypertension: 'no' } },
    ])
    await add('Glucose', '6')
    const box = screen.getByLabelText(t('known.disease_diabetes'))
    await expect.poll(() => (box as HTMLInputElement).checked).toBe(true)
    await user.click(box)
    expect(box).not.toBeChecked()
    expect(screen.getByRole('article', { name: 'Glucose' })).toHaveTextContent(t('labs.glucose.high'))
  })

  it('names a lower goal for a value that the general range calls normal', async () => {
    const { user, add } = await renderLabs([])
    await add('LDL cholesterol', '2.5')
    await user.click(screen.getByLabelText(t('known.disease_heart')))
    expect(screen.getByRole('region', { name: t('known.normal_title') })).toHaveTextContent(t('known.heart_ldl'))
  })

  it('judges by the pregnancy, says what it cannot judge, and saves only this answer', async () => {
    const { user, add, api } = await renderLabs([])
    await add('Total cholesterol', '6.8')
    expect(screen.queryByRole('group', { name: t('pregnancy.question') })).toBeNull()
    await user.click(screen.getByLabelText('Female'))
    const question = screen.getByRole('group', { name: t('pregnancy.question') })
    await user.click(within(question).getByLabelText(t('pregnancy.second')))

    // Not one value has a verdict now, and the question stays in reach.
    const unjudged = () => screen.getByRole('region', { name: t('pregnancy.unjudged_title') })
    expect(unjudged()).toHaveTextContent('Outside the ordinary range: Total cholesterol.')
    expect(unjudged()).toHaveTextContent(t('pregnancy.unjudged_lipids'))
    expect(screen.queryByRole('article', { name: 'Total cholesterol' })).toBeNull()
    expect(screen.getByLabelText(t('pregnancy.second'))).toBeChecked()

    await add('Potassium', '4.2')
    expect(screen.getByRole('heading', { name: t('pregnancy.verdict_none') })).toBeInTheDocument()

    await add('Creatinine (kidneys)', '85')
    const card = screen.getByRole('article', { name: 'Creatinine (kidneys)' })
    expect(card).toHaveTextContent(t('pregnancy.creatinine'))
    expect(card).toHaveTextContent(t('pregnancy.warning'))
    expect(screen.getByText(t('pregnancy.no_assessment'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: t('labs.use_button') })).toBeNull()

    await user.click(screen.getByLabelText(t('known.disease_kidneys')))
    await user.type(screen.getByLabelText('Date of the sample'), '2026-03-05')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('The results are saved in your account.')
    const [saved] = await api.listLabReports()
    expect(saved.conditions).toMatchObject({ pregnancy: 'second' })
    expect(JSON.stringify(saved)).not.toContain('kidneys')
  })

  it('keeps the advice of an urgent value, and adds the warning signs of the pregnancy', async () => {
    const { user, add } = await renderLabs([])
    await add('ALT (liver)', '700')
    await user.click(screen.getByLabelText('Female'))
    const card = () => screen.getByRole('article', { name: 'ALT (liver)' })
    expect(card()).not.toHaveTextContent(t('pregnancy.warning'))
    await user.click(screen.getByLabelText(t('pregnancy.third')))
    expect(card()).toHaveTextContent(t('urgent.alt.high.do'))
    expect(card()).toHaveTextContent(t('pregnancy.warning'))
    expect(card()).not.toHaveTextContent(t('pregnancy.liver_advice'))
  })

  it('warns about medicines that are not recommended in a pregnancy', async () => {
    const { user, add } = await renderLabs([])
    await add('LDL cholesterol', '2.5')
    await user.click(screen.getByLabelText('Female'))
    await user.click(screen.getByLabelText(/^Statins/))
    expect(screen.queryByText(t('pregnancy.medicines'))).toBeNull()
    await user.click(screen.getByLabelText(t('pregnancy.first')))
    expect(screen.getByText(t('pregnancy.medicines'))).toBeInTheDocument()
  })
})
