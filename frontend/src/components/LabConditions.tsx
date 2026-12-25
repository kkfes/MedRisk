import { Info } from 'lucide-react'
import type { LabConditions as Conditions } from '../api/types'
import { t } from '../i18n'
import {
  MEDICINES,
  relevantCauses,
  type Answer,
  type Effect,
} from '../labs/conditions'
import type { LabEntry } from '../labs/interpret'

const ANSWERS: Answer[] = ['yes', 'no', 'unknown']

/** Asks how the test was taken, only about what can change one of the entered tests. */
export function LabConditions({
  entries,
  conditions,
  affected,
  hasUrgent,
  onChange,
}: {
  entries: LabEntry[]
  conditions: Conditions
  /** The names of the tests that the answers may explain. */
  affected: string[]
  /** Urgent results get no explanation, so the card cannot call everything clear. */
  hasUrgent: boolean
  onChange: (change: Partial<Conditions>) => void
}) {
  const causes = relevantCauses(entries)
  if (causes.size === 0) return null
  const medicines = MEDICINES.filter((medicine) => causes.has(medicine))
  const { fasting, ill, medicines: taken } = conditions
  // "Nothing to doubt" needs an answer to every question that is asked.
  const isClear =
    !hasUrgent &&
    (!causes.has('food') || fasting === 'yes' || fasting === 'no') &&
    (!causes.has('illness') || ill === 'yes' || ill === 'no')

  return (
    <section className="card section lab-conditions" aria-labelledby="lab-conditions-title">
      <h2 id="lab-conditions-title">{t('conditions.title')}</h2>
      <p>{t('conditions.intro')}</p>
      {causes.has('food') ? (
        <Question
          name="fasting"
          hint={t('conditions.fasting_hint')}
          answer={fasting}
          onChange={(answer) => onChange({ fasting: answer })}
        />
      ) : null}
      {causes.has('illness') ? (
        <Question name="ill" answer={ill} onChange={(answer) => onChange({ ill: answer })} />
      ) : null}
      {medicines.length > 0 ? (
        <fieldset className="choice-group" aria-describedby="lab-medicines-hint">
          <legend className="choice-group__legend">{t('conditions.medicines')}</legend>
          <p className="field__hint" id="lab-medicines-hint">
            {t('conditions.medicines_hint')}
          </p>
          <div className="choice-group__options">
            {medicines.map((medicine) => (
              <label className="choice" key={medicine}>
                <input
                  type="checkbox"
                  checked={taken.includes(medicine)}
                  onChange={(event) =>
                    onChange({
                      medicines: MEDICINES.filter((id) =>
                        id === medicine ? event.target.checked : taken.includes(id),
                      ),
                    })
                  }
                />
                {t(`conditions.medicine_${medicine}`)}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div role="status">
        {affected.length > 0 ? (
          <p className="notice">{t('conditions.affected', { list: affected.join(', ') })}</p>
        ) : isClear ? (
          <p className="notice">{t('conditions.not_affected')}</p>
        ) : null}
      </div>
    </section>
  )
}

function Question({
  name,
  hint,
  answer,
  onChange,
}: {
  name: 'fasting' | 'ill'
  hint?: string
  answer: Answer | null
  onChange: (answer: Answer) => void
}) {
  return (
    <fieldset className="choice-group" aria-describedby={hint ? `lab-${name}-hint` : undefined}>
      <legend className="choice-group__legend">{t(`conditions.${name}`)}</legend>
      {hint ? (
        <p className="field__hint" id={`lab-${name}-hint`}>
          {hint}
        </p>
      ) : null}
      <div className="choice-group__options">
        {ANSWERS.map((option) => (
          <label className="choice" key={option}>
            <input
              type="radio"
              name={`lab-${name}`}
              checked={answer === option}
              onChange={() => onChange(option)}
            />
            {t(`conditions.answer_${option}`)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** What may have changed one result, each reason with its source. */
export function EffectList({ effects }: { effects: Effect[] }) {
  return effects.map(({ key, source }) => (
    <p key={key}>
      {t(key)}{' '}
      <a className="labs-source" href={source.url} target="_blank" rel="noreferrer">
        {t('conditions.source', { name: source.name })}
      </a>
    </p>
  ))
}

export interface HiddenResult {
  name: string
  effects: Effect[]
}

/** Values within the range that the conditions may have made look better. */
export function HiddenResults({ results }: { results: HiddenResult[] }) {
  if (results.length === 0) return null
  return (
    <section className="card section lab-hidden" aria-labelledby="lab-hidden-title">
      <h2 id="lab-hidden-title">
        <Info aria-hidden="true" /> {t('conditions.hidden_title')}
      </h2>
      <p>{t('conditions.hidden_text')}</p>
      {results.map(({ name, effects }) => (
        <div key={name}>
          <h3>{name}</h3>
          <EffectList effects={effects} />
        </div>
      ))}
    </section>
  )
}
