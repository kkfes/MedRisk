import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import type { LabReport } from '../api/types'
import { dictionaries, setLocale } from '../i18n'
import { unitText } from '../i18n/serverText'
import { buildSeries, toReportInput } from '../labs/history'
import { interpret, otherRange, otherStatus } from '../labs/interpret'
import { parseReport } from '../labs/parse'
import { ageAt } from '../labs/person'
import { findReference, REFERENCE_TESTS } from '../labs/reference'
import { EMPTY_LABS } from '../labs/store'
import { connectedMock, signedInMock } from './signedIn'

describe('the general range of a test without an explanation', () => {
  it.each([
    ['Лимфоциты, % 28 %', 'lymphocytes_pct', 'normal'],
    ['Лимфоциты (LYM) 4,6 10*9/л', 'lymphocytes', 'high'],
    ['Сегментоядерные нейтрофилы 75 %', 'segmented_pct', 'high'],
    ['Моноциты 9 %', 'monocytes_pct', 'normal'],
    ['Кальций общий 2,05 ммоль/л', 'calcium', 'low'],
    ['Кальций ионизированный 1,20 ммоль/л', 'calcium_ionized', 'normal'],
    ['Витамин В12 (цианокобаламин) 150 пг/мл', 'vitamin_b12', 'low'],
    ['Витамин B12 150 пмоль/л', 'vitamin_b12', 'normal'],
    ['СКФ, CKD-EPI 52 мл/мин/1,73 м2', 'egfr', 'low'],
    ['Estimated glomerular filtration rate 74 mL/min/1.73 m2', 'egfr', 'normal'],
    ['Т4 свободный 15,2 пмоль/л', 'free_t4', 'normal'],
    ['Билирубин прямой 7,4 мкмоль/л', 'bilirubin_direct', 'high'],
    ['Щелочная фосфатаза 88 Ед/л', 'alp', 'normal'],
    ['Холестерин не-ЛПВП 4,6 ммоль/л', 'non_hdl', 'high'],
    ['Инсулин 24 мкЕд/мл', 'insulin', 'high'],
    ['Фибриноген 3,1 г/л', 'fibrinogen', 'normal'],
  ])('knows "%s"', (line, id, status) => {
    const { others } = parseReport([line])
    expect(others).toHaveLength(1)
    expect(findReference(others[0])?.test.id).toBe(id)
    expect(otherStatus(others[0])).toBe(status)
  })

  it.each([
    ['Антитела к инсулину', 'mIU/L'],
    ['Инсулин через 2 часа', 'mIU/L'],
    ['Т-лимфоциты (CD3+)', '%'],
    ['Незрелые гранулоциты (нейтрофилы)', '%'],
    ['Альбумин/глобулин', 'g/L'],
    ['Панкреатическая амилаза', 'U/L'],
    ['Кислая фосфатаза', 'U/L'],
    ['Натрийуретический пептид', 'pg/mL'],
    ['Реактивные лимфоциты', '%'],
    // The unit is not one of the test.
    ['Альбумин', '%'],
    ['Кальций', 'мг/л'],
  ])('does not take "%s" in %s for a known test', (name, unit) => {
    expect(findReference({ name, unit, sample: 'blood' })).toBeNull()
  })

  it('leaves urine alone and prefers the printed range', () => {
    const sodium = { name: 'Натрий', value: '150', unit: 'mmol/L' } as const
    expect(otherRange({ ...sodium, sample: 'urine' }, '')).toBeNull()
    expect(otherStatus({ ...sodium, sample: 'blood' })).toBe('high')
    const printedRange = { low: 130, high: 155 }
    expect(otherStatus({ ...sodium, sample: 'blood', printedRange })).toBe('normal')
  })

  it('depends on the sex where the source does', () => {
    const ggt = { name: 'ГГТ', value: '45', unit: 'U/L', sample: 'blood' } as const
    expect([otherStatus(ggt, 'female'), otherStatus(ggt, 'male'), otherStatus(ggt)]).toEqual(['high', 'normal', null])
  })

  it.each(['en', 'ru', 'kk'] as const)('recognises its own name of every test in %s', (locale) => {
    setLocale(locale)
    for (const { id, units } of REFERENCE_TESTS) {
      const name = dictionaries[locale][`labs.ref.${id}`]
      for (const { label } of units) {
        expect(findReference({ name, unit: label, sample: 'blood' })?.test.id, name).toBe(id)
        if (locale !== 'en') expect(unitText(label)).not.toMatch(/[a-z]/i)
      }
    }
    setLocale('en')
  })
})

describe('the age', () => {
  const esr = { testId: 'esr', value: '25', unit: 'mm/h' } as const

  it('moves the limit of ESR at 50', () => {
    expect(interpret(esr, 'female').status).toBe('high')
    expect(interpret(esr, 'female', 49).status).toBe('high')
    expect(interpret(esr, 'female', 50).status).toBe('normal')
    expect(interpret({ ...esr, printedRange: { low: 2, high: 15 } }, 'female', 60).status).toBe('high')
  })

  it('is the one on the day of the sample, and unknown for results of the other sex', () => {
    const person = { sex: 'female', birthDate: '1976-06-10' } as const
    expect(ageAt(person, 'female', '2026-06-09')).toBe(49)
    expect(ageAt(person, '', '2026-06-10')).toBe(50)
    expect(ageAt(person, 'male', '2026-06-10')).toBeNull()
    expect(ageAt({ ...person, birthDate: null }, 'female', '')).toBeNull()
  })
})

describe('saved results without a printed range', () => {
  const report = (taken_on: string, name: string, value: string, more: LabReport['others'] = []): LabReport => ({
    id: taken_on, created_at: `${taken_on}T10:00:00Z`, taken_on, sex: 'female',
    entries: [{ test_id: 'esr', value: '25', unit: 'mm/h', printed_range: null }],
    others: [{ name, value, unit: 'mmol/L', sample: 'blood', printed_range: null }, ...more],
  })

  it('are judged in the history, whatever the laboratory calls the test', () => {
    const reports = [report('2026-01-01', 'Кальций общий', '2.0'), report('2026-06-01', 'Calcium, total', '2.4')]
    const series = buildSeries(reports, { sex: 'female', birthDate: '1976-03-01' })
    expect(series.map(({ points }) => points.map(({ status }) => status))).toEqual([
      ['high', 'normal'],
      ['low', 'normal'],
    ])
  })

  it('stay apart when one report has two results of a test', () => {
    const second = { name: 'Кальций (повтор)', value: '2.3', unit: 'mmol/L', sample: 'blood', printed_range: null } as const
    const series = buildSeries([report('2026-01-01', 'Кальций', '2.0', [second])])
    expect(series.map(({ points }) => points.length)).toEqual([1, 1, 1])
  })

  it('are sent only as complete numbers', () => {
    const other = { name: 'Натрий', unit: 'mmol/L', sample: 'blood' } as const
    const others = ['140,5', '', '14.', 'abc', '<5'].map((value) => ({ ...other, value }))
    expect(toReportInput({ ...EMPTY_LABS, others }, '').others.map(({ value }) => value)).toEqual(['140.5', '<5'])
  })
})

describe('the lab results page', () => {
  function renderPage({ api, session }: ReturnType<typeof connectedMock>) {
    render(
      <MemoryRouter initialEntries={['/labs']}>
        <AppShell api={api} session={session}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    return userEvent.setup()
  }

  it('shows the range before the value is typed, also for a test without an explanation', async () => {
    const user = renderPage(connectedMock())
    const list = screen.getByLabelText('Add a test by hand')
    await user.selectOptions(list, 'Calcium, total')
    const row = screen.getByRole('row', { name: /^Calcium, total/ })
    expect(row).toHaveTextContent('2.15 to 2.55general, for adults')
    expect(within(list).queryByRole('option', { name: 'Calcium, total' })).toBeNull()

    await user.type(within(row).getByRole('textbox'), '2,7')
    expect(row).toHaveTextContent('Above the range')
    expect(screen.getByRole('article', { name: 'Other values outside the range' })).toHaveTextContent('Calcium, total')
    await user.selectOptions(within(row).getByRole('combobox'), 'mg/dL')
    expect(row).toHaveTextContent('8.62 to 10.2')
    expect(row).toHaveTextContent('Below the range')
    await user.click(within(row).getByRole('button', { name: 'Remove Calcium, total' }))
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('takes sex and age from the account, and lets the person change the sex', async () => {
    const mock = await signedInMock()
    const [last] = await mock.api.listAssessments()
    const { sex, age } = last.input
    const born = new Date(last.created_at).getFullYear() - age
    await mock.api.saveProfile({ birth_date: `${born}-01-01` })
    const user = renderPage(mock)

    expect(await screen.findByText(/^Filled in from your last risk assessment/)).toBeInTheDocument()
    expect(screen.getByLabelText(sex === 'male' ? 'Male' : 'Female')).toBeChecked()
    await user.selectOptions(screen.getByLabelText('Add a test by hand'), 'Haemoglobin')
    expect(screen.getByRole('row', { name: /^Haemoglobin/ })).toHaveTextContent('general, for adults')
    await user.selectOptions(screen.getByLabelText('Add a test by hand'), 'Sedimentation rate (ESR)')
    const esr = screen.getByRole('row', { name: /^Sedimentation rate/ })
    expect(esr).toHaveTextContent(`general, ${age >= 50 ? 'from' : 'up to'} the age of 50`)

    // Somebody else: the age of the account says nothing about them.
    await user.click(screen.getByLabelText(sex === 'male' ? 'Female' : 'Male'))
    expect(screen.queryByText(/^Filled in from/)).toBeNull()
    expect(esr).toHaveTextContent('general, up to the age of 50')
  })
})
