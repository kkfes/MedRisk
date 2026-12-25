import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { MockMedRiskApi } from '../api/mock'
import { AppRoutes, AppShell } from '../App'
import { t } from '../i18n'
import { en } from '../i18n/en'
import { REFERENCE_TESTS } from '../labs/reference'
import { LAB_TESTS } from '../labs/tests'
import { ADVICE_SOURCES, LAB_SOURCES, SOURCES, URGENT_SOURCES, type SourceId } from '../sources'

describe('the sources of the explanations (FR-24)', () => {
  it.each(LAB_TESTS.map(({ id }) => id))('has sources for every text of %s, and for no other', (id) => {
    for (const side of ['low', 'high'] as const) {
      expect(`labs.${id}.${side}_advice` in en).toBe(`labs.${id}.${side}` in en)
      expect((LAB_SOURCES[id][side] ?? []).length > 0).toBe(`labs.${id}.${side}` in en)
    }
  })

  it('has a source for every recommendation that makes a medical statement', () => {
    const without = Object.entries(ADVICE_SOURCES).filter(([, ids]) => ids.length === 0)
    expect(without.map(([id]) => id)).toEqual(['raised_estimates', 'routine_visit'])
  })

  it('has a text and sources for every urgent limit, and for no other (FR-27)', () => {
    const limits = [...LAB_TESTS, ...REFERENCE_TESTS].flatMap(({ id, urgent }) =>
      (['low', 'high'] as const).filter((side) => urgent?.[side] != null).map((side) => `${id}.${side}`),
    ).sort()
    const texts = Object.keys(en).filter((key) => /^urgent\..+\./.test(key))
    expect(Object.keys(URGENT_SOURCES).sort()).toEqual(limits)
    expect(texts.sort()).toEqual(
      limits.flatMap((id) => ['why', 'do', 'call'].map((part) => `urgent.${id}.${part}`)).sort(),
    )
    // Besides the limit, the text itself needs a source.
    expect(Object.values(URGENT_SOURCES).filter((ids) => ids.length < 2)).toEqual([])
  })

  it('links every page once and over https', () => {
    const urls = Object.values(SOURCES).map(({ url }) => url)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls.filter((url) => !url.startsWith('https://'))).toEqual([])
  })

  async function addValue(test: 'glucose' | 'creatinine' | 'ldl', value: string) {
    render(
      <MemoryRouter initialEntries={['/labs']}>
        <AppShell api={new MockMedRiskApi()}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    await userEvent.selectOptions(screen.getByLabelText(t('labs.add_label')), test)
    await userEvent.type(screen.getByRole('textbox', { name: new RegExp(`^${t(`labs.${test}`).split(' ')[0]}`) }), value)
    return within(screen.getByRole('article', { name: t(`labs.${test}`) }))
  }

  const hrefs = (card: ReturnType<typeof within>) =>
    card.getAllByRole('link').map((link: HTMLElement) => link.getAttribute('href'))
  const urlsOf = (ids: SourceId[]) => ids.map((id) => SOURCES[id].url)

  it('puts the sources of the diabetes range before the others and repeats none', async () => {
    expect(hrefs(await addValue('glucose', '8'))).toEqual(
      urlsOf(['kz_t2d', 'ada', 'kz_prediabetes', 'nhs_high_sugar']),
    )
  })

  it('names the source of the sentence on an inherited cause', async () => {
    const card = await addValue('ldl', '5.3')
    expect(card.getByText(t('labs.ldl.very_high'))).toBeInTheDocument()
    expect(hrefs(card)[0]).toBe(SOURCES.hee_inherited_cholesterol.url)
  })

  it('names the source of the urgent limit', async () => {
    expect(hrefs(await addValue('glucose', '2'))[0]).toBe(SOURCES.rcpath.url)
  })
})
