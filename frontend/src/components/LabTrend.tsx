import { formatNumber, t } from '../i18n'
import { unitText } from '../i18n/serverText'
import { exactPoints, type LabSeries } from '../labs/history'
import { rangeText, seriesName } from '../labs/text'
import type { ChartPoint } from '../risk/trend'
import { LineChart } from './LineChart'

/**
 * One test over time (FR-14). The green area is the normal range; every point has the
 * range of its own report, so the area has steps where the laboratory changed.
 */
export function LabTrend({ series }: { series: LabSeries }) {
  const points = exactPoints(series).map(
    ({ reportId, takenOn, value, range, status }): ChartPoint => ({
      id: reportId,
      // Noon in the time zone of the person: the sample has a day, not a time.
      at: `${takenOn}T12:00:00`,
      value,
      range,
      outside: status ? status !== 'normal' : undefined,
      note: status
        ? `${t(`labs.status_${status}`)}${range ? ` (${rangeText(range)})` : ''}`
        : undefined,
    }),
  )
  return (
    <>
      <LineChart
        label={seriesName(series)}
        points={points}
        format={(value) => `${formatNumber(value)} ${unitText(series.unit)}`.trim()}
        tone="lab"
        days
      />
      {points.some(({ range }) => range) ? (
        <p className="lab-trend__legend">
          <span aria-hidden="true" />
          {t('labs.trend_range')}
        </p>
      ) : null}
    </>
  )
}
