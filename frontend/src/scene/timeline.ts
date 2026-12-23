/** The scroll positions between which a shape stands still. */
export interface Stop {
  from: number
  to: number
}

/** The shape at a scroll position and how far the way to the next one is, from 0 to 1. */
export function positionAt(stops: Stop[], scroll: number): { index: number; progress: number } {
  for (let index = stops.length - 1; index >= 0; index -= 1) {
    const stop = stops[index]
    if (scroll < stop.from && index > 0) continue
    const next = stops[index + 1]
    if (scroll <= stop.to || !next) return { index, progress: 0 }
    return { index, progress: Math.min(1, (scroll - stop.to) / (next.from - stop.to)) }
  }
  return { index: 0, progress: 0 }
}
