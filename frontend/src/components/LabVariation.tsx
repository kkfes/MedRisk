import { Activity, Waves } from 'lucide-react'
import { t, type TranslationKey } from '../i18n'
import { exactPoints, type LabSeries } from '../labs/history'
import { formatDay } from '../labs/text'
import { lastInPregnancy, variationOf } from '../labs/variation'

const percentText = (value: number) => Number(Math.abs(value).toFixed(1))

/**
 * Says whether the last change is larger than normal fluctuation (FR-22). It judges only the
 * difference: a small change does not make a value normal, and a large one is not a diagnosis.
 */
export function LabVariation({ series }: { series: LabSeries }) {
  const variation = variationOf(series)
  if (!variation) {
    const text = lastInPregnancy(series) ? 'pregnancy.variation' : 'variation.no_data'
    return <p className="lab-variation lab-variation--none">{t(text)}</p>
  }
  const { limits, real, drift } = variation
  const percent = drift ? drift.percent : variation.percent
  if (percent === 0) return null

  const { status } = exactPoints(series).slice(-1)[0]
  const kind = drift ? 'drift' : real ? 'real' : 'chance'
  const Icon = kind === 'chance' ? Waves : Activity
  return (
    <div className={`lab-variation${kind === 'chance' ? '' : ' lab-variation--real'}`}>
      <Icon aria-hidden="true" />
      <div>
        <p>
          <strong>{t(`variation.${kind}`)}</strong>{' '}
          {t(`variation.${kind}_text`, drift ? { date: formatDay(drift.since.takenOn) } : undefined)}
        </p>
        {kind === 'chance' && status !== 'normal' ? (
          <p>{t(status ? 'variation.still_outside' : 'variation.not_judged')}</p>
        ) : null}
        <p className="lab-variation__numbers">
          {t(percent > 0 ? 'variation.numbers_up' : 'variation.numbers_down', {
            percent: percentText(percent),
            limit: percentText(percent > 0 ? limits.up : limits.down),
          })}
        </p>
      </div>
    </div>
  )
}

const SOURCES: Array<[TranslationKey, string]> = [
  ['variation.source_eflm', 'https://biologicalvariation.eu/'],
  [
    'variation.source_table',
    'https://www.bio-rad.com/sites/default/files/2025-02/biological-variation-Q-1680.pdf',
  ],
  ['variation.source_error', 'https://www.degruyterbrill.com/document/doi/10.1515/cclm-2014-1142/html'],
  ['variation.source_iron', 'https://www.degruyterbrill.com/document/doi/10.1515/cclm-2022-1091/html'],
]

/** How the verdicts of all cards are made, with their limits and sources. */
export function VariationMethod() {
  return (
    <details className="section labs-history__values">
      <summary>{t('variation.method_title')}</summary>
      <p>{t('variation.method_text')}</p>
      <p>{t('variation.method_error')}</p>
      <p>{t('variation.method_limits')}</p>
      <ul>
        {SOURCES.map(([key, url]) => (
          <li key={key}>
            <a href={url} target="_blank" rel="noreferrer">
              {t(key)}
            </a>
          </li>
        ))}
      </ul>
    </details>
  )
}
