import { CalendarCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AssessmentResult } from '../api/types'
import { formatYears, t } from '../i18n'
import { SCREENING_ICONS } from '../screenings/icons'
import { SCREENINGS, covers } from '../screenings/rules'

/** The person of a report, for whom the page of the screenings opens. */
export interface ReportPerson {
  sex: AssessmentResult['input']['sex']
  age: number
  /** The day of the report, on which the person had this age. */
  on: string
}

/**
 * The free screenings of Kazakhstan for the age and sex of the report (FR-20). The age does
 * not say in which year a person was born, so the years are on the page behind the link.
 */
export function ReportScreenings({ result }: { result: AssessmentResult }) {
  const { sex, age } = result.input
  const own = SCREENINGS.filter((screening) => covers(screening, { sex, age }))
  const person: ReportPerson = { sex, age, on: result.created_at }
  if (own.length === 0) return null

  return (
    <section className="card section" aria-labelledby="report-screenings-title">
      <h2 id="report-screenings-title">{t('screening.title')}</h2>
      <p>{t('screening.report_text', { age: formatYears(age) })}</p>
      <ul className="icon-list screenings-short">
        {own.map(({ id, conditional }) => {
          const Icon = SCREENING_ICONS[id]
          return (
            <li key={id}>
              <Icon aria-hidden="true" />
              <div>
                <h4>{t(`screening.${id}.name`)}</h4>
                {conditional ? <p>{t('screening.condition')}</p> : null}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="actions">
        <Link className="btn btn--secondary" to="/screenings" state={person}>
          {t('screening.report_link')}
        </Link>
      </p>
    </section>
  )
}

/** The way to the screenings from the start page and the account page. */
export function ScreeningsTeaser() {
  return (
    <section className="card section" aria-labelledby="screenings-teaser-title">
      <span className="icon-tile" aria-hidden="true">
        <CalendarCheck />
      </span>
      <h2 id="screenings-teaser-title">{t('screening.title')}</h2>
      <p>{t('screening.teaser_text')}</p>
      <Link className="btn btn--secondary" to="/screenings">
        {t('screening.teaser_link')}
      </Link>
    </section>
  )
}
