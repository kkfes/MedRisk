import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import type { Sex } from '../api/types'
import type { LabEntry, OtherResult } from './interpret'
import type { LabTestId } from './tests'

export interface LabState {
  sex: Sex | ''
  entries: LabEntry[]
  /** The other results of the last file, without an explanation. */
  others: OtherResult[]
  /** Tests of the last file that have to be typed in. */
  unread: LabTestId[]
}

export const EMPTY_LABS: LabState = { sex: '', entries: [], others: [], unread: [] }

/** In memory only, like the questionnaire draft: lab results are not written to storage. */
export const LabContext = createContext<[LabState, Dispatch<SetStateAction<LabState>>] | null>(null)

export function useLabs(): [LabState, Dispatch<SetStateAction<LabState>>] {
  const labs = useContext(LabContext)
  if (!labs) {
    throw new Error('No lab results found. The component tree has to be wrapped in <AppShell>.')
  }
  return labs
}
