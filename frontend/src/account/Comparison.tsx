import { ArrowRight, TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useApi } from '../api/ApiContext'
import type { AssessmentResult, AssessmentSummary } from '../api/types'
import { Change } from '../components/Change'
import { QUESTION_ICONS, TARGET_ICONS, factorIcon } from '../components/icons'
import { RiskBadge } from '../components/RiskLevel'
import { formatNumber, t } from '../i18n'
import { serverText } from '../i18n/serverText'
import { answerChanges, driversOf, riskChanges, type RiskChange } from '../risk/compare'
import { riskTargetTitle, shareOfLargest, withoutWithheld } from '../risk/format'
import { formatDateTime } from '../risk/trend'

const SHOWN_DRIVERS = 3

type Loaded = { key: string } & ({ pair: [AssessmentResult, AssessmentResult] } | { error: string })

/** Two assessments side by side: the estimates, the answers and what moved them. */
export function Comparison({ assessments }: { assessments: AssessmentSummary[] }) {
  const api = useApi()
  const [first, setFirst] = useState(assessments[1].id)
  const [second, setSecond] = useState(assessments[0].id)
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  // The list is newest first. The older record is always "before", whatever was picked where.
  const [after, before] = assessments.filter(({ id }) => id === first || id === second)
  const key = `${before.id} ${after.id}`

  useEffect(() => {
    let active = true
    Promise.all([api.getAssessment(before.id), api.getAssessment(after.id)])
      .then((pair) => {
        if (active) setLoaded({ key, pair: [withoutWithheld(pair[0]), withoutWithheld(pair[1])] })
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoaded({ key, error: cause instanceof Error ? cause.message : t('history.load_error') })
        }
      })
    return () => {
      active = false
    }
  }, [api, before.id, after.id, key])

  const current = loaded?.key === key ? loaded : null

  return (
    <section className="card section" aria-labelledby="compare-title">
      <h2 id="compare-title">{t('compare.title')}</h2>
      <p>{t('compare.intro')}</p>
      <div className="compare__pick">
        <Pick label={t('compare.first')} value={first} other={second} onChange={setFirst} assessments={assessments} />
        <Pick label={t('compare.second')} value={second} other={first} onChange={setSecond} assessments={assessments} />
      </div>

      {before.model_version !== after.model_version ? (
        <p className="notice">{t('compare.other_model')}</p>
      ) : null}

      <table className="result-table compare__table">
        <caption>
          {t('compare.caption', {
            before: formatDateTime(before.created_at),
            after: formatDateTime(after.created_at),
          })}
        </caption>
        <thead>
          <tr>
            <th scope="col">{t('compare.disease')}</th>
            <th scope="col">{t('compare.before')}</th>
            <th scope="col">{t('compare.after')}</th>
            <th scope="col">{t('compare.difference')}</th>
          </tr>
        </thead>
        <tbody>
          {riskChanges(before, after).map((entry) => {
            const Icon = TARGET_ICONS[entry.target]
            return (
              <tr key={entry.target}>
                <th scope="row">
                  <Icon className={`ring__icon--${entry.target}`} aria-hidden="true" />
                  {riskTargetTitle(entry.target)}
                </th>
                <td data-label={t('compare.before')}>
                  <EstimateCell estimate={entry.before} />
                </td>
                <td data-label={t('compare.after')}>
                  <EstimateCell estimate={entry.after} />
                </td>
                <td>
                  {entry.difference === null ? (
                    <span className="change">{t('compare.not_comparable')}</span>
                  ) : (
                    <Change points={entry.difference} />
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <Answers before={before} after={after} />

      {current === null ? <p className="loading">{t('report.loading')}</p> : null}
      {current && 'error' in current ? (
        <p className="disclaimer-top" role="alert">
          {current.error}
        </p>
      ) : null}
      {current && 'pair' in current ? <DriversOf pair={current.pair} /> : null}

      <p className="sheet__note">{t('compare.note')}</p>
    </section>
  )
}

function Pick({
  label,
  value,
  other,
  onChange,
  assessments,
}: {
  label: string
  value: string
  other: string
  onChange: (id: string) => void
  assessments: AssessmentSummary[]
}) {
  const id = useId()
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <select
        className="field__input"
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {assessments.map((entry) => (
          <option key={entry.id} value={entry.id} disabled={entry.id === other}>
            {formatDateTime(entry.created_at)}
          </option>
        ))}
      </select>
    </div>
  )
}

function EstimateCell({ estimate }: { estimate: RiskChange['before'] }) {
  if (!estimate) return <span className="history__missing">—</span>
  return (
    <>
      <span className="history__probability">{formatNumber(estimate.percent)} %</span>{' '}
      <RiskBadge category={estimate.category} />
    </>
  )
}

/** The answers that differ between the two records. */
function Answers({ before, after }: { before: AssessmentSummary; after: AssessmentSummary }) {
  const changes = answerChanges(before.input, after.input)
  return (
    <>
      <h3 className="compare__heading">{t('compare.answers_title')}</h3>
      {changes.length === 0 ? (
        <p>{t('compare.answers_same')}</p>
      ) : (
        <dl className="entered">
          {changes.map(({ id, label, before: from, after: to }) => {
            const Icon = QUESTION_ICONS[id]
            return (
              <div key={id}>
                <dt>
                  <Icon aria-hidden="true" />
                  {label}
                </dt>
                <dd className="compare__answer">
                  <span className="visually-hidden">{t('compare.before')}: </span>
                  <span className="compare__old">{from}</span>
                  <ArrowRight aria-hidden="true" />
                  <span className="visually-hidden">{t('compare.after')}: </span>
                  <span>{to}</span>
                </dd>
              </div>
            )
          })}
        </dl>
      )}
    </>
  )
}

/** Which answers moved each estimate. Shown within one model version only. */
function DriversOf({ pair: [before, after] }: { pair: [AssessmentResult, AssessmentResult] }) {
  const moved = riskChanges(before, after).flatMap(({ target }) => {
    const found = driversOf(before, after, target)
    return found && (found.drivers.length > 0 || found.unmatched.length > 0)
      ? [{ target, ...found }]
      : []
  })
  if (moved.length === 0) return null

  return (
    <>
      <h3 className="compare__heading">{t('compare.drivers_title')}</h3>
      <div className="compare__drivers">
        {moved.map(({ target, drivers, unmatched }) => {
          const largest = Math.abs(drivers[0]?.difference ?? 0)
          return (
            <div key={target}>
              <h4>{riskTargetTitle(target)}</h4>
              <ul className="factors">
                {drivers.slice(0, SHOWN_DRIVERS).map(({ name, difference }) => {
                  const Icon = factorIcon(name)
                  const up = difference > 0
                  const Direction = up ? TrendingUp : TrendingDown
                  const share = shareOfLargest(Math.abs(difference), largest)
                  return (
                    <li className="factor" key={name}>
                      <Icon className="factor__icon" aria-hidden="true" />
                      <div>
                        <p className="factor__name">{serverText(name)}</p>
                        <p className={`factor__direction ${up ? 'is-up' : 'is-down'}`}>
                          <Direction aria-hidden="true" />
                          {t(up ? 'compare.raised' : 'compare.lowered')}
                          <span className="visually-hidden">
                            , {t('compare.driver_share', { share })}
                          </span>
                        </p>
                        <div className="factor__bar" aria-hidden="true">
                          <span className={up ? 'is-up' : 'is-down'} style={{ width: `${share}%` }} />
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
              {unmatched.length > 0 ? (
                <p className="sheet__note">
                  {t('compare.unmatched', {
                    list: unmatched.map((name) => serverText(name)).join(', '),
                  })}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>
    </>
  )
}
