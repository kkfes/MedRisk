import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { MockMedRiskApi } from '../api/mock'
import type { MedRiskApi } from '../api/port'
import { t } from '../i18n'
import { answerRequired, next, skipToLast, typeAnswer } from './answers'

function renderQuestionnaire(api: MedRiskApi = new MockMedRiskApi()) {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/assessment']}>
      <AppShell api={api}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  )
  return { user, api }
}

describe('the questionnaire', () => {
  it('asks the thirteen questions one by one, each with a real label', async () => {
    const { user } = renderQuestionnaire()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Health questionnaire')
    expect(screen.getByText('Question 1 of 13')).toBeInTheDocument()
    expect(screen.queryByText('What is your sex?')).toBeNull()

    await answerRequired(user)
    for (const id of ['systolic_bp', 'total_cholesterol', 'hdl_cholesterol'] as const) {
      expect(screen.getByLabelText(t(`question.${id}.title`))).toHaveFocus()
      await user.click(screen.getByRole('button', { name: 'Skip' }))
    }
    expect(screen.getByLabelText(t('question.fasting_glucose.title'))).toHaveFocus()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', 'Question 13 of 13')
  })

  it('moves the focus together with the question, not a moment later', async () => {
    const { user } = renderQuestionnaire()
    await typeAnswer(user, 'age', '52')
    await next(user)
    // The next question opens by a timer, so React can delay everything that is not a layout effect.
    const focused = new Promise<Element | null>((resolve) => {
      new MutationObserver((_changes, observer) => {
        if (screen.queryByLabelText(t('question.height.title'))) {
          observer.disconnect()
          resolve(document.activeElement)
        }
      }).observe(document.body, { childList: true, subtree: true })
    })

    await user.click(screen.getByLabelText('Female'))

    expect(await focused).toBe(screen.getByLabelText(t('question.height.title')))
  })

  it('keeps the answers when the user goes back', async () => {
    const { user } = renderQuestionnaire()

    await answerRequired(user)
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByLabelText('No')).toBeChecked()
    for (let count = 0; count < 8; count += 1) {
      await user.click(screen.getByRole('button', { name: 'Back' }))
    }
    expect(screen.getByLabelText(t('question.age.title'))).toHaveValue(52)
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
  })

  it('stays on the question while the keyboard passes over its answers', async () => {
    const { user } = renderQuestionnaire()
    await typeAnswer(user, 'age', '52')
    await next(user)

    expect(screen.getByRole('heading', { name: 'What is your sex?' })).toHaveFocus()
    await user.tab()
    await user.keyboard(' ')
    expect(screen.getByLabelText('Female')).toBeChecked()
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(screen.getByText('Question 2 of 13')).toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(screen.getByText('Question 3 of 13')).toBeInTheDocument()
  })

  it('asks for a missing answer and links the message to the field', async () => {
    const { user } = renderQuestionnaire()

    await next(user)
    const age = screen.getByLabelText(t('question.age.title'))
    expect(age).toHaveFocus()
    expect(age).toHaveAttribute('aria-invalid', 'true')
    expect(age).toHaveAccessibleDescription(/Enter a value for “Age”\./)

    await typeAnswer(user, 'age', '52')
    expect(screen.queryByText('Enter a value for “Age”.')).toBeNull()
    await next(user)
    await next(user)
    expect(screen.getByRole('group', { name: 'What is your sex?' })).toHaveAccessibleDescription(/Select one option for “Sex”\./)
  })

  it.each([
    ['10', 'The value for “Age” must be between 18 and 90 years.'],
    ['52.5', 'Enter a whole number for “Age”.'],
  ])('rejects the age %s', async (value, message) => {
    const { user } = renderQuestionnaire()

    await typeAnswer(user, 'age', value)
    await next(user)

    expect(screen.getByText(message)).toBeInTheDocument()
    expect(screen.getByText('Question 1 of 13')).toBeInTheDocument()
  })

  it('creates the assessment and goes to the report when every answer is valid', async () => {
    const { user, api } = renderQuestionnaire()
    const created: unknown[] = []
    const spy = api.createAssessment.bind(api)
    api.createAssessment = async (input) => {
      created.push(input)
      return spy(input)
    }

    await answerRequired(user)
    await typeAnswer(user, 'systolic_bp', '142')
    await skipToLast(user)
    await user.click(screen.getByRole('button', { name: 'Calculate my risk' }))

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your risk report'),
    )
    expect(created).toHaveLength(1)
    expect(created[0]).toMatchObject({
      age: 52,
      sex: 'female',
      height_cm: 165,
      weight_kg: 70.5,
      smoking_status: 'no',
      diagnosed_diabetes: 'no',
      systolic_bp: 142,
    })
  })

  it('shows the error of the service when the assessment fails', async () => {
    const api = new MockMedRiskApi()
    api.createAssessment = async () => {
      throw new Error('The MedRisk service is temporarily unavailable. Please try again later.')
    }
    const { user } = renderQuestionnaire(api)

    await answerRequired(user)
    await skipToLast(user)
    await user.click(screen.getByRole('button', { name: 'Calculate my risk' }))

    await waitFor(() =>
      expect(
        screen.getByText('The MedRisk service is temporarily unavailable. Please try again later.'),
      ).toBeInTheDocument(),
    )
  })
})
