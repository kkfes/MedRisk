import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { EXAMPLE_RECORDS } from '../api/mock'
import type { AssessmentInput, AssessmentResult, AssessmentSummary } from '../api/types'
import { t } from '../i18n'
import { EMPTY_DRAFT } from '../questionnaire/draft'
import { ageOn, knownAnswers, prefill } from '../questionnaire/prefill'
import { choose, next, typeAnswer } from './answers'
import { connectedMock, signedInMock } from './signedIn'

const [RECORD] = EXAMPLE_RECORDS

function record(input: Partial<AssessmentInput>, created_at = '2026-06-04T09:30:00.000Z') {
  return { ...RECORD, created_at, input: { ...RECORD.input, ...input } } satisfies AssessmentSummary
}

/** The first of January, so that the birthday of this year is over on every day. */
const born = (age: number) => `${new Date().getFullYear() - age}-01-01`

/** An assessment of today of somebody with this age. */
const recent = (age: number) =>
  record({ age, sex: 'male', height_cm: 181 }, new Date().toISOString())

async function open(
  { path = '/assessment', birthDate = '', seed = [] as AssessmentResult[] } = {},
  connect = signedInMock,
) {
  const connected = await connect(seed)
  if (birthDate) await connected.api.saveProfile({ birth_date: birthDate })
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell api={connected.api} session={connected.session}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return { ...connected, user: userEvent.setup() }
}

afterEach(() => vi.restoreAllMocks())

describe('the known answers', () => {
  it('counts full years up to the birthday', () => {
    expect(ageOn('1990-05-17', new Date(2026, 4, 16))).toBe(35)
    expect(ageOn('1990-05-17', new Date(2026, 4, 17))).toBe(36)
    expect(ageOn('2000-02-29', new Date(2026, 1, 28))).toBe(25)
  })

  it('takes sex and height from the last assessment, and the age only from the date of birth', () => {
    const list = [record({ sex: 'male', height_cm: 181 }), record({})]
    expect(knownAnswers(null, list)).toEqual({ sex: 'male', height: '181' })
    expect(knownAnswers('1974-01-01', list, new Date(2026, 11, 24))).toEqual({
      age: '52',
      sex: 'male',
      height: '181',
    })
    expect(knownAnswers(null, [])).toEqual({})
  })

  it('passes over an assessment that was made for somebody else', () => {
    const list = [record({ age: 75, sex: 'female', height_cm: 158 }), record({ age: 22, sex: 'male', height_cm: 181 })]
    const known = knownAnswers('2004-01-01', list, new Date(2026, 11, 24))
    expect(known).toEqual({ age: '22', sex: 'male', height: '181' })
  })

  it('leaves out an answer that the form would refuse', () => {
    expect(knownAnswers('1930-01-01', [record({ age: 96, height_cm: 165.5 })], new Date(2026, 11, 24))).toEqual(
      { sex: 'female' },
    )
  })

  it('keeps what the person entered and the question they are on', () => {
    const draft = { ...EMPTY_DRAFT, step: 2, values: { ...EMPTY_DRAFT.values, age: '40' } }
    const filled = prefill(draft, { age: '52', sex: 'female' })
    expect(filled).toMatchObject({ step: 2, prefilled: ['sex'], values: { age: '40', sex: 'female' } })
  })
})

describe('the questionnaire of a signed-in person', () => {
  it('opens on the weight when age, sex and height are known', async () => {
    const { user } = await open({ birthDate: born(30), seed: [recent(30)] })

    expect(await screen.findByLabelText(t('question.weight.title'))).toHaveValue(null)
    expect(screen.getByText('Question 4 of 13')).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('Filled in for you: age (30 years), sex (male), height (181 cm).')

    await user.click(screen.getByRole('button', { name: 'Change these answers' }))
    const age = screen.getByLabelText(t('question.age.title'))
    expect(age).toHaveValue(30)
    expect(screen.queryByLabelText('Date of birth')).toBeNull()
    await user.clear(age)
    await user.type(age, '31')
    expect(screen.getByRole('note')).toHaveTextContent('Filled in for you: sex (male), height (181 cm).')
  })

  it('offers to save the date of birth and goes on with the age from it', async () => {
    const { user, api } = await open()

    await user.type(await screen.findByLabelText('Date of birth'), born(10))
    await user.click(screen.getByRole('button', { name: 'Save the date' }))
    expect(screen.getByLabelText('Date of birth')).toHaveAccessibleDescription(/from 18 to 90 years/)

    await user.clear(screen.getByLabelText('Date of birth'))
    await user.type(screen.getByLabelText('Date of birth'), born(44))
    await user.click(screen.getByRole('button', { name: 'Save the date' }))
    expect(await screen.findByText('What is your sex?')).toBeInTheDocument()
    expect(await api.getProfile()).toEqual({ birth_date: born(44) })
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByLabelText(t('question.age.title'))).toHaveValue(44)
  })

  it('fills in sex and height after an own first answer', async () => {
    const { user } = await open({ seed: [recent(30)] })

    await waitFor(() => expect(screen.getByLabelText('Date of birth')).toBeInTheDocument())
    await typeAnswer(user, 'age', '30')
    await next(user)
    expect(screen.getByLabelText('Male')).toBeChecked()
    await choose(user, 'sex', 'female')
    expect(screen.getByLabelText(t('question.height.title'))).toHaveValue(181)
  })

  it('opens empty when the service does not answer', async () => {
    const connect = async (seed?: AssessmentResult[]) => {
      const connected = await signedInMock(seed)
      vi.spyOn(connected.api, 'getProfile').mockRejectedValue(new Error('offline'))
      return connected
    }
    await open({ seed: [recent(30)] }, connect)

    expect(await screen.findByLabelText(t('question.age.title'))).toHaveValue(null)
    expect(screen.queryByLabelText('Date of birth')).toBeNull()
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('asks a guest everything and loads nothing', async () => {
    const connect = async (seed?: AssessmentResult[]) => connectedMock(seed)
    const { api } = await open({}, connect)
    const load = vi.spyOn(api, 'getProfile')

    expect(screen.getByLabelText(t('question.age.title'))).toHaveValue(null)
    expect(screen.queryByLabelText('Date of birth')).toBeNull()
    expect(load).not.toHaveBeenCalled()
  })

  it('leaves nothing behind after signing out', async () => {
    const { user } = await open({ birthDate: born(30), seed: [recent(30)] })

    await screen.findByLabelText(t('question.weight.title'))
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(screen.getByLabelText(t('question.age.title'))).toHaveValue(null)
    expect(screen.queryByRole('note')).toBeNull()
  })
})

describe('the date of birth on the account page', () => {
  it('is saved and removed', async () => {
    const { user, api } = await open({ path: '/account', birthDate: born(30) })
    const card = within(await screen.findByRole('region', { name: 'Filling in the questionnaire' }))

    const field = await card.findByLabelText('Date of birth')
    expect(field).toHaveValue(born(30))
    await user.clear(field)
    await user.type(field, born(41))
    await user.click(card.getByRole('button', { name: 'Save the date' }))
    expect(await card.findByText(/The date is saved/)).toBeInTheDocument()
    expect(await api.getProfile()).toEqual({ birth_date: born(41) })

    await user.click(card.getByRole('button', { name: 'Remove the date' }))
    expect(await card.findByText('The date is removed.')).toBeInTheDocument()
    expect(await api.getProfile()).toEqual({ birth_date: null })
    expect(field).toHaveValue('')
  })
})
