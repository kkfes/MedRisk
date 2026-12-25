import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import type { Complaints } from './symptoms'

/**
 * One state for the lab page, the report and the sheet for the doctor. In memory only: the
 * complaints are neither sent nor stored, and an old one would give a wrong alarm later.
 */
export const ComplaintsContext = createContext<
  [Complaints, Dispatch<SetStateAction<Complaints>>] | null
>(null)

export function useComplaints(): [Complaints, Dispatch<SetStateAction<Complaints>>] {
  const complaints = useContext(ComplaintsContext)
  if (!complaints) {
    throw new Error('No complaints found. The component tree has to be wrapped in <AppShell>.')
  }
  return complaints
}
