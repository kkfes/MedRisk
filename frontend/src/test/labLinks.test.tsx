import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { MockMedRiskApi } from '../api/mock'
import type { LabConditions } from '../api/types'
import { AppRoutes, AppShell } from '../App'
import { dictionaries, t, type TranslationKey } from '../i18n'
import { NO_CONDITIONS } from '../labs/conditions'
import { interpret, otherStatus } from '../labs/interpret'
import { findLinks, LINK_SOURCES, type LinkId, type LinkPerson } from '../labs/links'
import { REFERENCE_TESTS, type ReferenceId } from '../labs/reference'
import { LAB_TESTS, labTest, type LabTestId } from '../labs/tests'

const WOMAN: LinkPerson = { sex: 'female', age: 40 }

type Values = Partial<Record<LabTestId | ReferenceId, number>>

/** Values in the first unit of their tests, judged by the general ranges as on the page. */
function links(values: Values, person = WOMAN, conditions: Partial<LabConditions> = {}) {
  const all = { ...NO_CONDITIONS, ...conditions }
  const entries = []
  const others = []
  for (const [id, number] of Object.entries(values)) {
    const value = String(number)
    if (LAB_TESTS.some((test) => test.id === id)) {
      const testId = id as LabTestId
      const entry = { testId, value, unit: labTest(testId).units[0].label }
      const result = interpret(entry, person.sex, person.age, all.fasting)
      entries.push({ ...entry, ...result, status: result.diabetesRange ? ('high' as const) : result.status })
    } else {
      const { units } = REFERENCE_TESTS.find((test) => test.id === id) as (typeof REFERENCE_TESTS)[number]
      const result = { name: t(`labs.ref.${id as ReferenceId}`), value, unit: units[0].label, sample: 'blood' as const }
      others.push({ result, status: otherStatus(result, person.sex) })
    }
  }
  return findLinks(entries, others, person, all)
}
const ids = (...args: Parameters<typeof links>) => links(...args).map(({ id }) => id)

/** The values that give a link, and a change of one value that ends it. */
const CASES: Record<LinkId, [Values, Values]> = {
  cells_low: [{ hemoglobin: 119, platelets: 149 }, { platelets: 150 }],
  iron_anaemia: [{ hemoglobin: 119, ferritin: 23 }, { ferritin: 24 }],
  iron_likely: [{ hemoglobin: 119, mcv: 79 }, { mcv: 80 }],
  iron_stores: [{ hemoglobin: 120, ferritin: 23 }, { ferritin: 24 }],
  inflammation_anaemia: [{ hemoglobin: 119, ferritin: 24, crp: 9 }, { crp: 8 }],
  small_cells: [{ mcv: 79, ferritin: 24 }, { mcv: 80 }],
  small_cells_alone: [{ mch: 26, ferritin: 24, hemoglobin: 120 }, { hemoglobin: 119 }],
  large_cells: [{ mcv: 99, hemoglobin: 119 }, { mcv: 98 }],
  kidneys_potassium: [{ creatinine: 98, potassium: 5.1 }, { potassium: 5 }],
  kidneys_anaemia: [{ creatinine: 98, hemoglobin: 119 }, { hemoglobin: 120 }],
  kidneys_urea: [{ creatinine: 98, urea: 7.2 }, { urea: 7.1 }],
  kidneys_age: [{ creatinine: 80, egfr: 59 }, { egfr: 60 }],
  urea_bleeding: [{ urea: 7.2, creatinine: 60, hemoglobin: 119 }, { hemoglobin: 120 }],
  urea_alone: [{ urea: 7.2, creatinine: 60 }, { urea: 7.1 }],
  liver_bilirubin: [{ alt: 41, bilirubin: 18 }, { bilirubin: 17 }],
  liver_bile: [{ alp: 121, ggt: 41 }, { ggt: 40 }],
  liver_fat: [{ alt: 41, triglycerides: 1.8 }, { triglycerides: 1.7 }],
  alp_alone: [{ alp: 121, ggt: 40 }, { alp: 120 }],
  ast_alone: [{ ast: 41, alt: 40 }, { ast: 40 }],
  bilirubin_anaemia: [{ bilirubin: 18, hemoglobin: 119, alt: 40 }, { bilirubin: 17 }],
  bilirubin_alone: [{ bilirubin: 18, hemoglobin: 120, alt: 40 }, { bilirubin: 17 }],
  sugar_anaemia: [{ hba1c: 5, hemoglobin: 119 }, { hemoglobin: 120 }],
  sugar_both: [{ glucose: 7, hba1c: 6.5 }, { hba1c: 6.4 }],
  sugar_apart: [{ glucose: 6.9, hba1c: 6.5 }, { hba1c: 6.4 }],
  metabolic: [{ triglycerides: 1.8, hdl: 1.1 }, { hdl: 1.2 }],
  thyroid_slow: [{ tsh: 4.1, free_t4: 10.2 }, { free_t4: 10.3 }],
  thyroid_slow_early: [{ tsh: 4.1, free_t4: 10.3 }, { tsh: 4 }],
  thyroid_fast: [{ tsh: 0.4, free_t4: 23.3 }, { tsh: 0.5 }],
  thyroid_fast_early: [{ tsh: 0.4, free_t4: 23.2, free_t3: 4 }, { tsh: 0.5 }],
  thyroid_cholesterol: [{ tsh: 4.1, ldl: 3.1 }, { ldl: 3 }],
  inflammation: [{ crp: 9, leukocytes: 11.1 }, { leukocytes: 11 }],
  esr_alone: [{ esr: 21, crp: 8 }, { esr: 20 }],
  calcium_parathyroid: [{ calcium: 2.6, parathyroid: 40 }, { parathyroid: 9 }],
  calcium_albumin: [{ calcium: 2.1, albumin: 34 }, { albumin: 35 }],
}

describe('what several values say together (FR-28)', () => {
  it.each(Object.entries(CASES) as Array<[LinkId, [Values, Values]]>)(
    'finds %s at its limit and not beside it',
    (id, [values, change]) => {
      expect(ids(values)).toContain(id)
      expect(ids({ ...values, ...change })).not.toContain(id)
    },
  )

  it('needs more than one value and finds nothing in a normal report', () => {
    for (const { id } of LAB_TESTS) {
      expect(ids({ [id]: 0.5 }), id).toEqual([])
      expect(ids({ [id]: 100 }, { sex: '', age: null }), id).toEqual([])
    }
    const normal: Values = {
      hemoglobin: 135, mcv: 88, ferritin: 60, leukocytes: 6, platelets: 250, crp: 2, esr: 10, glucose: 5,
      hba1c: 5.2, triglycerides: 1, hdl: 1.5, ldl: 2.5, alt: 20, ast: 20, bilirubin: 10, alp: 70, ggt: 20,
      creatinine: 65, urea: 5, potassium: 4.2, tsh: 2, free_t4: 15, calcium: 2.3, albumin: 42,
    }
    expect(ids(normal)).toEqual([])
  })

  it('gives one card for the blood and one for the kidneys, the most telling one', () => {
    expect(ids({ hemoglobin: 100, ferritin: 8, mcv: 72, iron: 4 })).toEqual(['iron_anaemia'])
    expect(ids({ hemoglobin: 100, leukocytes: 3, platelets: 100, mcv: 110 })).toEqual(['cells_low'])
    expect(ids({ creatinine: 150, urea: 12, potassium: 5.6 })).toEqual(['kidneys_potassium'])
    // The iron explains the haemoglobin, so the kidneys are not named as its reason.
    expect(ids({ creatinine: 150, hemoglobin: 100, ferritin: 8 })).toEqual(['iron_anaemia'])
  })

  it('names the values it rests on, further ones only when they are outside their range', () => {
    const [link] = links({ hemoglobin: 100, ferritin: 8, mcv: 72, iron: 12, potassium: 4 })
    expect(link.values.map(({ test }) => test)).toEqual(['hemoglobin', 'ferritin', 'mcv'])
  })

  it('works out the filtration rate only for an adult with a known sex and age', () => {
    const creatinine = { creatinine: 94 }
    const [link] = links(creatinine, { sex: 'female', age: 73 })
    expect(link).toMatchObject({ id: 'kidneys_age', values: [{ test: 'creatinine' }, { test: 'egfr', calculated: true }] })
    expect(ids(creatinine, { sex: 'female', age: 30 })).toEqual([])
    expect(ids(creatinine, { sex: 'female', age: null })).toEqual([])
    expect(ids(creatinine, { sex: '', age: 73 })).toEqual([])
    // The rate of the laboratory wins.
    expect(ids({ ...creatinine, egfr: 65 }, { sex: 'female', age: 73 })).toEqual([])
    expect(ids({ hemoglobin: 100, ferritin: 8 }, { sex: 'female', age: 17 })).toEqual([])
  })

  it('leaves out values that the conditions of the test make unreliable', () => {
    const fed = { fasting: 'no' } as const
    expect(ids({ triglycerides: 2.5, hdl: 1, glucose: 7.5 }, WOMAN, fed)).toEqual([])
    expect(ids({ glucose: 12, hba1c: 7 }, WOMAN, fed)).toEqual(['sugar_both'])
    expect(ids({ tsh: 0.1, free_t4: 30 }, WOMAN, { medicines: ['biotin'] })).toEqual([])
  })

  it('does not trust HbA1c when haemoglobin is low', () => {
    expect(ids({ glucose: 8, hba1c: 7, hemoglobin: 110 })).toEqual(['sugar_anaemia'])
  })

  it('puts a card with an urgent value first', () => {
    const found = links({ hemoglobin: 119, ferritin: 8, creatinine: 150, potassium: 6.6 })
    expect(found.map(({ id, urgent }) => [id, urgent])).toEqual([['kidneys_potassium', true], ['iron_anaemia', false]])
  })

  it('has a source for every link, and no text tells to stop a medicine', () => {
    const stop = /\b(stop|skip|pause|quit)\b|прекрат|отмен|перестан|пропус|тоқтат|өткізіп/i
    for (const id of Object.keys(CASES) as LinkId[]) {
      expect(LINK_SOURCES[id].length, id).toBeGreaterThan(0)
      for (const dictionary of Object.values(dictionaries)) {
        for (const part of ['title', 'text', 'advice']) {
          expect(dictionary[`links.${id}.${part}` as TranslationKey]).not.toMatch(stop)
        }
      }
    }
  })

  async function renderLabs(values: Array<[LabTestId, string]>) {
    render(
      <MemoryRouter initialEntries={['/labs']}>
        <AppShell api={new MockMedRiskApi()}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    const user = userEvent.setup()
    await user.click(screen.getByRole('radio', { name: 'Female' }))
    for (const [test, value] of values) {
      await user.selectOptions(screen.getByLabelText(t('labs.add_label')), test)
      const field = screen.getAllByRole('textbox').find((box) => box.getAttribute('aria-label')?.startsWith(`${t(`labs.${test}`)}, value`))
      await user.type(field as HTMLElement, value)
    }
  }

  it('shows the card with its values, advice and sources on the page', async () => {
    await renderLabs([['hemoglobin', '104'], ['ferritin', '9']])
    const card = within(screen.getByRole('article', { name: t('links.iron_anaemia.title') }))
    expect(card.getAllByRole('listitem')[0]).toHaveTextContent('Haemoglobin104 g/L▼Below the range')
    expect(card.getByText(t('links.iron_anaemia.advice'))).toBeInTheDocument()
    expect(card.getAllByRole('link')).toHaveLength(LINK_SOURCES.iron_anaemia.length)
  })

  it('replaces the advice when a value should not wait', async () => {
    await renderLabs([['creatinine', '150'], ['potassium', '6.6']])
    const card = within(screen.getByRole('article', { name: t('links.kidneys_potassium.title') }))
    expect(card.queryByText(t('links.kidneys_potassium.advice'))).not.toBeInTheDocument()
    expect(card.getByText(t('labs.urgent_advice'))).toBeInTheDocument()
  })

  it('shows no block without a combination', async () => {
    await renderLabs([['hemoglobin', '104']])
    expect(screen.queryByRole('heading', { name: t('links.title') })).not.toBeInTheDocument()
  })
})
