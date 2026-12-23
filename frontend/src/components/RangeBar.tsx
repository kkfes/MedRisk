import type { CSSProperties } from 'react'
import { formatNumber, t } from '../i18n'
import type { Range } from '../labs/tests'
import { useInView } from './useInView'

/** The part of the value axis that is drawn: the normal range and some room around it. */
function axis({ low, high }: Range): [number, number] {
  if (low !== null && high !== null) {
    const room = (high - low) * 0.6
    return [Math.max(0, low - room), high + room]
  }
  return high !== null ? [0, high * 1.6] : [0, (low ?? 1) * 2]
}

/**
 * Where a value lies next to its normal range. A value far outside stops at the
 * edge. The numbers and the result stand in the text around the drawing.
 */
export function RangeBar({ value, range }: { value: number; range: Range }) {
  const [ref, seen] = useInView<HTMLDivElement>()
  const [from, to] = axis(range)
  const position = (point: number) =>
    Math.min(97, Math.max(3, ((point - from) / (to - from)) * 100))
  const start = range.low === null ? 0 : position(range.low)
  const end = range.high === null ? 100 : position(range.high)
  const outside =
    (range.low !== null && value < range.low) || (range.high !== null && value > range.high)

  return (
    <div
      className={`range-bar${seen ? '' : ' is-waiting'}`}
      ref={ref}
      aria-hidden="true"
      style={
        {
          '--range-start': `${start}%`,
          '--range-end': `${end}%`,
          '--range-middle': `${(start + end) / 2}%`,
          '--range-value': `${position(value)}%`,
        } as CSSProperties
      }
    >
      <div className="range-bar__track">
        <span className="range-bar__normal" />
        <span className={`range-bar__marker${outside ? ' is-outside' : ''}`} />
      </div>
      <div className="range-bar__labels">
        {range.low !== null ? (
          <span style={{ left: `${start}%` }}>{formatNumber(range.low)}</span>
        ) : null}
        <span style={{ left: `${(start + end) / 2}%` }}>{t('labs.position_normal')}</span>
        {range.high !== null ? (
          <span style={{ left: `${end}%` }}>{formatNumber(range.high)}</span>
        ) : null}
      </div>
    </div>
  )
}
