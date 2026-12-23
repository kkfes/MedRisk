import { EXAMPLE_RECORDS, MockMedRiskApi } from '../api/mock'
import type { AssessmentResult } from '../api/types'
import { SessionStore } from '../auth/sessionStore'

export const CREDENTIALS = { email: 'user@example.com', password: 'a long password' }

/** The mock adapter and its session with nobody signed in. */
export function connectedMock(seed: AssessmentResult[] = EXAMPLE_RECORDS) {
  const session = new SessionStore()
  const api = new MockMedRiskApi({
    seed,
    getAccessToken: session.accessToken,
    onUnauthorized: () => session.end('expired'),
  })
  return { api, session }
}

/** The same with a signed-in account that owns the given records. */
export async function signedInMock(seed?: AssessmentResult[]) {
  const connected = connectedMock(seed)
  connected.session.start(await connected.api.register(CREDENTIALS))
  return connected
}
