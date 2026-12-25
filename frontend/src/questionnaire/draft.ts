import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import { EMPTY_VALUES, type QuestionId, type QuestionnaireValues } from './questions'

/** The answers that the site can fill in for a signed-in person, see `prefill.ts`. */
export type PrefilledId = Extract<QuestionId, 'age' | 'sex' | 'height'>

/** The answers that are not sent yet, and the screen the form is on (an index of `stepsFor`). */
export interface Draft {
  values: QuestionnaireValues
  step: number
  /** The answers that the site filled in and the person did not change. */
  prefilled: PrefilledId[]
}

export const EMPTY_DRAFT: Draft = { values: EMPTY_VALUES, step: 0, prefilled: [] }

/**
 * The draft lives in the shell, so that it survives a visit to the sign-in
 * page. It is kept in memory only: health answers are not written to storage.
 */
export const DraftContext = createContext<[Draft, Dispatch<SetStateAction<Draft>>] | null>(null)

export function useDraft(): [Draft, Dispatch<SetStateAction<Draft>>] {
  const draft = useContext(DraftContext)
  if (!draft) {
    throw new Error('No questionnaire draft found. The component tree has to be wrapped in <AppShell>.')
  }
  return draft
}
