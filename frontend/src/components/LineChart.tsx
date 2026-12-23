import { useState, type PointerEvent } from 'react'
import { formatNumber, t } from '../i18n'
import { chartTicks, formatDate, formatTime, type ChartPoint } from '../risk/trend'

const WIDTH = 320
const HEIGHT = 158
const LEFT = 40
const RIGHT = 14
const TOP = 12
const BOTTOM = 28

/**
 * One value over time (FR-07): an inline SVG without a chart library.
 *
 * The points stand at their real distance in time. The value and the date of the
 * last point are written above the drawing; the pointer picks another one. The
 * page has to show the same values as a table as well (`ValuesTable`).
 */
export function LineChart({
  label,
  points,
  format,
  tone = 'brand',
  fromZero = false,
  limits = [],
  breaks = [],
}: {
  /** What is measured; the start of the text for screen readers. */
  label: string
  /** The oldest first. */
  points: ChartPoint[]
  /** The value with its unit. */
  format: (value: number) => string
  /** Picks the colour of the line: a disease or `brand`. */
  tone?: 'cvd' | 't2d' | 'ckd' | 'fld' | 'brand'
  /** Starts the scale at zero, for a share of 100 %. */
  fromZero?: boolean
  /** Horizontal dashed lines, for example the ends of a normal range. */
  limits?: number[]
  /** Moments marked with a vertical line, as ISO timestamps. */
  breaks?: string[]
}) {
  const [picked, setPicked] = useState<string | null>(null)
  if (points.length === 0) return null

  const last = points[points.length - 1]
  const shown = points.find((point) => point.id === picked) ?? last
  const readout = (
    <p className="line-chart__readout">
      <strong>{format(shown.value)}</strong> <span>{formatDate(shown.at)}</span>
    </p>
  )
  if (points.length === 1) {
    return (
      <div className="line-chart">
        {readout}
        <p className="line-chart__hint">{t('chart.one_point')}</p>
      </div>
    )
  }

  const ticks = chartTicks([...points.map((point) => point.value), ...limits], fromZero)
  const bottom = ticks[0]
  const top = ticks[ticks.length - 1]
  const start = Date.parse(points[0].at)
  const duration = Date.parse(last.at) - start || 1
  const x = (at: string) =>
    LEFT + ((Date.parse(at) - start) / duration) * (WIDTH - LEFT - RIGHT)
  const y = (value: number) =>
    TOP + (1 - (value - bottom) / (top - bottom)) * (HEIGHT - TOP - BOTTOM)
  const oneDay = formatDate(points[0].at) === formatDate(last.at)
  const axisLabel = oneDay ? formatTime : formatDate

  function pick(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    if (box.width === 0) return
    const position = ((event.clientX - box.left) / box.width) * WIDTH
    const nearest = points.reduce((best, point) =>
      Math.abs(x(point.at) - position) < Math.abs(x(best.at) - position) ? point : best,
    )
    setPicked(nearest.id)
  }

  return (
    <div className={`line-chart line-chart--${tone}`}>
      {readout}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={t('chart.label', {
          label,
          from: format(points[0].value),
          from_date: formatDate(points[0].at),
          to: format(last.value),
          to_date: formatDate(last.at),
        })}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setPicked(null)}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line className="line-chart__grid" x1={LEFT} x2={WIDTH - RIGHT} y1={y(tick)} y2={y(tick)} />
            <text className="line-chart__axis" x={LEFT - 8} y={y(tick) + 4} textAnchor="end">
              {formatNumber(tick)}
            </text>
          </g>
        ))}
        {limits.map((limit) => (
          <line
            className="line-chart__limit"
            key={limit}
            x1={LEFT}
            x2={WIDTH - RIGHT}
            y1={y(limit)}
            y2={y(limit)}
          />
        ))}
        {breaks
          .filter((at) => Date.parse(at) > start && Date.parse(at) <= start + duration)
          .map((at) => (
            <line className="line-chart__break" key={at} x1={x(at)} x2={x(at)} y1={TOP} y2={HEIGHT - BOTTOM} />
          ))}
        {picked ? (
          <line
            className="line-chart__cursor"
            x1={x(shown.at)}
            x2={x(shown.at)}
            y1={TOP}
            y2={HEIGHT - BOTTOM}
          />
        ) : null}

        <g className="line-chart__series">
          <polyline points={points.map((point) => `${x(point.at)},${y(point.value)}`).join(' ')} />
          {points.map((point) => (
            <circle
              key={point.id}
              cx={x(point.at)}
              cy={y(point.value)}
              r={point.id === shown.id ? 6 : 4}
            />
          ))}
        </g>

        <text className="line-chart__axis" x={LEFT} y={HEIGHT - 8}>
          {axisLabel(points[0].at)}
        </text>
        <text className="line-chart__axis" x={WIDTH - RIGHT} y={HEIGHT - 8} textAnchor="end">
          {axisLabel(last.at)}
        </text>
      </svg>
    </div>
  )
}
