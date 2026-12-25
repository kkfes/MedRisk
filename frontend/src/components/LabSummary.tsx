import { CircleCheckBig, Siren } from 'lucide-react'
import { useComplaints } from '../complaints/store'
import { isOnlySelfHarm, urgencyOf } from '../complaints/symptoms'
import { formatNumber, t, type TranslationKey } from '../i18n'
import { unitText } from '../i18n/serverText'
import type { LabStatus } from '../labs/interpret'
import type { LabLink } from '../labs/links'
import { PACES, type Pace } from '../labs/pace'
import { BriefRow } from './Brief'
import { ComplaintCalls, ComplaintsPrompt } from './Complaints'
import { Ring } from './Ring'

/** A value outside its range. */
export interface BriefValue {
  name: string
  value: string
  unit: string
  status: LabStatus | null
  urgent: boolean
  /** The id of the explanation further down the page. */
  target: string
}

export interface LabBrief {
  /** How many values have a verdict, and how many have none. */
  judged: number
  unjudged: number
  /** The most pressing first. */
  outside: BriefValue[]
  links: LabLink[]
  /** The names of the tests that should not wait for a routine visit. */
  pace: Record<Pace, string[]>
  /** Whether the advice about the values outside their range is not covered by `pace`. */
  hasRest: boolean
  /** Medicines that are not recommended in the pregnancy the person told about. */
  hasRiskyMedicine: boolean
  /** A pregnancy leaves values without a verdict. */
  isPregnancyUnjudged: boolean
  /** The names of the tests that the conditions of the test may have changed. */
  affected: string[]
  /** The names of normal values with a note because of a known disease. */
  noted: string[]
}

/** More values than this would make the brief result a second table. */
const SHOWN = 6

/**
 * The brief result over all values (FR-30): how much is fine, what is not, how soon to see a
 * doctor. The explanations follow further down. Whatever is urgent stands here in any case, and
 * with a complaint it never sounds as if all is well.
 */
export function LabSummary({ brief }: { brief: LabBrief }) {
  const [complaints] = useComplaints()
  const { judged, outside, links, pace, isPregnancyUnjudged } = brief
  const urgency = urgencyOf(complaints)
  const comesFirst = urgency === 'call' || urgency === 'today'
  const urgent = outside.filter((value) => value.urgent)
  const count = outside.length
  const normal = judged - count
  const kind =
    urgent.length > 0 ? 'urgent' : count === 0 ? 'none' : count * 3 <= judged ? 'some' : 'many'
  const title: TranslationKey = comesFirst
    ? 'complaints.verdict_call'
    : urgency === 'unknown' && (kind === 'none' || kind === 'some')
      ? 'complaints.verdict_unknown'
      : kind === 'none' && isPregnancyUnjudged
        ? 'pregnancy.verdict_none'
        : kind !== 'none' && (kind === 'urgent' ? urgent.length : count) === 1
          ? `labs.verdict_${kind}_one`
          : `labs.verdict_${kind}`
  const isAllWell = kind === 'none' && urgency === 'none' && !isPregnancyUnjudged
  const paces = PACES.filter((step) => pace[step].length > 0)
  const hasDoctor = paces.length > 0 || count > 0 || brief.hasRiskyMedicine
  const hasCare = brief.affected.length + brief.noted.length + brief.unjudged > 0

  return (
    <section className="section brief" aria-labelledby="labs-summary-title">
      {urgent.length > 0 ? (
        <div className="disclaimer-top urgent" role="alert">
          <Siren aria-hidden="true" />
          <div>
            <h3>{t('labs.urgent_title')}</h3>
            <p>{t(urgent.length === 1 ? 'labs.urgent_text_one' : 'labs.urgent_text')}</p>
            <ul>
              {urgent.map(({ name, value, unit, target }) => (
                <li key={target}>
                  <a href={`#${target}`}>{name}</a>: {formatNumber(value)} {unitText(unit)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
      <div className={`card verdict verdict--${comesFirst ? 'urgent' : kind}`}>
        <div className="verdict__head">
          <Ring share={normal / judged} tone={kind === 'urgent' ? 'very_high' : 'brand'}>
            <p className="verdict__count" aria-hidden="true">
              <strong>{normal}</strong>
              <span>{t('labs.count_normal')}</span>
            </p>
          </Ring>
          <div>
            <p className="brief__label">{t('brief.label')}</p>
            <h2 id="labs-summary-title">{t(title)}</h2>
            {urgency !== 'none' ? (
              <p className="verdict__complaint">
                <strong>
                  {t(
                    `complaints.verdict_${isOnlySelfHarm(complaints) ? 'self_harm' : urgency}_text`,
                  )}
                </strong>
              </p>
            ) : null}
            <ComplaintCalls />
            <p className="verdict__summary">
              {count > 0
                ? t(count === 1 ? 'labs.summary_one' : 'labs.summary_some', { count, total: judged })
                : t('labs.summary_none', { total: judged })}
            </p>
            {count > 0 || (urgency !== 'none' && links.length === 0) ? null : (
              <p>
                {t(
                  links.length > 0
                    ? 'links.verdict_none_text'
                    : isPregnancyUnjudged
                      ? 'pregnancy.verdict_none_text'
                      : 'labs.verdict_none_text',
                )}
              </p>
            )}
          </div>
          {isAllWell ? <CircleCheckBig className="verdict__icon" aria-hidden="true" /> : null}
        </div>

        {hasDoctor || links.length > 0 || hasCare ? (
          <dl className="brief__rows">
            {hasDoctor ? (
              <BriefRow title="brief.when">
                {brief.hasRiskyMedicine ? (
                  <p>
                    <strong>{t('brief.medicines')}</strong>
                  </p>
                ) : null}
                {paces.map((step) => (
                  <p key={step}>
                    <strong>{t(`brief.${step}`)}:</strong> {pace[step].join(', ')}.
                  </p>
                ))}
                {brief.hasRest ? (
                  <p>{t(paces.length > 0 ? 'brief.rest' : 'brief.no_rush')}</p>
                ) : null}
              </BriefRow>
            ) : null}
            {count > 0 ? (
              <BriefRow title="brief.outside">
                <ul className="brief__values">
                  {outside.slice(0, SHOWN).map((value, index) => (
                    <li key={`${value.name} ${index}`}>
                      <BriefLink value={value} />
                    </li>
                  ))}
                  {count > SHOWN ? (
                    <li>
                      <a href="#labs-details">{t('brief.more', { count: count - SHOWN })}</a>
                    </li>
                  ) : null}
                </ul>
              </BriefRow>
            ) : null}
            {links.length > 0 ? (
              <BriefRow title="brief.together">
                <ul>
                  {links.map(({ id }) => (
                    <li key={id}>
                      <a href={`#link-${id}`}>{t(`links.${id}.title`)}</a>
                    </li>
                  ))}
                </ul>
              </BriefRow>
            ) : null}
            {hasCare ? (
              <BriefRow title="brief.care">
                {brief.affected.length > 0 ? (
                  <p>{t('brief.affected', { list: brief.affected.join(', ') })}</p>
                ) : null}
                {brief.noted.length > 0 ? (
                  <p>{t('brief.noted', { list: brief.noted.join(', ') })}</p>
                ) : null}
                {brief.unjudged > 0 ? (
                  <p>{t('brief.unjudged', { count: brief.unjudged })}</p>
                ) : null}
              </BriefRow>
            ) : null}
          </dl>
        ) : null}
        <ComplaintsPrompt text={t('complaints.verdict_none_text')} />
      </div>
    </section>
  )
}

function BriefLink({ value: { name, value, unit, status, target } }: { value: BriefValue }) {
  return (
    <a href={`#${target}`}>
      {name}{' '}
      <strong>
        {formatNumber(value)} {unitText(unit)}
      </strong>
      {status === 'low' || status === 'high' ? (
        <>
          <span aria-hidden="true"> {status === 'low' ? '▼' : '▲'}</span>
          <span className="visually-hidden">, {t(`labs.status_${status}`)}</span>
        </>
      ) : null}
    </a>
  )
}
