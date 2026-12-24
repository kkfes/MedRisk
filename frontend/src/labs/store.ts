import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import type { Sex } from '../api/types'
import type { LabEntry, OtherResult } from './interpret'
import type { LabTestId } from './tests'

export interface LabState {
  sex: Sex | ''
  entries: LabEntry[]
  /**
   * The last file that was read and how many results it held, `null` before the first one.
   * `photos` are the pictures to compare with, when the values were recognised on a photo.
   */
  file: { name: string; found: number; photos: string[] } | null
  /** The other results of the last file, without an explanation. */
  others: OtherResult[]
  /** Tests of the last file that have to be typed in. */
  unread: LabTestId[]
  /** The day the sample was taken as `YYYY-MM-DD`, empty while it is unknown. */
  takenOn: string
  /** The saved report that these values belong to, with its content at that moment. */
  saved: { id: string; content: string } | null
}

export const EMPTY_LABS: LabState = {
  sex: '',
  entries: [],
  file: null,
  others: [],
  unread: [],
  takenOn: '',
  saved: null,
}

/**
 * In memory only, like the questionnaire draft. The values reach the account when the
 * person saves them, never by themselves.
 */
export const LabContext = createContext<[LabState, Dispatch<SetStateAction<LabState>>] | null>(null)

export function useLabs(): [LabState, Dispatch<SetStateAction<LabState>>] {
  const labs = useContext(LabContext)
  if (!labs) {
    throw new Error('No lab results found. The component tree has to be wrapped in <AppShell>.')
  }
  return labs
}
