import { CalendarClock, IdCard, Phone, Stethoscope, Wallet, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { Sex } from '../api/types'
import { useSession } from '../auth/SessionContext'
import type { ReportPerson } from '../components/ScreeningLinks'
import { formatYears, t, type TranslationKey } from '../i18n'
import { ageOn, knownAnswers } from '../questionnaire/prefill'
import { formatDate } from '../risk/trend'
import { SCREENING_ICONS } from '../screenings/icons'
import {
  ADULT,
  OLDEST,
  RULES,
  planScreenings,
  readBirthYear,
  type PlannedScreening,
} from '../screenings/rules'
import { usePageTitle } from './usePageTitle'

const HOW: Array<{ icon: LucideIcon; text: TranslationKey }> = [
  { icon: Phone, text: 'screening.how_contact' },
  { icon: IdCard, text: 'screening.how_document' },
  { icon: Wallet, text: 'screening.how_free' },
  { icon: CalendarClock, text: 'screening.how_missed' },
  { icon: Stethoscope, text: 'screening.how_registered' },
]

const SOURCES: Array<[TranslationKey, string]> = [
  ['screening.source_who', 'https://www.gov.kz/situations/331/858?lang=ru'],
  ['screening.source_procedure', 'https://www.gov.kz/situations/331/859?lang=ru'],
  ['screening.source_order', 'https://adilet.zan.kz/rus/docs/V2000021572'],
  ['screening.source_amendment', 'https://adilet.zan.kz/rus/docs/V2600039291'],
  [
    'screening.source_ministry',
    'https://www.gov.kz/memleket/entities/dsm/press/news/details/1065380?lang=ru',
  ],
]

/** The free screenings of Kazakhstan by year of birth and sex (FR-20). Nothing is stored. */
export function ScreeningsPage() {
  const location = useLocation()
  const person = location.state as ReportPerson | null
  const thisYear = new Date().getFullYear()
  const [yearText, setYearText] = useState('')
  const [left, setLeft] = useState(false)
  const [sex, setSex] = useState<Sex | null>(person?.sex ?? null)
  const known = useKnownPerson(person)
  usePageTitle(t('screening.title'))

  // What the person entered comes before what is known from the account.
  const [touched, setTouched] = useState(false)
  const shownYear = touched ? yearText : yearText || (known?.birthYear ?? '')
  const shownSex = sex ?? known?.sex ?? null
  const birthYear = readBirthYear(shownYear, thisYear)
  const invalid = birthYear === null && shownYear !== '' && (left || shownYear.length >= 4)
  const usesAccount = !touched && Boolean(known?.birthYear)

  return (
    <>
      <h1>{t('screening.title')}</h1>
      <p>{t('screening.intro')}</p>

      <div className="card screenings-form">
        <div className={`field${invalid ? ' field--invalid' : ''}`}>
          <label className="field__label" htmlFor="birth-year">
            {t('screening.birth_year')}
          </label>
          <input
            className="field__input"
            id="birth-year"
            inputMode="numeric"
            autoComplete="bday-year"
            maxLength={4}
            value={shownYear}
            onChange={(event) => {
              setTouched(true)
              setLeft(false)
              setYearText(event.target.value)
            }}
            onBlur={() => setLeft(true)}
            aria-describedby={invalid ? 'birth-year-error' : 'birth-year-hint'}
            aria-invalid={invalid ? 'true' : undefined}
          />
          {invalid ? (
            <p className="field__error" id="birth-year-error">
              {t('screening.birth_year_error', { min: thisYear - OLDEST, max: thisYear - ADULT })}
            </p>
          ) : (
            <p className="field__hint" id="birth-year-hint">
              {t(usesAccount ? 'screening.prefilled' : 'screening.birth_year_hint')}
            </p>
          )}
        </div>
        <fieldset className="choice-group">
          <legend className="choice-group__legend">{t('screening.sex')}</legend>
          <div className="choice-group__options">
            {(['female', 'male'] as const).map((option) => (
              <label className="choice" key={option}>
                <input
                  type="radio"
                  name="screening-sex"
                  value={option}
                  checked={shownSex === option}
                  onChange={() => setSex(option)}
                />
                {t(`option.sex.${option}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="sheet__note">{t('screening.not_saved')}</p>
      </div>

      <Plan birthYear={birthYear} sex={shownSex} thisYear={thisYear} />

      <section className="card section" aria-labelledby="screening-how-title">
        <h2 id="screening-how-title">{t('screening.how_title')}</h2>
        <ul className="icon-list">
          {HOW.map(({ icon: Icon, text }) => (
            <li key={text}>
              <Icon aria-hidden="true" />
              <span>{t(text)}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="note section">
        <Stethoscope aria-hidden="true" />
        <span>{t('screening.complaints')}</span>
      </p>

      <section className="section" aria-labelledby="screening-source-title">
        <h2 id="screening-source-title">{t('screening.source_title')}</h2>
        <p>
          {t('screening.source_state', {
            order: RULES.order,
            amended: formatDate(RULES.amended),
            updated: formatDate(RULES.sourceUpdated),
            checked: formatDate(RULES.checked),
          })}
        </p>
        <ul className="screenings-sources">
          {SOURCES.map(([key, url]) => (
            <li key={key}>
              <a href={url} target="_blank" rel="noreferrer">
                {t(key)}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

/**
 * The year of birth and the sex from the account. After a report the saved date of birth
 * counts only when it fits the age there: the report can be about a parent.
 */
function useKnownPerson(person: ReportPerson | null) {
  const api = useApi()
  const { session } = useSession()
  const userId = session?.user.id ?? null
  const [known, setKnown] = useState<{ birthYear: string | null; sex: Sex | null } | null>(null)

  useEffect(() => {
    if (userId === null) return
    let active = true
    // Without an answer of the service the form stays empty, as for a guest.
    Promise.allSettled([api.getProfile(), api.listAssessments()]).then(([profile, list]) => {
      if (!active || profile.status === 'rejected') return
      const birthDate = profile.value.birth_date
      const fits =
        birthDate !== null &&
        (!person || Math.abs(ageOn(birthDate, new Date(person.on)) - person.age) <= 1)
      const assessments = list.status === 'fulfilled' ? list.value : []
      setKnown({
        birthYear: fits ? birthDate.slice(0, 4) : null,
        sex: (knownAnswers(birthDate, assessments).sex as Sex | undefined) ?? null,
      })
    })
    return () => {
      active = false
    }
  }, [api, userId, person])

  return userId === null ? null : known
}

function Plan({
  birthYear,
  sex,
  thisYear,
}: {
  birthYear: number | null
  sex: Sex | null
  thisYear: number
}) {
  const plan = birthYear !== null && sex ? planScreenings(birthYear, sex, thisYear) : null
  const count = plan?.now.length ?? 0

  return (
    <>
      <p className="screenings-count" role="status">
        {plan
          ? count > 0
            ? t('screening.count', { year: thisYear, count })
            : t('screening.none_now', { year: thisYear })
          : null}
      </p>
      {plan ? (
        <>
          {count > 0 ? (
            <Cards
              id="now"
              title={t('screening.group_now', { year: thisYear })}
              items={plan.now}
            />
          ) : null}
          {plan.anyYear.length > 0 ? (
            <Cards id="any" title={t('screening.group_any')} items={plan.anyYear} />
          ) : null}
          {plan.later.length > 0 ? (
            <Later items={plan.later} />
          ) : count === 0 ? (
            <p className="notice">{t('screening.past')}</p>
          ) : null}
        </>
      ) : null}
    </>
  )
}

function Cards({ id, title, items }: { id: string; title: string; items: PlannedScreening[] }) {
  return (
    <section className="section" aria-labelledby={`screenings-${id}`}>
      <h2 id={`screenings-${id}`}>{title}</h2>
      <ul className="screenings">
        {items.map(({ screening, age, year }) => {
          const { id: name, every, to = Infinity, anyYear, conditional } = screening
          const Icon = SCREENING_ICONS[name]
          return (
            <li className="card" key={name}>
              <span className="icon-tile" aria-hidden="true">
                <Icon />
              </span>
              <h3>{t(`screening.${name}.name`)}</h3>
              <p>
                <strong>{t('screening.tests')}</strong> {t(`screening.${name}.tests`)}
              </p>
              {conditional && name === 'lung' ? (
                <p className="notice">
                  <strong>{t('screening.condition')}.</strong> {t('screening.lung.condition')}
                </p>
              ) : null}
              <p className="sheet__note">
                {t(`screening.${name}.who`)}{' '}
                {anyYear
                  ? null
                  : age + every <= to
                    ? t('screening.next', { year: year + every })
                    : t('screening.last')}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Later({ items }: { items: PlannedScreening[] }) {
  return (
    <section className="card section" aria-labelledby="screenings-later">
      <h2 id="screenings-later">{t('screening.group_later')}</h2>
      <ul className="icon-list">
        {items.map(({ screening: { id, conditional }, age, year }) => {
          const Icon = SCREENING_ICONS[id]
          return (
            <li key={id}>
              <Icon aria-hidden="true" />
              <div>
                <h3>{t(`screening.${id}.name`)}</h3>
                <p>
                  {t('screening.later_item', { year, age: formatYears(age) })}
                  {conditional ? `. ${t('screening.condition')}.` : null}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
