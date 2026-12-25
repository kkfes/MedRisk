import { ArrowLeft, ArrowRight, FlaskConical, WandSparkles } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useApi } from '../api/ApiContext'
import { BirthDate } from '../components/BirthDate'
import { QUESTION_ICONS } from '../components/icons'
import { t } from '../i18n'
import { EMPTY_DRAFT, useDraft } from '../questionnaire/draft'
import { ageOn, usePrefill } from '../questionnaire/prefill'
import {
  SECTIONS,
  STEPS,
  type ChoiceQuestion,
  type NumberQuestion,
  type Question,
} from '../questionnaire/questions'
import { validateAnswer, validateQuestionnaire } from '../questionnaire/validation'
import { describeAnswer } from '../risk/describeInput'
import { usePageTitle } from './usePageTitle'

/** Long enough to see the chosen answer before the next question opens. */
const ADVANCE_DELAY_MS = 260

/**
 * The questionnaire (FR-01).
 *
 * The 12 questions of the prototype (DIP-8), one per screen: eight are required,
 * the four measurements at the end are optional. An answer is checked when the
 * person leaves its question, and the message is linked to the field.
 */
export function QuestionnairePage() {
  const api = useApi()
  const navigate = useNavigate()

  const [{ values, step, prefilled }, setDraft] = useDraft()
  const { loading, asksBirthDate } = usePrefill()
  const [error, setError] = useState<string | null>(null)
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<{ message: string; expired: boolean } | null>(null)
  const [focusRequest, setFocusRequest] = useState<object | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const advanceTimer = useRef<number | undefined>(undefined)
  usePageTitle(t('questionnaire.title'))

  const question = STEPS[step]
  const value = values[question.id]
  const isLast = step === STEPS.length - 1
  const section = SECTIONS.find(({ questions }) => questions.includes(question))
  const Icon = QUESTION_ICONS[question.id]

  // A new question or a message about the answer moves the focus to the field;
  // a group of answers has none, so its title gets the focus. A layout effect moves it
  // together with the question; after `useEffect` the focus could be lost for a moment.
  useLayoutEffect(() => {
    if (focusRequest) {
      formRef.current?.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
    }
  }, [focusRequest])

  useEffect(() => () => window.clearTimeout(advanceTimer.current), [])

  function setValue(next: string) {
    setError(null)
    setDraft((draft) => ({
      ...draft,
      values: { ...draft.values, [question.id]: next },
      prefilled: draft.prefilled.filter((id) => id !== question.id),
    }))
  }

  function goToStep(next: number, message: string | null = null) {
    window.clearTimeout(advanceTimer.current)
    setError(message)
    setApiError(null)
    setDirection(next < step ? 'back' : 'forward')
    setDraft((draft) => ({ ...draft, step: next }))
    setFocusRequest({})
  }

  function takeBirthDate(birthDate: string | null) {
    if (birthDate) setValue(String(ageOn(birthDate, new Date())))
    goToStep(step + 1)
  }

  function chooseByPointer() {
    window.clearTimeout(advanceTimer.current)
    advanceTimer.current = window.setTimeout(() => goToStep(step + 1), ADVANCE_DELAY_MS)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) {
      return
    }

    const message = validateAnswer(question, value)
    if (message) {
      setError(message)
      setFocusRequest({})
      return
    }
    if (!isLast) {
      goToStep(step + 1)
      return
    }

    const outcome = validateQuestionnaire(values)
    if (!outcome.input) {
      const [first] = outcome.errors
      goToStep(
        STEPS.findIndex(({ id }) => id === first.id),
        first.message,
      )
      return
    }

    setSubmitting(true)
    setApiError(null)
    try {
      const result = await api.createAssessment(outcome.input)
      setDraft(EMPTY_DRAFT)
      // The service does not store the result of a guest, so the report gets it
      // with the navigation. The browser keeps it for this tab, also on a reload.
      navigate(`/report/${result.id}`, { state: { result } })
    } catch (cause) {
      const expired = cause instanceof ApiError && cause.status === 401
      setApiError({
        expired,
        message: expired
          ? t('questionnaire.session_expired')
          : cause instanceof Error
            ? cause.message
            : t('questionnaire.api_error'),
      })
      setSubmitting(false)
    }
  }

  const position = t('questionnaire.progress', { number: step + 1, total: STEPS.length })
  const skipping = !question.required && value.trim() === ''

  if (loading) {
    return (
      <div className="questionnaire">
        <h1 className="questionnaire__title">{t('questionnaire.title')}</h1>
        <p className="loading">{t('questionnaire.loading')}</p>
      </div>
    )
  }

  return (
    <div className="questionnaire">
      <h1 className="questionnaire__title">{t('questionnaire.title')}</h1>
      <div
        className="progress"
        role="progressbar"
        aria-label={t('questionnaire.progress_label')}
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={step + 1}
        aria-valuetext={position}
      >
        <span style={{ transform: `translateX(${((step + 1) / STEPS.length - 1) * 100}%)` }} />
      </div>
      <p className="questionnaire__position">
        <span>{section ? t(section.titleKey) : null}</span>
        <span>{position}</span>
      </p>

      {apiError ? (
        <p className="disclaimer-top" role="alert">
          {apiError.message}{' '}
          {apiError.expired ? (
            <Link to="/login" state={{ from: '/assessment' }}>
              {t('nav.sign_in')}
            </Link>
          ) : null}
        </p>
      ) : null}

      {section === SECTIONS[0] && prefilled.length > 0 ? (
        <div className="note questionnaire__prefilled" role="note">
          <WandSparkles aria-hidden="true" />
          <div>
            <p>
              {t('questionnaire.prefilled', {
                answers: prefilled
                  .map((id) => describeAnswer(id, values[id]))
                  .join(', '),
              })}
            </p>
            {prefilled.some((id) => id === question.id) ? null : (
              <button
                className="link-button"
                type="button"
                onClick={() => goToStep(STEPS.findIndex(({ id }) => id === prefilled[0]))}
              >
                {t('questionnaire.prefilled_change')}
              </button>
            )}
          </div>
        </div>
      ) : null}

      <form ref={formRef} noValidate onSubmit={handleSubmit} aria-busy={submitting}>
        <div className={`card question question--${direction}`} key={question.id}>
          <span className="icon-tile icon-tile--large" aria-hidden="true">
            <Icon />
          </span>
          {question.kind === 'number' ? (
            <NumberField question={question} value={value} error={error} onChange={setValue} />
          ) : (
            <ChoiceField
              question={question}
              value={value}
              error={error}
              onChange={setValue}
              onPointerChoice={chooseByPointer}
            />
          )}
          {question.required ? null : (
            <div className="question__optional">
              <p>{t('questionnaire.optional_text')}</p>
              <Link to="/labs">
                <FlaskConical aria-hidden="true" />
                {t('questionnaire.labs_link')}
              </Link>
            </div>
          )}
        </div>

        <div className="question__actions">
          {step > 0 ? (
            <button
              className="btn btn--secondary"
              type="button"
              disabled={submitting}
              onClick={() => goToStep(step - 1)}
            >
              <ArrowLeft aria-hidden="true" />
              {t('questionnaire.back')}
            </button>
          ) : null}
          <button className="btn" type="submit" disabled={submitting} aria-busy={submitting}>
            {isLast
              ? t(submitting ? 'questionnaire.submitting' : 'questionnaire.submit')
              : t(skipping ? 'questionnaire.skip' : 'questionnaire.next')}
            {isLast ? null : <ArrowRight aria-hidden="true" />}
          </button>
        </div>
      </form>

      {question.id === 'age' && asksBirthDate ? (
        <section className="card section" aria-labelledby="birth-date-title">
          <h2 id="birth-date-title">{t('birth.offer_title')}</h2>
          <p>{t('birth.text')}</p>
          <BirthDate onSaved={takeBirthDate} />
        </section>
      ) : null}
    </div>
  )
}

function questionTitle(question: Question): string {
  return t(question.titleKey ?? question.labelKey)
}

function FieldMessage({ id, message }: { id: string; message: string | null }) {
  return message ? (
    <p className="field__error" id={id}>
      {message}
    </p>
  ) : null
}

function NumberField({
  question,
  value,
  error,
  onChange,
}: {
  question: NumberQuestion
  value: string
  error: string | null
  onChange: (value: string) => void
}) {
  const hintId = `${question.id}-hint`
  const errorId = `${question.id}-error`

  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      <h2>
        <label htmlFor={question.id}>{questionTitle(question)}</label>
      </h2>
      <p className="field__hint" id={hintId}>
        {t(question.hintKey)}
      </p>
      <div className="question__number">
        <input
          className="field__input"
          id={question.id}
          name={question.id}
          type="number"
          inputMode={question.integer ? 'numeric' : 'decimal'}
          min={question.min}
          max={question.max}
          step={question.step}
          required={question.required}
          autoComplete="off"
          data-focus
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          aria-invalid={error ? 'true' : undefined}
        />
        <span aria-hidden="true">{t(question.unitKey)}</span>
      </div>
      <FieldMessage id={errorId} message={error} />
    </div>
  )
}

function ChoiceField({
  question,
  value,
  error,
  onChange,
  onPointerChoice,
}: {
  question: ChoiceQuestion
  value: string
  error: string | null
  onChange: (value: string) => void
  /** Called after a tap or a click. The arrow keys pass over answers, so they stay here. */
  onPointerChoice: () => void
}) {
  const errorId = `${question.id}-error`
  const hintId = `${question.id}-hint`
  const byPointer = useRef(false)

  return (
    <fieldset
      className="choice-group"
      aria-describedby={error ? `${hintId} ${errorId}` : hintId}
      aria-invalid={error ? 'true' : undefined}
      onPointerDown={() => {
        byPointer.current = true
      }}
      onKeyDown={(_event: KeyboardEvent) => {
        byPointer.current = false
      }}
    >
      <legend>
        <h2 tabIndex={-1} data-focus>
          {questionTitle(question)}
        </h2>
      </legend>
      <p className="field__hint" id={hintId}>
        {t('questionnaire.choice_hint')}
      </p>
      <div className="question__options">
        {question.options.map((option) => (
          <label className="choice choice--large" key={option.value}>
            <input
              id={`${question.id}-${option.value}`}
              type="radio"
              name={question.id}
              value={option.value}
              required={question.required}
              checked={value === option.value}
              onChange={() => {
                onChange(option.value)
                if (byPointer.current) onPointerChoice()
              }}
              aria-describedby={error ? errorId : undefined}
              aria-invalid={error ? 'true' : undefined}
            />
            {t(option.labelKey)}
          </label>
        ))}
      </div>
      <FieldMessage id={errorId} message={error} />
    </fieldset>
  )
}
