import { ArrowRight, Info, RotateCcw } from 'lucide-react'
import { useEffect, useId, useState, type CSSProperties } from 'react'
import { useApi } from '../api/ApiContext'
import type { AssessmentResult, WhatIfAnswer, WhatIfChange, WhatIfResult } from '../api/types'
import { formatNumber, t, type TranslationKey } from '../i18n'
import type { QuestionId } from '../questionnaire/questions'
import { riskChanges } from '../risk/compare'
import { formatProbability, isWithheld } from '../risk/format'
import {
  PRESSURE_STEP,
  WEIGHT_STEP,
  activeChange,
  pressureRange,
  smokingOptions,
  weightRange,
  type SliderRange,
} from '../risk/whatIf'
import { Change } from './Change'
import { RiskBadge } from './RiskLevel'
import { QUESTION_ICONS, TARGET_ICONS } from './icons'

/** A moving slider sends one request when it rests for this time. */
const DELAY_MS = 120

const ERROR_KEY: TranslationKey = 'what_if.error'

/**
 * What the estimates would be with another weight, pressure or habit (FR-19). The
 * service computes both sides with its current model; the report itself stays as it is.
 */
export function WhatIf({ result }: { result: AssessmentResult }) {
  const api = useApi()
  const { input } = result
  const [picked, setPicked] = useState<WhatIfChange>({})
  const [outcome, setOutcome] = useState<{ key: string; data: WhatIfResult } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const change = activeChange(input, picked)
  const key = JSON.stringify(change)
  const changed = key !== '{}'

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      api
        .whatIf(input, JSON.parse(key) as WhatIfChange)
        .then((data) => {
          if (!active) return
          const risks = data.risks.filter(({ target }) => !isWithheld(target, input))
          setOutcome({ key, data: { ...data, risks } })
          setError(null)
        })
        .catch((cause: unknown) => {
          if (active) setError(cause instanceof Error ? cause.message : t(ERROR_KEY))
        })
    }, DELAY_MS)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [api, input, key])

  const data = outcome?.data
  const pick = (next: WhatIfChange) => setPicked((current) => ({ ...current, ...next }))
  const usedBy = (answer: WhatIfAnswer) =>
    t('what_if.used_by', {
      list: (data?.risks ?? [])
        .filter(({ uses }) => uses.includes(answer))
        .map(({ target }) => t(`risk_short.${target}`).toLowerCase())
        .join(', '),
    })
  const pressureMissesHeart = data?.risks.some(
    ({ target, uses }) => target === 'cvd' && !uses.includes('systolic_bp'),
  )

  return (
    <section className="section what-if" aria-labelledby="what-if-title">
      <h2 id="what-if-title">{t('what_if.title')}</h2>
      <p>{t('what_if.intro')}</p>

      {!data && error ? <p className="notice">{error}</p> : null}
      {!data && !error ? <p className="loading">{t('what_if.loading')}</p> : null}

      {data ? (
        <>
          <p className="note" role="note">
            <Info aria-hidden="true" />
            <span>{t('what_if.limits')}</span>
          </p>
          {data.model_version !== result.model_version ? (
            <p className="notice">
              {t('what_if.other_model', {
                old: result.model_version,
                current: data.model_version,
              })}
            </p>
          ) : null}

          <div className="card what-if__card">
            <div className="what-if__controls">
              <Slider
                question="weight"
                labelKey="question.weight.label"
                unitKey="unit.kg"
                range={weightRange(input)}
                step={WEIGHT_STEP}
                value={picked.weight_kg ?? input.weight_kg}
                reported={input.weight_kg}
                onChange={(weight_kg) => pick({ weight_kg })}
                hints={[t('what_if.weight_hint'), usedBy('weight_kg')]}
              />
              {input.systolic_bp === undefined ? (
                <p className="notice">{t('what_if.no_pressure')}</p>
              ) : (
                <Slider
                  question="systolic_bp"
                  labelKey="question.systolic_bp.label"
                  unitKey="unit.mmhg"
                  range={pressureRange(input.systolic_bp)}
                  step={PRESSURE_STEP}
                  value={picked.systolic_bp ?? input.systolic_bp}
                  reported={input.systolic_bp}
                  onChange={(systolic_bp) => pick({ systolic_bp })}
                  hints={[
                    usedBy('systolic_bp'),
                    ...(pressureMissesHeart ? [t('what_if.pressure_heart')] : []),
                  ]}
                />
              )}
              <Choice
                question="smoking"
                labelKey="input.smoking_status"
                options={smokingOptions(input.smoking_status).map((value) => ({
                  value,
                  label: t(`option.smoking.${value}`),
                }))}
                value={picked.smoking_status ?? input.smoking_status}
                onChange={(smoking_status) => pick({ smoking_status })}
                hint={usedBy('smoking_status')}
              />
              <Choice
                question="physical_activity"
                labelKey="question.physical_activity.label"
                options={(['no', 'yes'] as const).map((value) => ({
                  value,
                  label: t(`option.yesno.${value}`),
                }))}
                value={picked.physical_activity_150min ?? input.physical_activity_150min}
                onChange={(physical_activity_150min) => pick({ physical_activity_150min })}
                hint={usedBy('physical_activity_150min')}
              />
              <button
                className="btn btn--secondary"
                type="button"
                disabled={!changed}
                onClick={() => setPicked({})}
              >
                <RotateCcw aria-hidden="true" />
                {t('what_if.reset')}
              </button>
            </div>

            <div className="what-if__outcome">
              <h3>{t('what_if.results')}</h3>
              {error ? (
                <p className="notice" role="alert">
                  {error}
                </p>
              ) : (
                <Estimates data={data} busy={outcome.key !== key} />
              )}
            </div>
          </div>

          <p className="sheet__note">
            {t('what_if.unmoved')} {t('what_if.doctor')}
          </p>
          <p className="visually-hidden" role="status">
            {changed && !error && outcome.key === key
              ? t('what_if.status', {
                  list: data.risks
                    .map(
                      ({ target, after }) =>
                        `${t(`risk_short.${target}`)}: ${formatProbability(after.probability)}`,
                    )
                    .join(', '),
                })
              : ''}
          </p>
        </>
      ) : null}
    </section>
  )
}

/** Every estimate before and after, with a mark on the bar where it was. */
function Estimates({ data, busy }: { data: WhatIfResult; busy: boolean }) {
  const changes = riskChanges(
    { risks: data.risks.map(({ before }) => before) },
    { risks: data.risks.map(({ after }) => after) },
  )
  return (
    <ul className="what-if__risks" aria-busy={busy}>
      {changes.map(({ target, before, after, difference }) => {
        if (!before || !after) return null
        const Icon = TARGET_ICONS[target]
        return (
          <li key={target}>
            <h4>
              <Icon className={`ring__icon--${target}`} aria-hidden="true" />
              {t(`risk_short.${target}`)}
            </h4>
            <p className="what-if__numbers">
              <span className="visually-hidden">{t('compare.before')}: </span>
              <span className="what-if__before">{formatNumber(before.percent)} %</span>
              <ArrowRight aria-hidden="true" />
              <span className="visually-hidden">{t('compare.after')}: </span>
              <strong>{formatNumber(after.percent)} %</strong>
            </p>
            <div
              className={`what-if__bar what-if__bar--${after.category}`}
              style={
                { '--before': `${before.percent}%`, '--after': `${after.percent}%` } as CSSProperties
              }
              aria-hidden="true"
            />
            <p className="what-if__verdict">
              <RiskBadge category={after.category} />
              <Change points={difference ?? 0} />
            </p>
          </li>
        )
      })}
    </ul>
  )
}

function Slider({
  question,
  labelKey,
  unitKey,
  range,
  step,
  value,
  reported,
  onChange,
  hints,
}: {
  question: QuestionId
  labelKey: TranslationKey
  unitKey: TranslationKey
  range: SliderRange
  step: number
  value: number
  reported: number
  onChange: (value: number) => void
  hints: string[]
}) {
  const id = useId()
  const Icon = QUESTION_ICONS[question]
  const withUnit = (number: number) => `${formatNumber(number)} ${t(unitKey)}`
  return (
    <div className="what-if__control">
      <div className="what-if__label">
        <label className="field__label" htmlFor={id}>
          <Icon aria-hidden="true" />
          {t(labelKey)}
        </label>
        <output htmlFor={id}>{withUnit(value)}</output>
      </div>
      <input
        className="what-if__slider"
        id={id}
        type="range"
        min={range.min}
        max={range.max}
        step={step}
        value={value}
        style={
          { '--filled': `${((value - range.min) / (range.max - range.min)) * 100}%` } as CSSProperties
        }
        aria-valuetext={withUnit(value)}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <p className="field__hint" id={`${id}-hint`}>
        <span className="what-if__reported">
          {t('what_if.reported', { value: withUnit(reported) })}
        </span>{' '}
        {hints.join(' ')}
      </p>
    </div>
  )
}

function Choice<Value extends string>({
  question,
  labelKey,
  options,
  value,
  onChange,
  hint,
}: {
  question: QuestionId
  labelKey: TranslationKey
  options: Array<{ value: Value; label: string }>
  value: Value
  onChange: (value: Value) => void
  hint: string
}) {
  const id = useId()
  const Icon = QUESTION_ICONS[question]
  return (
    <fieldset className="choice-group what-if__control" aria-describedby={`${id}-hint`}>
      <legend className="choice-group__legend">
        <Icon aria-hidden="true" />
        {t(labelKey)}
      </legend>
      <div className="choice-group__options">
        {options.map((option) => (
          <label className="choice" key={option.value}>
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      <p className="field__hint" id={`${id}-hint`}>
        {hint}
      </p>
    </fieldset>
  )
}
