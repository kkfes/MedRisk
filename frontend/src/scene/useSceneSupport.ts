import { useCallback, useState, useSyncExternalStore } from 'react'

const CALM = '(prefers-reduced-motion: reduce)'

function subscribe(listener: () => void): () => void {
  const query = window.matchMedia(CALM)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

export interface SceneSupport {
  /** The device can show the moving cells and the reader has not switched animations off. */
  possible: boolean
  live: boolean
  /** Stops the cells or starts them again, on the wish of the reader. */
  toggle: () => void
  /** The device cannot show them after all. */
  fail: () => void
}

/**
 * Tells whether the start page may move. Without WebGL 2, on a slow device and
 * for people who switched animations off it shows still pictures instead.
 */
export function useSceneSupport(): SceneSupport {
  const calm = useSyncExternalStore(subscribe, () => window.matchMedia(CALM).matches)
  const [failed, setFailed] = useState(() => typeof WebGL2RenderingContext === 'undefined')
  const [paused, setPaused] = useState(false)
  const possible = !calm && !failed
  return {
    possible,
    live: possible && !paused,
    toggle: useCallback(() => setPaused((value) => !value), []),
    fail: useCallback(() => setFailed(true), []),
  }
}
