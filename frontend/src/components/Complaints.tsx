import { HeartHandshake, PhoneCall, Siren } from 'lucide-react'
import { useComplaints } from '../complaints/store'
import {
  NO_COMPLAINTS,
  SYMPTOMS,
  symptomsOf,
  toggleSymptom,
  urgencyOf,
} from '../complaints/symptoms'
import { t } from '../i18n'
import { Sources } from './Sources'

/**
 * Asks what bothers the person now (FR-26) and says how soon to get help, on the lab page and
 * in the report. The answer to an urgent symptom depends on nothing else on the page.
 */
export function Complaints() {
  const [complaints, setComplaints] = useComplaints()
  const { marked, fromText } = symptomsOf(complaints)

  return (
    <section className="card section complaints" aria-labelledby="complaints-title">
      <h2 id="complaints-title">{t('complaints.title')}</h2>
      <p>{t('complaints.why')}</p>
      <fieldset className="choice-group">
        <legend className="choice-group__legend">{t('complaints.question')}</legend>
        <div className="choice-group__options">
          {(['yes', 'no'] as const).map((answer) => (
            <label className="choice" key={answer}>
              <input
                type="radio"
                name="complaints"
                checked={complaints.answer === answer}
                onChange={() =>
                  setComplaints((current) =>
                    answer === 'no' ? { ...NO_COMPLAINTS, answer } : { ...current, answer },
                  )
                }
              />
              {t(`complaints.${answer}`)}
            </label>
          ))}
        </div>
      </fieldset>

      {complaints.answer === 'yes' ? (
        <>
          <fieldset className="choice-group">
            <legend className="choice-group__legend">{t('complaints.mark')}</legend>
            <div className="choice-group__options">
              {SYMPTOMS.map((symptom) => (
                <label className="choice" key={symptom.id}>
                  <input
                    type="checkbox"
                    checked={marked.includes(symptom)}
                    onChange={({ target }) =>
                      setComplaints((current) => toggleSymptom(current, symptom.id, target.checked))
                    }
                  />
                  {t(`complaints.${symptom.id}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label className="field__label" htmlFor="complaints-text">
              {t('complaints.text_label')}
            </label>
            <p className="field__hint" id="complaints-text-hint">
              {t('complaints.text_hint')}
            </p>
            <textarea
              className="field__input"
              id="complaints-text"
              aria-describedby="complaints-text-hint complaints-privacy"
              rows={3}
              maxLength={400}
              value={complaints.text}
              onChange={({ target }) =>
                setComplaints((current) => ({ ...current, text: target.value }))
              }
            />
            <p className="field__hint complaints__privacy" id="complaints-privacy">
              {t('complaints.privacy')}
            </p>
          </div>
          {fromText.length > 0 ? (
            <p className="notice" role="status">
              {t('complaints.found', {
                list: fromText.map(({ id }) => `«${t(`complaints.${id}`)}»`).join(', '),
              })}
            </p>
          ) : null}
          <ComplaintsAlert />
        </>
      ) : null}
    </section>
  )
}

/** The numbers to call for the marked symptoms, for a place that has no room for the whole advice. */
export function ComplaintCalls() {
  const [complaints] = useComplaints()
  const urgent = symptomsOf(complaints).marked.filter(({ level }) => level === 'call')
  if (urgent.length === 0) return null
  return (
    <p className="complaints__calls">
      <CallButton number="103" />
      {urgent.some(({ id }) => id === 'self_harm') ? <CallButton number="111" /> : null}
    </p>
  )
}

/** Leads to the question, as long as it has no answer. */
export function ComplaintsPrompt({ text }: { text: string }) {
  const [{ answer }] = useComplaints()
  if (answer !== null) return null
  return (
    <p className="brief__ask">
      {text} <a href="#complaints-title">{t('brief.answer')}</a>
    </p>
  )
}

/**
 * How soon to get help. In the card above it stays in sight while the symptoms are marked.
 * `repeated`: a second one on the same page, which a screen reader does not announce again.
 */
export function ComplaintsAlert({ repeated = false }: { repeated?: boolean }) {
  const [complaints] = useComplaints()
  const urgency = urgencyOf(complaints)
  const { marked } = symptomsOf(complaints)
  if (urgency === 'none') return null

  if (urgency === 'unknown') {
    return (
      <div className="notice complaints__unknown" role="status">
        <h3>{t('complaints.unknown_title')}</h3>
        <p>{t('complaints.unknown_text')}</p>
      </div>
    )
  }

  const selfHarm = marked.some(({ id }) => id === 'self_harm')
  const bodily = marked.some(({ id, level }) => level === 'call' && id !== 'self_harm')
  const sources = marked.filter(({ level }) => urgency === 'today' || level === 'call')
  return (
    <>
      <div className="complaints__alerts" role={repeated ? undefined : 'alert'}>
        {bodily || urgency === 'today' ? (
          <div className="disclaimer-top urgent">
            <Siren aria-hidden="true" />
            <div>
              <h3>{t(bodily ? 'complaints.call_title' : 'complaints.today_title')}</h3>
              {bodily ? <CallButton number="103" /> : null}
            </div>
          </div>
        ) : null}
      </div>
      {bodily || urgency === 'today' ? (
        <p>{t(bodily ? 'complaints.call_text' : 'complaints.today_text')}</p>
      ) : null}
      <div role={repeated ? undefined : 'alert'}>
        {selfHarm ? (
          <div
            className="disclaimer-top urgent complaints__self-harm"
            role="group"
            aria-label={t('complaints.self_harm_title')}
          >
            <HeartHandshake aria-hidden="true" />
            <div>
              <h3>{t('complaints.self_harm_title')}</h3>
              <p>{t('complaints.self_harm_text')}</p>
              <p className="complaints__calls">
                {bodily ? null : <CallButton number="103" />}
                <CallButton number="111" />
              </p>
            </div>
          </div>
        ) : null}
      </div>
      {bodily ? <p className="field__hint">{t('complaints.call_passed')}</p> : null}
      {urgency === 'call' ? <p className="field__hint">{t('complaints.call_abroad')}</p> : null}
      <p className="field__hint">{t('complaints.unknown_rest')}</p>
      <Sources ids={sources.flatMap((symptom) => [...symptom.sources])} />
    </>
  )
}

function CallButton({ number }: { number: '103' | '111' }) {
  return (
    <a className="btn btn--small" href={`tel:${number}`}>
      <PhoneCall aria-hidden="true" />
      {t(number === '103' ? 'complaints.call_button' : 'complaints.self_harm_button')}
    </a>
  )
}
