import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import type { LabReport } from '../api/types'
import { setLocale } from '../i18n'
import { filtrationRate, findSigns, monthsBetween } from '../labs/signs'
import { signedInMock } from './signedIn'

type Entry = LabReport['entries'][number]
type Other = LabReport['others'][number]

const UNITS: Record<string, string> = {
  creatinine: 'µmol/L', glucose: 'mmol/L', hba1c: '%', ldl: 'mmol/L', tsh: 'mIU/L',
  alt: 'U/L', ast: 'U/L', hemoglobin: 'g/L',
}
const entry = (test_id: string, value: string, unit = UNITS[test_id]): Entry => ({
  test_id, value, unit, printed_range: null,
})
const egfr = (value: string, name = 'СКФ (CKD-EPI)', unit = 'мл/мин/1.73 м2'): Other => ({
  name, value, unit, sample: 'blood', printed_range: null,
})
const report = (
  taken_on: string, entries: Entry[], others: Other[] = [], sex: LabReport['sex'] = 'male',
): LabReport => ({ id: taken_on, created_at: `${taken_on}T10:00:00Z`, taken_on, sex, entries, others })

const BORN = '1970-01-01'
const ids = (reports: LabReport[], birthDate: string | null = BORN) =>
  findSigns(reports, birthDate).signs.map(({ id }) => id)
/** One test on several days. */
const course = (test: string, values: Array<[string, string]>) =>
  values.map(([day, value]) => report(day, [entry(test, value)]))
const rates = (values: Array<[string, string]>) =>
  values.map(([day, value]) => report(day, [], [egfr(value)]))

describe('the calculations', () => {
  it('counts whole months', () => {
    expect(monthsBetween('2026-01-10', '2026-04-09')).toBe(2)
    expect(monthsBetween('2026-01-10', '2026-04-10')).toBe(3)
    expect(monthsBetween('2025-12-31', '2026-03-31')).toBe(3)
  })

  it('calculates the filtration rate by CKD-EPI 2021', () => {
    // Checked by hand: at κ both powers are 1, so 142 * 0.9938^50 (* 1.012) is left.
    expect(filtrationRate(0.9 * 88.4, 50, 'male')).toBeCloseTo(104.05, 1)
    expect(filtrationRate(0.7 * 88.4, 50, 'female')).toBeCloseTo(105.3, 1)
    expect(filtrationRate(1.8 * 88.4, 50, 'male')).toBeCloseTo(104.05 * 2 ** -1.2, 1)
  })
})

describe('blood sugar after a meal', () => {
  const eaten = (values: Array<[string, string]>) =>
    course('glucose', values).map((item) => ({
      ...item,
      conditions: { fasting: 'no' as const, ill: null, medicines: [] },
    }))

  it('is not judged by the limits for an empty stomach', () => {
    const values: Array<[string, string]> = [['2026-01-10', '7.6'], ['2026-04-10', '7.4']]
    expect(ids(course('glucose', values))).toEqual(['diabetes'])
    expect(ids(eaten(values))).toEqual([])
    // Such a value neither counts nor ends a run of fasting values.
    expect(
      ids([
        ...course('glucose', [['2026-01-10', '7.6'], ['2026-06-10', '7.4']]),
        ...eaten([['2026-04-10', '6.8']]),
      ]),
    ).toEqual(['diabetes'])
  })

  it('counts from 11.1 mmol/L', () => {
    expect(ids(eaten([['2026-01-10', '11.1'], ['2026-04-10', '12']]))).toEqual(['diabetes'])
  })
})

describe('the kidneys', () => {
  it.each<[string, Array<[string, string]>, string[]]>([
    ['below 60 for 3 months', [['2026-01-10', '55'], ['2026-04-10', '54']], ['kidneys_lasting']],
    ['one day short of 3 months', [['2026-01-10', '55'], ['2026-04-09', '54']], ['kidneys_check']],
    ['exactly 60', [['2026-01-10', '60'], ['2026-06-10', '60']], []],
    ['a normal value between', [['2026-01-10', '55'], ['2026-03-10', '66'], ['2026-06-10', '54']], ['kidneys_check']],
    ['back to normal', [['2026-01-10', '55'], ['2026-04-10', '54'], ['2026-06-10', '65']], []],
    ['a fall of more than 20 %', [['2026-01-10', '100'], ['2026-06-10', '79']], ['kidneys_fall']],
    ['a fall of 20 %', [['2026-01-10', '100'], ['2026-06-10', '80']], []],
    ['a fall that ends in the normal range', [['2026-01-10', '125'], ['2026-06-10', '92']], []],
    ['a limit above 60', [['2026-01-10', '55'], ['2026-06-10', '>60']], []],
    ['a limit that says nothing', [['2026-01-10', '55'], ['2026-06-10', '<90']], ['kidneys_check']],
    ['far below the limit', [['2026-01-10', '<15'], ['2026-06-10', '<15']], ['kidneys_lasting']],
  ])('%s', (_, values, expected) => {
    expect(ids(rates(values))).toEqual(expected)
  })

  it('calculates the rate from creatinine with the age on the day of the sample', () => {
    const reports = course('creatinine', [['2026-01-10', '150'], ['2026-06-10', '150']])
    const { signs, missing } = findSigns(reports, BORN)
    // By hand: 142 * (150 / 88.4 / 0.9) ^ -1.2 * 0.9938 ^ 56 = 46.8.
    expect(missing).toBeNull()
    expect(signs).toMatchObject([
      { id: 'kidneys_lasting', values: [{ test: 'egfr', value: 47, calculated: true }, { value: 47 }] },
    ])
    expect(findSigns(reports, null)).toMatchObject({ signs: [], missing: 'birth_date' })
    expect(ids(reports, '2010-01-01')).toEqual([])
    const unknown = reports.map((item) => ({ ...item, sex: null }))
    expect(findSigns(unknown, BORN)).toMatchObject({ signs: [], missing: 'sex' })
  })

  it('does not read a change of the formula as a change of the kidneys', () => {
    // 98 µmol/L gives about 81 by our formula.
    expect(ids([report('2026-01-10', [], [egfr('120')]), report('2026-06-10', [entry('creatinine', '98')])])).toEqual([])
  })

  it('takes the printed rate, but not a rate of the urine or of another test', () => {
    const day = (taken_on: string, other: Other) => report(taken_on, [], [other])
    const urine = { ...egfr('50'), sample: 'urine' as const }
    expect(ids([day('2026-01-10', urine), day('2026-06-10', urine)])).toEqual([])
    const clearance = egfr('50', 'Клиренс креатинина')
    expect(ids([day('2026-01-10', clearance), day('2026-06-10', clearance)])).toEqual([])
    const english = egfr('50', 'eGFR', 'mL/min/1.73 m2')
    expect(ids([day('2026-01-10', english), day('2026-06-10', english)])).toEqual(['kidneys_lasting'])
  })
})

describe('the other signs', () => {
  it.each<[string, string, Array<[string, string]>, string[]]>([
    ['diabetes from 6.5 %', 'hba1c', [['2026-01-10', '6.5'], ['2026-06-10', '6.8']], ['diabetes']],
    ['prediabetes below it', 'hba1c', [['2026-01-10', '6.4'], ['2026-06-10', '6.5']], ['prediabetes']],
    ['prediabetes from 5.7 %', 'hba1c', [['2026-01-10', '5.7'], ['2026-06-10', '5.7']], ['prediabetes']],
    ['normal HbA1c', 'hba1c', [['2026-01-10', '5.7'], ['2026-06-10', '5.6']], []],
    ['glucose from 7.0', 'glucose', [['2026-01-10', '7'], ['2026-01-20', '7.4']], ['diabetes']],
    ['glucose from 5.6', 'glucose', [['2026-01-10', '5.6'], ['2026-06-10', '6.9']], ['prediabetes']],
    ['LDL from 4.9', 'ldl', [['2026-01-10', '4.9'], ['2026-06-10', '5.2']], ['cholesterol']],
    ['LDL below 4.9', 'ldl', [['2026-01-10', '5.2'], ['2026-06-10', '4.8']], []],
    ['TSH high for 3 months', 'tsh', [['2026-01-10', '6'], ['2026-04-10', '7']], ['thyroid_slow']],
    ['TSH high for less', 'tsh', [['2026-01-10', '6'], ['2026-03-10', '7']], []],
    ['TSH very low for 3 months', 'tsh', [['2026-01-10', '0.05'], ['2026-04-10', '0.02']], ['thyroid_fast']],
    ['TSH only a little low', 'tsh', [['2026-01-10', '0.1'], ['2026-04-10', '0.3']], []],
    ['ALT high twice', 'alt', [['2026-01-10', '60'], ['2026-02-10', '55']], ['liver']],
    ['ALT normal again', 'alt', [['2026-01-10', '60'], ['2026-02-10', '35']], []],
    ['haemoglobin low twice', 'hemoglobin', [['2026-01-10', '125'], ['2026-06-10', '118']], ['anaemia']],
    ['haemoglobin low once', 'hemoglobin', [['2026-01-10', '135'], ['2026-06-10', '118']], []],
  ])('%s', (_, test, values, expected) => {
    expect(ids(course(test, values))).toEqual(expected)
  })

  it('confirms a high sugar with the other test, also from one sample', () => {
    const both = report('2026-01-10', [entry('hba1c', '6.7'), entry('glucose', '7.5')])
    expect(ids([both, report('2026-02-10', [entry('alt', '20')])])).toEqual(['diabetes'])
  })

  it('rounds a converted value as the guidelines do', () => {
    expect(ids([
      report('2026-01-10', [entry('glucose', '126', 'mg/dL')]),
      report('2026-06-10', [entry('glucose', '7.1')]),
    ])).toEqual(['diabetes'])
    expect(ids(['2026-01-10', '2026-06-10'].map((day) => report(day, [entry('glucose', '125', 'mg/dL')])))).toEqual(['prediabetes'])
  })

  it('counts one day once and does not mix two people', () => {
    const twice = [report('2026-01-10', [entry('alt', '60')]), { ...report('2026-01-10', [entry('alt', '61')]), id: 'b' }]
    expect(findSigns(twice, BORN)).toMatchObject({ signs: [], compared: [] })
    const [first, second] = course('hba1c', [['2026-01-10', '7'], ['2026-06-10', '7']])
    expect(ids([first, { ...second, sex: 'female' }])).toEqual([])
  })

  it('puts a value that should not wait first, and only while it is the newest', () => {
    const rising = [
      report('2026-01-10', [entry('hba1c', '7'), entry('hemoglobin', '100')]),
      report('2026-06-10', [entry('hba1c', '7'), entry('hemoglobin', '78')]),
    ]
    expect(findSigns(rising, BORN).signs.map(({ id, urgent }) => [id, urgent])).toEqual([['anaemia', true], ['diabetes', false]])
    expect(findSigns(course('hemoglobin', [['2026-01-10', '78'], ['2026-06-10', '100']]), BORN).signs[0].urgent).toBe(false)
  })
})

describe('the block on the pages', () => {
  afterEach(() => setLocale('en'))

  async function open(path: string, reports: LabReport[], birthDate: string | null = null, profileFails = false) {
    const { api, session } = await signedInMock()
    for (const item of reports) await api.createLabReport(item)
    if (birthDate) await api.saveProfile({ birth_date: birthDate })
    if (profileFails) vi.spyOn(api, 'getProfile').mockRejectedValue(new Error('no'))
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppShell api={api} session={session}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
  }
  const slow = course('creatinine', [['2026-01-10', '150'], ['2026-06-10', '155']])

  it('shows the values, the meaning, the next step and the sources', async () => {
    await open('/history/labs', slow, BORN)
    const card = await screen.findByRole('article', { name: /The kidneys have filtered slowly/ })
    expect(card).toHaveTextContent('Kidney filtration rate (eGFR), calculated from creatinine2026-01-1047 mL/min/1.73 m²')
    expect(card).toHaveTextContent('can be a sign of chronic kidney disease')
    expect(card).toHaveTextContent('See a general practitioner')
    expect(within(card).getAllByRole('link', { hidden: true })).toHaveLength(2)
    expect(screen.getByText('Compared: kidneys.')).toBeInTheDocument()
  })

  it('asks for the date of birth, but not when the profile could not be loaded', async () => {
    await open('/history/labs', slow)
    expect(await screen.findByRole('link', { name: 'Enter the date of birth' })).toHaveAttribute('href', '/account')
  })

  it('stays useful without the profile', async () => {
    await open('/history/labs', slow, null, true)
    expect(await screen.findByText(/There is nothing to compare here yet/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Enter the date of birth' })).toBeNull()
  })

  it('does not promise health when it finds nothing', async () => {
    await open('/history/labs', course('hba1c', [['2026-01-10', '5'], ['2026-06-10', '5.1']]))
    expect(await screen.findByText(/This does not rule out a disease/)).toBeInTheDocument()
  })

  it('tells the account page how many signs there are', async () => {
    await open('/account', slow, BORN)
    expect(await screen.findByText(/Changes in your lab results to show to a doctor: 1/)).toBeInTheDocument()
  })

  it('speaks Russian', async () => {
    setLocale('ru')
    await open('/history/labs', slow, BORN)
    expect(await screen.findByText('47 мл/мин/1,73 м²')).toBeInTheDocument()
  })
})
