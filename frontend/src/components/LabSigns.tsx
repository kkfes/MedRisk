import { CircleCheck, Info, Stethoscope } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { LabReport } from '../api/types'
import { formatNumber, t } from '../i18n'
import { unitText } from '../i18n/serverText'
import { hasMixedSex, isPregnant } from '../labs/history'
import {
  findSigns,
  SIGN_SOURCES,
  SOURCES_OF,
  type LabSign,
  type LabSigns as Signs,
  type SignValue,
} from '../labs/signs'
import { formatDay } from '../labs/text'

/** The names of the documents stay in their own language, so that they can be found. */
const SOURCE_NAMES: Record<keyof typeof SIGN_SOURCES, string> = {
  kdigo: 'KDIGO 2024, Chronic Kidney Disease',
  kz_kidneys: 'Клинический протокол МЗ РК № 195 (2023), Хроническая болезнь почек у взрослых',
  ada: 'American Diabetes Association, Standards of Care 2026',
  kz_diabetes: 'Клинический протокол МЗ РК № 158 (2022), Сахарный диабет 2 типа',
  aha_cholesterol: 'AHA/ACC 2018, Blood Cholesterol',
  nice_cholesterol: 'NICE CG71, Familial hypercholesterolaemia',
  nice_thyroid: 'NICE NG145, Thyroid disease',
  bsg_liver: 'British Society of Gastroenterology 2018, Abnormal liver blood tests',
  bsg_iron: 'British Society of Gastroenterology 2021, Iron deficiency anaemia',
}

/** The signs in the reports; `null` until the date of birth is loaded. */
function useSigns(reports: LabReport[]): Signs | null {
  const api = useApi()
  const [birthDate, setBirthDate] = useState<string | null | undefined>(undefined)
  const [failed, setFailed] = useState(false)
  const enough = reports.length > 1

  useEffect(() => {
    if (!enough) return
    let active = true
    api
      .getProfile()
      .then((profile) => {
        if (active) setBirthDate(profile.birth_date)
      })
      .catch(() => {
        // Everything but the filtration rate can be compared without the age.
        if (!active) return
        setBirthDate(null)
        setFailed(true)
      })
    return () => {
      active = false
    }
  }, [api, enough])

  if (!enough || birthDate === undefined) return null
  const found = findSigns(reports, birthDate)
  // The date may well be saved: do not ask for it.
  return failed && found.missing === 'birth_date' ? { ...found, missing: null } : found
}

/** Lasting changes that can be a sign of a chronic disease, a reason to see a doctor (FR-20). */
export function LabSigns({ reports }: { reports: LabReport[] }) {
  const found = useSigns(reports)
  if (!found) return null
  const { signs, compared, missing } = found
  const topics = compared.map((topic) => t(`signs.topic_${topic}`)).join(', ')
  return (
    <section className="section signs" aria-labelledby="signs-title">
      <h2 id="signs-title">{t('signs.title')}</h2>
      {hasMixedSex(reports) ? (
        <p className="notice">{t('signs.mixed')}</p>
      ) : (
        <>
          <p>{t('signs.intro')}</p>
          {signs.length > 0 ? (
            <>
              <div className="risk-grid labs-history__cards">
                {signs.map((sign) => (
                  <SignCard key={sign.id} sign={sign} />
                ))}
              </div>
              <p className="note signs__note">
                <Stethoscope aria-hidden="true" />
                <span>{t('signs.known')}</span>
              </p>
            </>
          ) : (
            <p className="note signs__note">
              {compared.length > 0 ? <CircleCheck aria-hidden="true" /> : <Info aria-hidden="true" />}
              <span>{t(compared.length > 0 ? 'signs.none' : 'signs.nothing_compared')}</span>
            </p>
          )}
          {missing ? (
            <p className="notice signs__note">
              {t(`signs.need_${missing}`)}{' '}
              {missing === 'birth_date' ? (
                <Link to="/account">{t('signs.need_birth_date_link')}</Link>
              ) : null}
            </p>
          ) : null}
          {reports.some(isPregnant) ? <p className="notice signs__note">{t('pregnancy.signs')}</p> : null}
          {topics ? <p className="field__hint">{t('signs.compared', { list: topics })}</p> : null}
        </>
      )}
    </section>
  )
}

/** One line on the account page; without a sign it stays away. */
export function LabSignsHint({ reports }: { reports: LabReport[] }) {
  const count = useSigns(reports)?.signs.length ?? 0
  if (count === 0) return null
  return (
    <p className="note signs__note">
      <Stethoscope aria-hidden="true" />
      <span>
        {t('signs.account_some', { count })} <Link to="/history/labs">{t('signs.account_link')}</Link>
      </span>
    </p>
  )
}

/** More values than this make the card a table; the charts below show all of them. */
const SHOWN = 4

/** The first value shows how long the change lasts, the last ones where it goes. */
function shorten(values: SignValue[]): SignValue[] {
  return values.length > SHOWN ? [values[0], ...values.slice(1 - SHOWN)] : values
}

function SignCard({ sign: { id, values, urgent } }: { sign: LabSign }) {
  const titleId = `sign-${id}`
  // A row for every test, and for a calculated and a printed filtration rate.
  const names = [...new Set(values.map(valueName))]
  return (
    <article className="card finding" aria-labelledby={titleId}>
      <h3 id={titleId}>{t(`signs.${id}.title`)}</h3>
      {names.map((name) => (
        <div className="signs__test" key={name}>
          <p>{name}</p>
          <ul>
            {shorten(values.filter((value) => valueName(value) === name)).map((value) => (
              <li key={value.takenOn}>
                <span>{formatDay(value.takenOn)}</span>
                <strong>{valueText(value)}</strong>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {urgent ? <p className="disclaimer-top">{t('labs.urgent_advice')}</p> : null}
      <h4>{t('labs.why')}</h4>
      <p>{t(`signs.${id}.text`)}</p>
      <h4>{t('labs.advice')}</h4>
      <p>{t(`signs.${id}.advice`)}</p>
      <details className="labs-history__values">
        <summary>{t('signs.sources')}</summary>
        <ul>
          {SOURCES_OF[id].map((source) => (
            <li key={source}>
              <a href={SIGN_SOURCES[source]} target="_blank" rel="noreferrer">
                {SOURCE_NAMES[source]}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </article>
  )
}

function valueName({ test, calculated }: SignValue): string {
  if (test !== 'egfr') return t(`labs.${test}`)
  return calculated ? `${t('signs.egfr')}, ${t('signs.calculated')}` : t('signs.egfr')
}

function valueText({ value, unit, bound }: SignValue): string {
  return `${bound ?? ''}${formatNumber(value)} ${unitText(unit)}`
}
