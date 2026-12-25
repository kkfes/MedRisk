import { screen, waitForElementToBeRemoved } from '@testing-library/react'
import type userEvent from '@testing-library/user-event'
import { t } from '../i18n'
import type { QuestionId } from '../questionnaire/questions'

type User = ReturnType<typeof userEvent.setup>

/** Goes to the next question. An optional one that is empty has a button "Skip". */
export async function next(user: User) {
  await user.click(screen.getByRole('button', { name: /^(Continue|Skip)$/ }))
}

/** Types a number into the field of the current question. */
export async function typeAnswer(user: User, id: QuestionId, value: string) {
  await user.type(screen.getByLabelText(t(`question.${id}.title` as 'question.age.title')), value)
}

/** Clicks an answer and waits until the next question is open. */
export async function choose(user: User, id: QuestionId, value: string) {
  await user.click(document.getElementById(`${id}-${value}`) as HTMLElement)
  await waitForElementToBeRemoved(() => document.getElementById(`${id}-${value}`))
}

/** Answers the required questions of a woman and stops at the first measurement. */
export async function answerRequired(user: User) {
  await typeAnswer(user, 'age', '52')
  await next(user)
  await choose(user, 'sex', 'female')
  await typeAnswer(user, 'height', '165')
  await next(user)
  await typeAnswer(user, 'weight', '70.5')
  await next(user)
  for (const id of ['smoking', 'physical_activity', 'hypertension', 'diabetes', 'gestational_diabetes', 'family_diabetes', 'family_heart'] as const) {
    await choose(user, id, 'no')
  }
}

/** Skips from the first measurement to the last one. */
export async function skipToLast(user: User) {
  for (let count = 0; count < 4; count += 1) {
    await next(user)
  }
}
