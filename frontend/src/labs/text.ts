import { getLocale, t } from '../i18n'
import type { LabSeries } from './history'
import type { OtherResult } from './interpret'
import type { Range } from './tests'

/** The day of a sample. It has no time, so no time zone may move it to another day. */
export function formatDay(date: string): string {
  return getLocale() === 'en' ? date : date.split('-').reverse().join('.')
}

export function rangeText(range: Range | null): string {
  if (!range) return t('labs.range_needs_sex')
  const { low, high } = range
  if (low !== null && high !== null) return t('labs.range_between', { low, high })
  return low !== null ? t('labs.range_from', { low }) : t('labs.range_to', { high: high as number })
}

export function otherName({ name, sample }: Pick<OtherResult, 'name' | 'sample'>): string {
  return sample === 'blood' ? name : `${name} (${t(`labs.sample_${sample}`)})`
}

export function seriesName(series: LabSeries): string {
  return series.testId ? t(`labs.${series.testId}`) : otherName(series)
}
