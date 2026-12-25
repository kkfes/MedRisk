import { FlaskConical, Send, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Sex } from '../api/types'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { formatNumber, t, useLocale } from '../i18n'
import { unitText } from '../i18n/serverText'
import { parseValue } from '../labs/interpret'
import { EARLIEST_DATE, today } from '../labs/takenOn'
import { labTest, type LabTestId } from '../labs/tests'
import { rangeText } from '../labs/text'
import {
  EXAMPLES,
  isPlausible,
  ownRange,
  sendBundle,
  TEST_IDS,
  toBundle,
  type Answer,
  type LabBundle,
} from './fhir'

/** The same day some months ago, or the last day of a shorter month. */
function monthsAgo(months: number): string {
  const [year, month, day] = today().split('-').map(Number)
  const last = new Date(Date.UTC(year, month - months, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1 - months, Math.min(day, last))).toISOString().slice(0, 10)
}

/**
 * The page of the test laboratory (FR-31): another site with another address, which sends
 * made-up results to MedRisk the way a real laboratory would.
 */
export function TestLabPage() {
  useLocale()
  const [code, setCode] = useState('')
  const [sex, setSex] = useState<Sex | ''>('')
  const [takenOn, setTakenOn] = useState(today)
  const [rows, setRows] = useState<Array<{ testId: LabTestId; value: string }>>([])
  const [problem, setProblem] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [sent, setSent] = useState<LabBundle | null>(null)

  function change(action: () => void) {
    setProblem(null)
    setAnswer(null)
    action()
  }

  function fillIn({ monthsAgo: months, values }: (typeof EXAMPLES)[number]) {
    change(() => {
      setTakenOn(monthsAgo(months))
      setRows(
        TEST_IDS.flatMap((testId) =>
          values[testId] === undefined ? [] : [{ testId, value: formatNumber(values[testId]) }],
        ),
      )
    })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setAnswer(null)
    const digits = code.replace(/\D/g, '')
    const wrong = rows.find(({ testId, value }) => {
      const number = parseValue(value)
      return number === null || !isPlausible(testId, number)
    })
    if (digits.length !== 8) return setProblem(t('test_lab.code_error'))
    if (!sex) return setProblem(t('test_lab.sex_error'))
    if (rows.length === 0) return setProblem(t('test_lab.values_error'))
    if (wrong) return setProblem(t('test_lab.value_error', { name: t(`labs.${wrong.testId}`) }))
    setProblem(null)

    const values = rows.map(({ testId, value }) => ({ testId, value: parseValue(value) as number }))
    const newId = () => crypto.randomUUID()
    const bundle = toBundle({ code: digits, sex, takenOn, values }, `TL-${newId()}`, newId)
    setSending(true)
    setAnswer(await sendBundle(bundle))
    setSent(bundle)
    setSending(false)
  }

  const isSent = answer?.kind === 'sent' || answer?.kind === 'sent_before'
  return (
    <div className="test-lab">
      <header className="test-lab__header">
        <p>
          <FlaskConical aria-hidden="true" />
          {t('test_lab.title')}
        </p>
        <LanguageSwitch />
      </header>
      <main>
        <h1 className="visually-hidden">{t('test_lab.title')}</h1>
        <p className="notice">{t('test_lab.notice')}</p>
        <form className="card" onSubmit={handleSubmit} noValidate>
          <div className="test-lab__patient">
            <div className="field">
              <label className="field__label" htmlFor="code">
                {t('test_lab.code')}
              </label>
              <input
                className="field__input test-lab__code"
                id="code"
                inputMode="numeric"
                autoComplete="off"
                maxLength={9}
                value={code}
                onChange={({ target }) => change(() => setCode(target.value))}
                aria-describedby="code-hint"
              />
              <p className="field__hint" id="code-hint">
                {t('test_lab.code_hint')}
              </p>
            </div>
            <fieldset className="choice-group">
              <legend className="choice-group__legend">{t('test_lab.sex')}</legend>
              <div className="choice-group__options">
                {(['female', 'male'] as const).map((option) => (
                  <label className="choice" key={option}>
                    <input
                      type="radio"
                      name="sex"
                      checked={sex === option}
                      onChange={() => change(() => setSex(option))}
                    />
                    {t(`option.sex.${option}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="field">
              <label className="field__label" htmlFor="date">
                {t('test_lab.date')}
              </label>
              <input
                className="field__input"
                id="date"
                type="date"
                min={EARLIEST_DATE}
                max={today()}
                required
                value={takenOn}
                // An emptied field would send no date.
                onChange={({ target }) => change(() => setTakenOn(target.value || today()))}
              />
            </div>
          </div>

          <h2>{t('test_lab.values')}</h2>
          <div className="test-lab__examples" role="group" aria-label={t('test_lab.examples')}>
            <span>{t('test_lab.examples')}</span>
            {EXAMPLES.map((example) => (
              <button
                className="btn btn--secondary btn--small"
                type="button"
                key={example.id}
                onClick={() => fillIn(example)}
              >
                {t(`test_lab.example_${example.id}`)}
              </button>
            ))}
          </div>

          {rows.length === 0 ? (
            <p className="field__hint">{t('test_lab.values_empty')}</p>
          ) : (
            <table className="test-lab__table">
              <thead>
                <tr>
                  <th scope="col">{t('test_lab.column_test')}</th>
                  <th scope="col">{t('test_lab.column_value')}</th>
                  <th scope="col">{t('test_lab.column_range')}</th>
                  <td />
                </tr>
              </thead>
              <tbody>
                {rows.map(({ testId, value }) => {
                  const name = t(`labs.${testId}`)
                  return (
                    <tr key={testId}>
                      <th scope="row">{name}</th>
                      <td>
                        <input
                          className="field__input"
                          inputMode="decimal"
                          autoComplete="off"
                          aria-label={name}
                          value={value}
                          onChange={({ target }) =>
                            change(() =>
                              setRows(
                                rows.map((row) =>
                                  row.testId === testId ? { testId, value: target.value } : row,
                                ),
                              ),
                            )
                          }
                        />{' '}
                        {unitText(labTest(testId).units[0].label)}
                      </td>
                      <td>{rangeText(ownRange(testId, sex))}</td>
                      <td>
                        <button
                          className="icon-button"
                          type="button"
                          aria-label={t('test_lab.remove', { name })}
                          onClick={() =>
                            change(() => setRows(rows.filter((row) => row.testId !== testId)))
                          }
                        >
                          <X aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}

          <div className="field">
            <label className="field__label" htmlFor="add">
              {t('test_lab.add')}
            </label>
            <select
              className="field__input"
              id="add"
              value=""
              onChange={({ target }) =>
                change(() => setRows([...rows, { testId: target.value as LabTestId, value: '' }]))
              }
            >
              <option value="" disabled>
                {t('labs.add_choose')}
              </option>
              {TEST_IDS.filter((id) => rows.every(({ testId }) => testId !== id)).map((id) => (
                <option key={id} value={id}>
                  {t(`labs.${id}`)}
                </option>
              ))}
            </select>
          </div>

          <div aria-live="polite">
            {problem ? <p className="disclaimer-top">{problem}</p> : null}
            {answer ? (
              <p className={isSent ? 'test-lab__sent' : 'disclaimer-top'}>
                {t(
                  `test_lab.${answer.kind}`,
                  answer.kind === 'error_refused' ? { reason: answer.reason } : undefined,
                )}
              </p>
            ) : null}
          </div>
          <button className="btn btn--large btn--block" type="submit" disabled={sending}>
            <Send aria-hidden="true" />
            {t(sending ? 'test_lab.sending' : 'test_lab.send')}
          </button>
        </form>

        {sent ? (
          <details className="card">
            <summary>{t('test_lab.message')}</summary>
            <pre>{JSON.stringify(sent, null, 2)}</pre>
          </details>
        ) : null}
      </main>
    </div>
  )
}
