import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import type { LabConditions, LabReport, Sex } from '../api/types'
import { NO_CONDITIONS } from './conditions'
import type { Disease } from './diseases'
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
  /** How the test was taken, for the warnings about distorted results. */
  conditions: LabConditions
  /**
   * The diseases that the person named here, `null` while the page takes them from the risk
   * questionnaire. They are not saved with the report.
   */
  diseases: Disease[] | null
  /** The saved report that these values belong to, with its content at that moment. */
  saved: { id: string; content: string; receivedFrom?: LabReport['received_from'] } | null
}

export const EMPTY_LABS: LabState = {
  sex: '',
  entries: [],
  file: null,
  others: [],
  unread: [],
  takenOn: '',
  conditions: NO_CONDITIONS,
  diseases: null,
  saved: null,
}

/**
 * In memory only, like the questionnaire draft. The values reach the account when the
 * person saves them. Only a connected laboratory (FR-31) sends its values there by itself.
 */
export const LabContext = createContext<[LabState, Dispatch<SetStateAction<LabState>>] | null>(null)

export function useLabs(): [LabState, Dispatch<SetStateAction<LabState>>] {
  const labs = useContext(LabContext)
  if (!labs) {
    throw new Error('No lab results found. The component tree has to be wrapped in <AppShell>.')
  }
  return labs
}
