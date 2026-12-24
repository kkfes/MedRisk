import { useSyncExternalStore } from 'react'

/** The event with which Chrome and Edge offer the installation; Safari has none. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>
}

let offer: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

function update(value: InstallPromptEvent | null): void {
  offer = value
  listeners.forEach((listener) => listener())
}

/** Called at the start: the browser sends the offer once, before the page that uses it is open. */
export function listenForInstallOffer(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    update(event as InstallPromptEvent)
  })
  window.addEventListener('appinstalled', () => update(null))
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens the installation window of the browser, or null when the browser offers none. */
export function useInstallOffer(): (() => void) | null {
  const current = useSyncExternalStore(subscribe, () => offer)
  if (!current) return null
  return () => {
    // The browser accepts one call for each offer.
    update(null)
    void current.prompt()
  }
}

/** iPadOS introduces itself as a Mac, but a Mac has no touch screen. */
export function isAppleMobile(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  )
}

/** Opened from the Home Screen, not in a tab of the browser. */
export function isInstalled(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
}
