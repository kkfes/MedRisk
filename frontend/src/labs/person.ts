import { useEffect, useState } from 'react'
import { useApi } from '../api/ApiContext'
import type { Sex } from '../api/types'
import { useSession } from '../auth/SessionContext'
import { ageOn, knownAnswers, lastOwnAssessment } from '../questionnaire/prefill'
import { ASKED_BEFORE, type Disease } from './diseases'

/** What the account knows about its owner and a normal range can depend on. */
export interface Person {
  sex: Sex | ''
  birthDate: string | null
  /** Diagnoses from the last risk questionnaire. */
  diseases?: Disease[]
}

export const UNKNOWN_PERSON: Person = { sex: '', birthDate: null }

/**
 * The age on the day of the sample as `YYYY-MM-DD`, today when the day is not known.
 * Results of the other sex belong to somebody else, whose age is not known.
 */
export function ageAt({ sex, birthDate }: Person, sexOfResults: Sex | '', day: string): number | null {
  if (!birthDate || (sex && sexOfResults && sex !== sexOfResults)) return null
  const [year, month, date] = day.split('-').map(Number)
  return ageOn(birthDate, day ? new Date(year, month - 1, date) : new Date())
}

/** Sex and date of birth of the signed-in person, empty for a guest and until they are loaded. */
export function usePerson(): Person {
  const api = useApi()
  const { session } = useSession()
  const userId = session?.user.id ?? null
  const [loaded, setLoaded] = useState<{ userId: string; person: Person } | null>(null)

  useEffect(() => {
    if (userId === null) return
    let active = true
    Promise.all([api.getProfile(), api.listAssessments()])
      .then(([{ birth_date }, assessments]) => {
        const sex = (knownAnswers(birth_date, assessments).sex ?? '') as Sex | ''
        const input = lastOwnAssessment(birth_date, assessments)?.input
        const diseases = ASKED_BEFORE.filter((id) => input?.[`diagnosed_${id}`] === 'yes')
        if (active) setLoaded({ userId, person: { sex, birthDate: birth_date, diseases } })
      })
      // Without an answer of the service the page asks for the sex, as it does for a guest.
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [api, userId])

  return loaded?.userId === userId ? loaded.person : UNKNOWN_PERSON
}
