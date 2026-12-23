import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import { EMPTY_VALUES, type QuestionnaireValues } from './questions'

/** The answers that are not sent yet, and the question the form is on (an index of `STEPS`). */
export interface Draft {
  values: QuestionnaireValues
  step: number
}

export const EMPTY_DRAFT: Draft = { values: EMPTY_VALUES, step: 0 }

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
