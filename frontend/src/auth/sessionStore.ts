import type { AuthSession, UserAccount } from '../api/types'

/** The signed-in session as the application keeps it. */
export interface StoredSession {
  accessToken: string
  /** Moment the access token stops being valid, in milliseconds since the epoch. */
  expiresAt: number
  user: UserAccount
}

/** Why the previous session ended; the shell shows it as a notice. */
export type SessionNotice = 'signed_out' | 'expired' | 'account_deleted'

export interface SessionState {
  session: StoredSession | null
  notice: SessionNotice | null
}

const STORAGE_KEY = 'medrisk.session'

/**
 * The session of the authenticated mode (FR-05).
 *
 * The store lives outside React, so that the API client can read the token and
 * end the session on a 401 answer, while the components follow it through
 * `useSyncExternalStore`. The token is kept in `sessionStorage`: it survives a
 * reload, but not the end of the browser tab.
 */
export class SessionStore {
  private state: SessionState
  private readonly listeners = new Set<() => void>()
  private readonly storage: Storage | null

  constructor(storage: Storage | null = null) {
    this.storage = storage
    this.state = { session: this.restore(), notice: null }
  }

  getState = (): SessionState => this.state

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  accessToken = (): string | null => this.state.session?.accessToken ?? null

  start(auth: AuthSession): void {
    const session: StoredSession = {
      accessToken: auth.access_token,
      expiresAt: Date.now() + auth.expires_in * 1000,
      user: auth.user,
    }
    this.storage?.setItem(STORAGE_KEY, JSON.stringify(session))
    this.update({ session, notice: null })
  }

  end = (notice: SessionNotice): void => {
    this.storage?.removeItem(STORAGE_KEY)
    this.update({ session: null, notice })
  }

  dismissNotice = (): void => this.update({ ...this.state, notice: null })

  private update(state: SessionState): void {
    this.state = state
    this.listeners.forEach((listener) => listener())
  }

  private restore(): StoredSession | null {
    const raw = this.storage?.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }
    try {
      const session = JSON.parse(raw) as StoredSession
      if (session.accessToken && session.user?.email && session.expiresAt > Date.now()) {
        return session
      }
    } catch {
      // An unreadable entry is treated like a missing one and removed below.
    }
    this.storage?.removeItem(STORAGE_KEY)
    return null
  }
}
