import { useEffect, useState } from 'react'
import { useApi } from '../api/ApiContext'
import type { AssessmentSummary } from '../api/types'
import { useSession } from '../auth/SessionContext'
import { useDraft, type Draft, type PrefilledId } from './draft'
import { QUESTIONS, stepsFor, type Question } from './questions'
import { validateAnswer } from './validation'

/**
 * The answers that the questionnaire fills in for a signed-in person (FR-18).
 *
 * The age comes from the date of birth, so it is right on every day. Sex and
 * height come from the last assessment. Everything else can change from one time
 * to the next, for example the weight, so the form always asks for it.
 */
export type KnownAnswers = Partial<Record<PrefilledId, string>>

const PREFILLED: PrefilledId[] = ['age', 'sex', 'height']

/** The full years on a day; the date of birth is `YYYY-MM-DD`. */
export function ageOn(birthDate: string, day: Date): number {
  const [year, month, date] = birthDate.split('-').map(Number)
  const hadBirthday =
    day.getMonth() + 1 > month || (day.getMonth() + 1 === month && day.getDate() >= date)
  return day.getFullYear() - year - (hadBirthday ? 0 : 1)
}

/**
 * The newest assessment that fits the date of birth: one made for somebody else, for example
 * a parent, has another age. The assessments come from the API with the newest first.
 */
export function lastOwnAssessment(
  birthDate: string | null,
  assessments: AssessmentSummary[],
): AssessmentSummary | undefined {
  return assessments.find(
    ({ created_at, input }) =>
      birthDate === null || Math.abs(ageOn(birthDate, new Date(created_at)) - input.age) <= 1,
  )
}

export function knownAnswers(
  birthDate: string | null,
  assessments: AssessmentSummary[],
  now = new Date(),
): KnownAnswers {
  const last = lastOwnAssessment(birthDate, assessments)
  const answers: KnownAnswers = {
    age: birthDate === null ? undefined : String(ageOn(birthDate, now)),
    sex: last?.input.sex,
    height: last && String(last.input.height_cm),
  }
  // The form accepts fewer values than the service, and a person can turn 91.
  for (const id of PREFILLED) {
    const question = QUESTIONS.find((entry) => entry.id === id) as Question
    if (validateAnswer(question, answers[id] ?? '') !== null) delete answers[id]
  }
  return answers
}

/** Nobody has started the form: it can still open on another question. */
function isUntouched({ step, values }: Draft): boolean {
  return step === 0 && values.age === ''
}

/** Fills in empty answers only, and opens a new form on the first question left to answer. */
export function prefill(draft: Draft, known: KnownAnswers): Draft {
  const filled = PREFILLED.filter((id) => known[id] && draft.values[id] === '')
  if (filled.length === 0) return draft
  const values = { ...draft.values }
  for (const id of filled) values[id] = known[id] as string
  return {
    values,
    step: isUntouched(draft) ? stepsFor(values).findIndex(({ questions }) => values[questions[0].id] === '') : draft.step,
    prefilled: [...draft.prefilled, ...filled],
  }
}

/** Fills in the draft of a signed-in person once, when the questionnaire opens. */
export function usePrefill() {
  const api = useApi()
  const { session } = useSession()
  const [draft, setDraft] = useDraft()
  const userId = session?.user.id ?? null
  const [loaded, setLoaded] = useState<{ userId: string; asksBirthDate: boolean } | null>(null)

  useEffect(() => {
    if (userId === null) return
    let active = true
    // Without an answer of the service the form opens empty, as for a guest.
    Promise.allSettled([api.getProfile(), api.listAssessments()]).then(([profile, list]) => {
      if (!active) return
      const birthDate = profile.status === 'fulfilled' ? profile.value.birth_date : null
      // Without the profile it is not known whether the last assessment fits the person.
      const assessments =
        profile.status === 'fulfilled' && list.status === 'fulfilled' ? list.value : []
      setDraft((current) => prefill(current, knownAnswers(birthDate, assessments)))
      setLoaded({
        userId,
        asksBirthDate: profile.status === 'fulfilled' && birthDate === null,
      })
    })
    return () => {
      active = false
    }
  }, [api, userId, setDraft])

  const current = loaded?.userId === userId ? loaded : null
  return {
    /** The form waits, so that it does not jump from one question to another. */
    loading: userId !== null && current === null && isUntouched(draft),
    asksBirthDate: current?.asksBirthDate ?? false,
  }
}
