import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { MOCK_DISCLAIMER, MockMedRiskApi } from '../api/mock'
import { detectLocale, dictionaries, formatYears, setLocale, t } from '../i18n'
import { serverText, translateServerText, unitText } from '../i18n/serverText'
import { LAB_TESTS } from '../labs/tests'
import { formatProbability } from '../risk/format'
import { formatDate } from '../risk/trend'
import serverTexts from './fixtures/server-texts.json'

afterEach(() => {
  setLocale('en')
  localStorage.clear()
})

function renderApp(path: string) {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={new MockMedRiskApi()}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return user
}

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()

describe('the languages (FR-12)', () => {
  it('translates the page, names it for screen readers and keeps the choice', async () => {
    const user = renderApp('/')

    await user.click(screen.getByRole('button', { name: 'Русский' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Оцените риск заболеваний')
    expect(screen.getByRole('link', { name: 'Анализы' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Русский' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.lang).toBe('ru')
    expect(document.title).toBe('Главная | MedRisk')
    expect(localStorage.getItem('medrisk.locale')).toBe('ru')

    await user.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Estimate your risk')
  })

  it('keeps the answers and the open question when the language changes', async () => {
    const user = renderApp('/assessment')
    await user.type(screen.getByLabelText('How old are you?'), '52')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await user.click(screen.getByRole('button', { name: 'Русский' }))
    expect(screen.getByRole('heading', { name: 'Ваш пол?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Назад' }))
    await waitFor(() => expect(screen.getByLabelText('Сколько вам лет?')).toHaveValue(52))
  })

  it('starts with the saved language, then with the one of the browser', () => {
    expect(detectLocale('ru', ['en-US'])).toBe('ru')
    expect(detectLocale(null, ['ru-RU', 'en'])).toBe('ru')
    expect(detectLocale(null, ['kk-KZ', 'ru'])).toBe('kk')
    expect(detectLocale(null, ['de', 'en-GB', 'ru'])).toBe('en')
    expect(detectLocale('xx', [])).toBe('en')
  })

  it('shows the page in Kazakh', async () => {
    const user = renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Қазақша' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ауру қаупін бағалаңыз')
    expect(document.documentElement.lang).toBe('kk')
    expect(document.title).toBe('Басты бет | MedRisk')
    expect(localStorage.getItem('medrisk.locale')).toBe('kk')
  })

  it.each(['ru', 'kk'] as const)('has the placeholders of English and no English left in %s', (locale) => {
    // Terms that are written alike in all languages.
    const same = ['app.name', 'app.page_title', 'admin.column_auc']
    // "3,9 – 6,1": the Kazakh words for "from" and "to" would depend on the numbers.
    if (locale === 'kk') same.push('labs.range_between')
    for (const [key, english] of Object.entries(dictionaries.en)) {
      const text = dictionaries[locale][key as keyof typeof dictionaries.en]
      expect(placeholders(text), key).toEqual(placeholders(english))
      if (!same.includes(key)) expect(text, key).toMatch(/[а-яё]/i)
    }
  })

  it('has no Russian left in Kazakh and no ending that depends on a value', () => {
    for (const [key, text] of Object.entries(dictionaries.kk)) {
      // Short terms such as "Гемоглобин" are the same words.
      if (text.replace(/\{\w+\}/g, '').length > 20) {
        expect(text, key).not.toBe(dictionaries.ru[key as keyof typeof dictionaries.ru])
      }
      expect(text.replace('{number}-сұрақ', ''), key).not.toMatch(/\}-?\p{L}/u)
    }
  })

  it('writes numbers, dates, ages and units in the Russian way', () => {
    setLocale('ru')
    expect(formatProbability(0.314)).toBe('31,4 %')
    expect(formatDate('2026-06-04T09:30:00Z')).toBe('04.06.2026')
    expect([41, 52, 58].map(formatYears)).toEqual(['41 год', '52 года', '58 лет'])
    expect(t('labs.range_between', { low: 3.9, high: 6.1 })).toBe('от 3,9 до 6,1')
    for (const { label } of LAB_TESTS.flatMap(({ units }) => units)) {
      expect(unitText(label), label).not.toMatch(/[a-z]/i)
    }
  })

  it('writes numbers, dates, ages and units in the Kazakh way', () => {
    setLocale('kk')
    expect(formatProbability(0.314)).toBe('31,4 %')
    expect(formatDate('2026-06-04T09:30:00Z')).toBe('04.06.2026')
    expect(formatYears(52)).toBe('52 жас')
    for (const { label } of LAB_TESTS.flatMap(({ units }) => units)) {
      expect(unitText(label), label).not.toMatch(/[a-z]/i)
    }
  })
})

describe('the translated texts of the service', () => {
  // The fixture is written by tests/unit/test_site_texts.py from the code of the service.
  it.each([...serverTexts, MOCK_DISCLAIMER])('translates: %s', (text) => {
    setLocale('ru')
    const russian = translateServerText(text)
    expect(russian).toMatch(/^[^a-z]*$/)
    setLocale('kk')
    expect(translateServerText(text)).toMatch(/^[^a-z]*$/)
    // These two short names are the same in both languages.
    if (!['ALT', 'GGT'].includes(text)) expect(translateServerText(text)).not.toBe(russian)
  })

  it('keeps the numbers of a sentence', () => {
    setLocale('ru')
    expect(
      serverText('Your value is 25.7 kg/m², the survey average is 29.4 kg/m².'),
    ).toBe('Ваше значение: 25,7 кг/м², среднее в исследовании: 29,4 кг/м².')
    expect(serverText('Your value is 52 years, the survey average is 50 years.')).toBe(
      'Ваше значение: 52 года, среднее в исследовании: 50 лет.',
    )
    setLocale('kk')
    expect(serverText('Your value is 132 mmHg, the survey average is 123.5 mmHg.')).toBe(
      'Сіздің мәніңіз: 132 мм сын. бағ., зерттеудегі орташа мән: 123,5 мм сын. бағ.',
    )
  })

  it('shows an unknown sentence as it came', () => {
    setLocale('ru')
    expect(serverText('A new sentence.')).toBe('A new sentence.')
  })
})
