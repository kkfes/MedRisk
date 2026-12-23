import { createContext, useContext, useSyncExternalStore } from 'react'
import type { SessionState, SessionStore } from './sessionStore'

export const SessionContext = createContext<SessionStore | null>(null)

/** The session store of the current application. */
export function useSessionStore(): SessionStore {
  const store = useContext(SessionContext)
  if (!store) {
    throw new Error('No session store found. The component tree has to be wrapped in <AppShell>.')
  }
  return store
}

/** The current session; the component renders again when it changes. */
export function useSession(): SessionState {
  const store = useSessionStore()
  return useSyncExternalStore(store.subscribe, store.getState)
}
