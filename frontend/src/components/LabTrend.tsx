import { formatNumber } from '../i18n'
import { unitText } from '../i18n/serverText'
import type { LabPoint } from '../labs/history'
import { formatDay } from '../labs/text'

const WIDTH = 360
const HEIGHT = 170
const PADDING = { top: 26, right: 22, bottom: 30, left: 22 }

type Point = LabPoint & { value: number }

/**
 * One test over time. The green area is the normal range; every point has the range
 * of its own report, so the area has steps where the laboratory changed. The values
 * stand in the list below the chart too.
 */
export function LabTrend({ points, unit, summary }: { points: Point[]; unit: string; summary: string }) {
  const values = points.flatMap(({ value, range }) => [value, range?.low ?? value, range?.high ?? value])
  const [least, most] = [Math.min(...values), Math.max(...values)]
  const room = (most - least || Math.abs(most) || 1) * 0.15
  const [from, to] = [Math.max(0, least - room), most + room]

  const times = points.map(({ takenOn }) => Date.parse(takenOn))
  const span = times[times.length - 1] - times[0]
  const inner = WIDTH - PADDING.left - PADDING.right
  const x = (index: number) =>
    PADDING.left +
    inner * (span > 0 ? (times[index] - times[0]) / span : index / Math.max(1, points.length - 1))
  const y = (value: number) =>
    PADDING.top + (HEIGHT - PADDING.top - PADDING.bottom) * (1 - (value - from) / (to - from))
  const border = (index: number) =>
    index === 0 ? 0 : index === points.length ? WIDTH : (x(index - 1) + x(index)) / 2
  const last = points.length - 1

  return (
    <svg className="chart__canvas lab-trend" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={summary}>
      {points.map(({ reportId, range }, index) =>
        range ? (
          <rect
            key={reportId}
            className="lab-trend__range"
            x={border(index)}
            width={border(index + 1) - border(index)}
            y={y(range.high ?? to)}
            height={y(range.low ?? from) - y(range.high ?? to)}
          />
        ) : null,
      )}
      <polyline
        className="lab-trend__line"
        points={points.map(({ value }, index) => `${x(index)},${y(value)}`).join(' ')}
      />
      {points.map(({ reportId, takenOn, value, status }, index) => (
        <g key={reportId}>
          <circle
            className={`lab-trend__point${status && status !== 'normal' ? ' is-outside' : ''}`}
            cx={x(index)}
            cy={y(value)}
            r="6"
          />
          {/* The invisible circle is easier to hit than the point. */}
          <circle className="lab-trend__hit" cx={x(index)} cy={y(value)} r="16">
            <title>{`${formatDay(takenOn)}: ${formatNumber(value)} ${unitText(unit)}`}</title>
          </circle>
          {index === 0 || index === last ? (
            <>
              <text
                className="lab-trend__value"
                x={x(index)}
                y={y(value) - 13}
                textAnchor={index === 0 ? 'start' : 'end'}
                dx={index === 0 ? -6 : 6}
              >
                {formatNumber(value)}
              </text>
              <text
                className="chart__axis-label"
                x={index === 0 ? 4 : WIDTH - 4}
                y={HEIGHT - 8}
                textAnchor={index === 0 ? 'start' : 'end'}
              >
                {formatDay(takenOn)}
              </text>
            </>
          ) : null}
        </g>
      ))}
    </svg>
  )
}
