import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { EXAMPLE_RECORDS } from '../api/mock'
import type { AssessmentResult, LabReport, RecommendationId } from '../api/types'
import { downloadPdf } from '../doctor/download'
import { countPages, makePdf } from '../doctor/pdf'
import { buildSheet } from '../doctor/sheet'
import { setLocale } from '../i18n'
import { LAB_TESTS } from '../labs/tests'
import { signedInMock } from './signedIn'

vi.mock('../doctor/download', () => ({ downloadPdf: vi.fn(() => Promise.resolve()) }))

afterEach(() => {
  setLocale('en')
  localStorage.clear()
  vi.clearAllMocks()
})

type Values = Array<[string, string, string, number | null, number | null]>

const report = (taken_on: string, values: Values, others: LabReport['others'] = []): LabReport => ({
  id: taken_on,
  created_at: `${taken_on}T10:00:00Z`,
  taken_on,
  sex: 'female',
  entries: values.map(([test_id, value, unit, low, high]) => ({
    test_id, value, unit, printed_range: low === null && high === null ? null : { low, high },
  })),
  others,
})

const JUNE = report('2026-06-10', [
  ['ldl', '2.9', 'mmol/L', null, 3],
  ['hemoglobin', '110', 'g/L', 120, 150],
  ['ferritin', '40', 'µg/L', 15, 150],
])
const DECEMBER = report('2026-12-12', [
  ['ldl', '4.1', 'mmol/L', null, 3],
  ['hemoglobin', '125', 'g/L', 120, 150],
  ['ferritin', '45', 'µg/L', 15, 150],
  ['potassium', '6.8', 'mmol/L', 3.5, 5.1],
])

const RECORD = EXAMPLE_RECORDS[1]
const withAdvice = (ids: RecommendationId[], input: Partial<AssessmentResult['input']> = {}): AssessmentResult => ({
  ...RECORD,
  input: { ...RECORD.input, ...input },
  recommendations: ids.map((id) => ({ id, group: 'tests' })),
})
const questionIds = (...args: Parameters<typeof buildSheet>) =>
  buildSheet(...args).questions.map(({ id }) => id.replace('doctor.q_', ''))

describe('the content of the sheet', () => {
  it('puts urgent and worse results first and names the normal ones in a line', () => {
    const sheet = buildSheet(null, [], [DECEMBER, JUNE])

    expect(sheet.labs.map(({ key }) => key)).toEqual(['potassium', 'ldl', 'hemoglobin'])
    expect(sheet.labs[0]).toMatchObject({ before: null, urgent: true, outside: true, comment: 'Above the range' })
    expect(sheet.labs[1]).toMatchObject({
      before: { text: '2.9 mmol/L', date: '2026-06-10' },
      last: { text: '4.1 mmol/L', date: '2026-12-12' },
      change: 'left',
    })
    expect(sheet.labs[2]).toMatchObject({ change: 'returned', outside: false })
    expect(sheet.normal).toBe('Ferritin (iron stores)')
    expect(sheet.urgent).toEqual(['Potassium 6.8 mmol/L (2026-12-12)'])
  })

  it('judges glucose after a meal by the higher limit, as the lab page does', () => {
    const glucose = report('2026-06-01', [['glucose', '7.4', 'mmol/L', null, null]])
    const eaten = { ...glucose, conditions: { fasting: 'no' as const, ill: null, medicines: [] } }
    expect(questionIds(null, [], [glucose])).toContain('diabetes')
    expect(questionIds(null, [], [eaten])).not.toContain('diabetes')
  })

  it('uses the range for the age of the person, as the history does', () => {
    const esr = [report('2026-06-01', [['esr', '25', 'mm/h', null, null]])]
    expect(buildSheet(null, [], esr).labs).toHaveLength(1)
    expect(buildSheet(null, [], esr, { sex: 'female', birthDate: '1960-01-01' }).labs).toEqual([])
  })

  it('shows the value before in the unit of the newest report', () => {
    const [row] = buildSheet(null, [], [
      report('2026-01-01', [['glucose', '126', 'mg/dL', 70, 99]]),
      report('2026-06-01', [['glucose', '6.4', 'mmol/L', 3.9, 6.1]]),
    ]).labs
    expect([row.before?.text, row.last.text]).toEqual(['6.99 mmol/L', '6.4 mmol/L'])
  })

  it('does not compare a result that is no exact number', () => {
    const other = (value: string) => [
      { name: 'CRP', value, unit: 'mg/L', printed_range: { low: null, high: 5 }, sample: 'blood' as const },
    ]
    const sheet = buildSheet(null, [], [
      report('2026-01-01', [], other('9')),
      report('2026-06-01', [], other('<0.5')),
    ])
    expect(sheet.labs).toEqual([])
    expect(sheet.normal).toBe('CRP')
  })

  it('never leaves out a result outside its range without a word', () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      name: `Test ${index}`, value: '9', unit: 'U', printed_range: { low: 1, high: 5 }, sample: 'blood' as const,
    }))
    const sheet = buildSheet(null, [], [report('2026-06-01', [], many)])
    expect(sheet.labs).toHaveLength(8)
    expect(sheet.moreOutside).toBe('Test 8 9 U, Test 9 9 U')
  })

  it('separates risk factors from the other answers and shows the value before', () => {
    const older = { ...EXAMPLE_RECORDS[0], input: { ...RECORD.input, systolic_bp: 130 } }
    const sheet = buildSheet(RECORD, [RECORD, older], [])
    expect(sheet.factors).toEqual([
      'Used to smoke',
      'Diagnosed with high blood pressure',
      'Diabetes in parents or siblings',
      'Moves less than 150 minutes a week',
      'Body mass index 25.7 kg/m²',
      'Systolic blood pressure 142 mmHg (2026-01-12: 130)',
      'Total cholesterol 5.9 mmol/L',
      'HDL cholesterol 1.1 mmol/L',
      'Fasting glucose 6.4 mmol/L',
    ])
    expect(sheet.answers).toEqual([
      'no diagnosis of diabetes',
      'no diabetes during a pregnancy',
      'no heart attack or angina before 50 in parents or siblings',
      'Resting pulse 72 beats/min',
    ])
  })

  it('names the family answer of an older questionnaire', () => {
    const { family_diabetes, family_heart, ...input } = RECORD.input
    expect([family_diabetes, family_heart]).toEqual(['yes', 'no'])
    const { factors } = buildSheet({ ...RECORD, input: { ...input, family_history: 'yes' } }, [], [])
    expect(factors).toContain('Heart disease or diabetes in parents or siblings')
  })

  it('shows no kidney estimate below 40 years', () => {
    const at = (age: number) => buildSheet({ ...RECORD, input: { ...RECORD.input, age } }, [], []).estimates
    expect(at(39)).toHaveLength(3)
    expect(at(39).join()).not.toMatch(/kidney/i)
    expect(at(40)).toHaveLength(4)
  })

  it('takes a laboratory result instead of the same value from the questionnaire', () => {
    const { factors } = buildSheet(RECORD, [], [report('2026-06-01', [['glucose', '5', 'mmol/L', 3.9, 6.1]])])
    expect(factors.join()).not.toContain('Fasting glucose')
  })
})

describe('the comparison of several reports', () => {
  const hemoglobin = (day: string, value: string) => report(day, [['hemoglobin', value, 'g/L', 120, 150]])

  it('names a lasting change with its first and last value and asks about it first', () => {
    const reports = [hemoglobin('2026-01-10', '110'), hemoglobin('2026-03-10', '112'), hemoglobin('2026-06-10', '108')]
    const sheet = buildSheet(null, [], reports)
    expect(sheet.signs).toEqual(['Haemoglobin stays low: Haemoglobin 110 g/L (2026-01-10) – 108 g/L (2026-06-10)'])
    expect(sheet.questions[0].text).toContain('haemoglobin')
  })

  it('needs the date of birth for the filtration rate of the kidneys', () => {
    const creatinine = (day: string) => report(day, [['creatinine', '120', 'µmol/L', 44, 80]])
    const reports = [creatinine('2026-01-10'), creatinine('2026-06-10')]
    expect(buildSheet(null, [], reports).signs).toEqual([])
    expect(buildSheet(null, [], reports, { sex: 'female', birthDate: '1960-01-01' }).signs[0]).toContain('calculated')
  })

  it('asks whether a change is chance only where the data leave it open', () => {
    const ldl = (day: string, value: string) => report(day, [['ldl', value, 'mmol/L', null, 3]])
    const large = [ldl('2026-01-10', '2.9'), ldl('2026-06-10', '4.1')]
    const small = [ldl('2026-01-10', '2.9'), ldl('2026-06-10', '3.1')]
    expect(buildSheet(null, [], large).labs[0].comment).toContain('larger than normal fluctuation')
    expect(questionIds(null, [], large)).not.toContain('moved')
    expect(buildSheet(null, [], small).labs[0].comment).toContain('may be normal fluctuation')
    expect(questionIds(null, [], small)).toContain('moved')
  })
})

describe('the questions', () => {
  it('follow from the results and the recommendations', () => {
    expect(questionIds(withAdvice(['quit_smoking', 'check_kidneys', 'eat_well']), [], [DECEMBER, JUNE])).toEqual([
      'outside', 'kidneys', 'smoking', 'returned', 'checkups',
    ])
  })

  it('do not ask for a test that is already saved', () => {
    const result = withAdvice(['check_glucose', 'check_lipids'])
    expect(questionIds(result, [], [])).toEqual(['glucose', 'check_lipids', 'checkups'])
    expect(questionIds(result, [], [DECEMBER])).not.toContain('check_lipids')
  })

  it('ask about a second sugar test only without a diagnosis of diabetes', () => {
    const high = [report('2026-06-01', [['hba1c', '6.8', '%', 4, 6]])]
    expect(questionIds(withAdvice([]), [], high)).toContain('diabetes')
    expect(questionIds(withAdvice([], { diagnosed_diabetes: 'yes' }), [], high)).not.toContain('diabetes')
  })
})

describe('the PDF', () => {
  const fonts = {
    regular: new Uint8Array(readFileSync('src/doctor/fonts/NotoSans-Regular.ttf')),
    bold: new Uint8Array(readFileSync('src/doctor/fonts/NotoSans-Bold.ttf')),
  }

  it.each(['en', 'ru', 'kk'] as const)('has one page even with everything on it (%s)', async (locale) => {
    setLocale(locale)
    // Every known test far outside its range, long unknown names and all recommendations.
    const values = (factor: number): Values =>
      LAB_TESTS.map(({ id, units }) => [id, String(900 * factor), units[0].label, 1, 2])
    const others = Array.from({ length: 20 }, (_, index) => ({
      name: `Очень длинное название показателя из бланка лаборатории ${index}`,
      value: '99.99', unit: 'мкмоль/л', printed_range: { low: 1, high: 2 }, sample: 'urine' as const,
    }))
    const everything = withAdvice(
      ['pressure_high', 'pressure_low', 'glucose_low', 'underweight', 'lipids_outside', 'raised_estimates',
        'diabetes_checks', 'glucose_raised', 'check_kidneys', 'check_glucose', 'check_liver', 'quit_smoking',
        'measure_pressure', 'lose_weight', 'move_more', 'glucose_high'],
      { smoking_status: 'yes' },
    )
    everything.risks = everything.risks.map((risk) => ({ ...risk, category: 'very_high' }))
    const sheet = buildSheet(everything, [RECORD], [
      report('2026-01-01', values(1), others),
      report('2026-06-01', values(2), others),
    ], { sex: 'female', birthDate: '1960-01-01' })
    expect(sheet.signs.length).toBeGreaterThan(4)
    const own = {
      name: 'Имя Фамилия '.repeat(6),
      note: 'Болит голова по утрам. '.repeat(17),
      questions: ['Можно ли мне? '.repeat(28), ...sheet.questions.map(({ text }) => text)],
    }
    const file = await makePdf(sheet, own, fonts, { today: '25.12.2026', demo: true })
    expect(countPages(file)).toBe(1)
  }, 60_000)
})

async function openPage(reports: LabReport[] = [], seed?: AssessmentResult[]) {
  const user = userEvent.setup()
  const { api, session } = await signedInMock(seed)
  for (const { taken_on, sex, entries, others } of reports) {
    await api.createLabReport({ taken_on, sex, entries, others })
  }
  render(
    <MemoryRouter initialEntries={['/doctor']}>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return user
}

describe('the page', () => {
  it('puts the chosen and the own questions into the file', async () => {
    const user = await openPage([JUNE, DECEMBER])
    const table = await screen.findByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(4)
    expect(screen.getByRole('alert')).toHaveTextContent('Potassium 6.8 mmol/L')

    await user.type(screen.getByLabelText('Name'), 'Test Person')
    await user.click(screen.getByRole('checkbox', { name: /What can cause these results/ }))
    await user.type(screen.getByLabelText('Your own questions'), 'May I travel?')
    await user.click(screen.getByRole('button', { name: 'Download the PDF' }))

    expect(await screen.findByText(/The PDF is ready/)).toBeInTheDocument()
    const [, own, options] = vi.mocked(downloadPdf).mock.calls[0]
    expect(own.name).toBe('Test Person')
    expect(own.questions[0]).toBe('May I travel?')
    expect(own.questions.join()).not.toContain('What can cause these results')
    expect(options.demo).toBe(true)
  })

  it('says when the file could not be made', async () => {
    vi.mocked(downloadPdf).mockRejectedValueOnce(new Error('offline'))
    const user = await openPage([JUNE])
    await user.click(await screen.findByRole('button', { name: 'Download the PDF' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The PDF could not be made')
  })

  it('leads to the lab page and the questionnaire while there is nothing to show', async () => {
    await openPage([], [])
    expect(await screen.findByRole('link', { name: 'Add lab results' })).toHaveAttribute('href', '/labs')
    expect(screen.queryByRole('button', { name: 'Download the PDF' })).not.toBeInTheDocument()
  })
})
