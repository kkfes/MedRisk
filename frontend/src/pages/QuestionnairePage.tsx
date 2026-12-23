import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useApi } from '../api/ApiContext'
import { t } from '../i18n'
import { EMPTY_DRAFT, useDraft } from '../questionnaire/draft'
import {
  OPTIONAL_QUESTIONS,
  QUESTIONS,
  REQUIRED_QUESTIONS,
  STEPS,
  type ChoiceQuestion,
  type NumberQuestion,
  type Question,
  type QuestionId,
} from '../questionnaire/questions'
import {
  countAnswered,
  countAnsweredRequired,
  validateQuestionnaire,
  type FieldError,
} from '../questionnaire/validation'
import { usePageTitle } from './usePageTitle'

/**
 * The questionnaire (FR-01).
 *
 * The 12 questions of the prototype (DIP-8) in three steps: eight are required,
 * the four measurements of the last step are optional. A step is validated when
 * the user leaves it; the messages are linked to their field and the error
 * summary at the top of the step links to the invalid fields.
 */
export function QuestionnairePage() {
  const api = useApi()
  const navigate = useNavigate()

  const [{ values, step }, setDraft] = useDraft()
  const [errors, setErrors] = useState<FieldError[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<{ message: string; expired: boolean } | null>(null)
  const [focusRequest, setFocusRequest] = useState<{ target: 'step' | 'summary' } | null>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const stepTitleRef = useRef<HTMLHeadingElement>(null)
  usePageTitle(t('questionnaire.title'))

  const currentStep = STEPS[step]
  const isLastStep = step === STEPS.length - 1

  // After a failed check the focus goes to the error summary, which links to
  // every invalid field (the pattern of the GOV.UK error summary). After a
  // change of the step it goes to the title of the new one.
  useEffect(() => {
    if (focusRequest) {
      ;(focusRequest.target === 'summary' ? summaryRef : stepTitleRef).current?.focus()
    }
  }, [focusRequest])

  function setValue(id: QuestionId, value: string) {
    // A message about the old value would contradict the new one.
    setErrors((current) => current.filter((error) => error.id !== id))
    setDraft((draft) => ({ ...draft, values: { ...draft.values, [id]: value } }))
  }

  function goToStep(next: number) {
    setErrors([])
    setApiError(null)
    setDraft((draft) => ({ ...draft, step: next }))
    setFocusRequest({ target: 'step' })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) {
      return
    }

    const outcome = validateQuestionnaire(values)
    const stepErrors = outcome.errors.filter((error) =>
      currentStep.questions.some((question) => question.id === error.id),
    )
    setErrors(stepErrors)
    if (stepErrors.length > 0) {
      setFocusRequest({ target: 'summary' })
      return
    }
    if (!isLastStep || !outcome.input) {
      goToStep(Math.min(step + 1, STEPS.length - 1))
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

  return (
    <div className="questionnaire">
      <h1>{t('questionnaire.title')}</h1>

      <ol className="stepper" aria-label={t('questionnaire.steps_label')}>
        {STEPS.map((entry, index) => (
          <li
            key={entry.titleKey}
            className={index < step ? 'is-done' : undefined}
            aria-current={index === step ? 'step' : undefined}
          >
            {t(entry.titleKey)}
          </li>
        ))}
      </ol>

      {errors.length > 0 ? (
        <div
          className="disclaimer-top"
          id="error-summary"
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
          aria-labelledby="error-summary-title"
        >
          <h2 id="error-summary-title">{t('validation.summary_title')}</h2>
          <p>{t('validation.summary_intro', { count: errors.length })}</p>
          <ul>
            {errors.map(({ id, message }) => (
              <li key={id}>
                <a href={`#${fieldId(id)}`}>{message}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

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

      <form noValidate onSubmit={handleSubmit} aria-busy={submitting}>
        <h2 className="questionnaire__step-title" tabIndex={-1} ref={stepTitleRef}>
          {t(currentStep.titleKey)}
        </h2>
        <p>{t(currentStep.textKey)}</p>
        {isLastStep ? (
          <p>
            <Link to="/labs">{t('questionnaire.labs_link')}</Link>
          </p>
        ) : null}

        {currentStep.questions.map((question) => (
          <QuestionField
            key={question.id}
            question={question}
            value={values[question.id]}
            error={errors.find((error) => error.id === question.id)?.message}
            onChange={setValue}
          />
        ))}

        <p className="actions">
          <button className="btn" type="submit" disabled={submitting}>
            {!isLastStep
              ? t('questionnaire.next')
              : submitting
                ? t('questionnaire.submitting')
                : t('questionnaire.submit')}
          </button>
          {step > 0 ? (
            <button
              className="btn btn--secondary"
              type="button"
              disabled={submitting}
              onClick={() => goToStep(step - 1)}
            >
              {t('questionnaire.back')}
            </button>
          ) : null}
        </p>
      </form>

      <progress
        className="progress"
        max={QUESTIONS.length}
        value={countAnswered(values)}
        aria-label={t('questionnaire.progress_label')}
        aria-describedby="questionnaire-progress-text"
      />
      <p className="progress__label" id="questionnaire-progress-text">
        {t('questionnaire.progress_text', {
          answered: countAnswered(values),
          total: QUESTIONS.length,
          answeredRequired: countAnsweredRequired(values),
          required: REQUIRED_QUESTIONS.length,
          optional: OPTIONAL_QUESTIONS.length,
        })}
      </p>
    </div>
  )
}

/** The element an error message links to: the input or the first radio button. */
function fieldId(id: QuestionId): string {
  const question = QUESTIONS.find((entry) => entry.id === id)
  return question?.kind === 'choice' ? `${id}-${question.options[0].value}` : id
}

/** One field of the form — a number field or a group of radio buttons. */
function QuestionField({
  question,
  value,
  error,
  onChange,
}: {
  question: Question
  value: string
  error?: string
  onChange: (id: QuestionId, value: string) => void
}) {
  if (question.kind === 'number') {
    return (
      <NumberField question={question} value={value} error={error} onChange={onChange} />
    )
  }
  return <ChoiceField question={question} value={value} error={error} onChange={onChange} />
}

function NumberField({
  question,
  value,
  error,
  onChange,
}: {
  question: NumberQuestion
  value: string
  error?: string
  onChange: (id: QuestionId, value: string) => void
}) {
  const hintId = `${question.id}-hint`
  const errorId = `${question.id}-error`

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(question.id, event.target.value)
  }

  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      <label className="field__label" htmlFor={question.id}>
        {t(question.labelKey)}
        <span className="visually-hidden">
          {question.required ? t('questionnaire.required_badge') : t('questionnaire.optional_badge')}
        </span>
      </label>
      <p className="field__hint" id={hintId}>
        {t(question.hintKey)}
      </p>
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
        value={value}
        onChange={handleChange}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        aria-invalid={error ? 'true' : undefined}
      />
      {error ? (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  )
}

function ChoiceField({
  question,
  value,
  error,
  onChange,
}: {
  question: ChoiceQuestion
  value: string
  error?: string
  onChange: (id: QuestionId, value: string) => void
}) {
  const errorId = `${question.id}-error`

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(question.id, event.target.value)
  }

  return (
    <fieldset
      className="choice-group"
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? 'true' : undefined}
    >
      <legend className="choice-group__legend">{t(question.labelKey)}</legend>
      <div className="choice-group__options">
        {question.options.map((option) => {
          const optionId = `${question.id}-${option.value}`
          return (
            <label className="choice" key={option.value}>
              <input
                id={optionId}
                type="radio"
                name={question.id}
                value={option.value}
                required={question.required}
                checked={value === option.value}
                onChange={handleChange}
                aria-describedby={error ? errorId : undefined}
                aria-invalid={error ? 'true' : undefined}
              />
              {t(option.labelKey)}
            </label>
          )
        })}
      </div>
      {error ? (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
