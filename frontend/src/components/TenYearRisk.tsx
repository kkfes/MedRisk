import { CalendarClock } from 'lucide-react'
import type { AssessmentInput } from '../api/types'
import { t } from '../i18n'
import { inputLabels } from '../risk/describeInput'
import { tenYearRisk } from '../risk/score2'
import { SCORE2_SOURCES } from '../sources'
import { RiskBadge, RiskRing } from './RiskLevel'
import { Sources } from './Sources'

/**
 * The risk of a heart attack or a stroke within ten years by SCORE2 (FR-32), beside our own
 * estimate for the heart. Without a number it says why and what is needed for one.
 */
export function TenYearRisk({ input }: { input: AssessmentInput }) {
  const result = tenYearRisk(input)
  if (result.status !== 'ready') {
    return (
      <article className="card risk-block" aria-labelledby="risk-ten-years">
        <div className="risk-block__head">
          <span className="icon-tile icon-tile--large" aria-hidden="true">
            <CalendarClock />
          </span>
          <div>
            <h3 id="risk-ten-years">{t('score2.title')}</h3>
            <p className="risk-block__none">{t('score2.none')}</p>
          </div>
        </div>
        <p>
          {result.status === 'missing'
            ? t('score2.missing', { list: inputLabels(result.missing) })
            : t(`score2.${result.status}`)}
        </p>
        <Sources ids={['kz_lipids', 'esc_risk_categories']} />
      </article>
    )
  }

  // As a whole number of people; below one in a hundred the sentence says so.
  const people = Math.round(result.risk * 100)
  return (
    <article className="card risk-block" aria-labelledby="risk-ten-years">
      <div className="risk-block__head">
        <RiskRing target="cvd" probability={result.risk} category={result.category} />
        <div>
          <h3 id="risk-ten-years">{t('score2.title')}</h3>
          <RiskBadge category={result.category} />
        </div>
      </div>
      <p>{people < 1 ? t('score2.people_few') : t('score2.people', { count: people })}</p>
      {result.raisedByOneValue ? <p className="notice">{t('score2.one_value')}</p> : null}
      <p>{t('score2.difference')}</p>
      <p className="notice">{t('score2.not_for')}</p>
      <p>{t('score2.method')}</p>
      <Sources ids={SCORE2_SOURCES} />
    </article>
  )
}
