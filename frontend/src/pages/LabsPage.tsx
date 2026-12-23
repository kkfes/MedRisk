import { useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Sex } from '../api/types'
import { t, type TranslationKey } from '../i18n'
import { en } from '../i18n/en'
import {
  interpret,
  otherStatus,
  questionnaireAnswers,
  type Interpretation,
  type LabEntry,
  type LabStatus,
  type OtherResult,
} from '../labs/interpret'
import { parseReport } from '../labs/parse'
import { PdfError, readPdfLines } from '../labs/readPdf'
import { EMPTY_LABS, useLabs } from '../labs/store'
import { LAB_TESTS, labTest, type LabTestId, type Range } from '../labs/tests'
import { useDraft } from '../questionnaire/draft'
import { usePageTitle } from './usePageTitle'

type Row = LabEntry & Interpretation

const STATUS_SYMBOLS: Record<LabStatus, string> = { low: '▼', normal: '●', high: '▲' }
const STATUS_CLASSES: Record<LabStatus, string> = {
  low: 'risk-badge--high',
  normal: 'risk-badge--low',
  high: 'risk-badge--high',
}

const SOURCES: Array<[TranslationKey, string]> = [
  ['labs.source_abim', 'https://www.abim.org/Media/bfijryql/laboratory-reference-ranges.pdf'],
  ['labs.source_who', 'https://www.who.int/publications-detail-redirect/9789240088542'],
  ['labs.source_nhs', 'https://www.nhs.uk/conditions/high-cholesterol/cholesterol-levels/'],
  ['labs.source_ada', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183'],
  ['labs.source_rcpath', 'https://www.rcpath.org/asset/BB86B370-1545-4C5A-B5826A2C431934F5/'],
]

/**
 * The lab results page: reads a PDF in the browser, compares every value with
 * its range and says what to do about the ones outside. Nothing is sent or
 * stored; the values can be taken over into the risk questionnaire.
 */
export function LabsPage() {
  const navigate = useNavigate()
  const [labs, setLabs] = useLabs()
  const [draft, setDraft] = useDraft()
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null)
  const [reading, setReading] = useState(false)
  usePageTitle(t('labs.title'))

  const sex = labs.sex || (draft.values.sex as Sex | '')
  const rows: Row[] = labs.entries.map((entry) => ({ ...entry, ...interpret(entry, sex) }))
  const hasValues = rows.length + labs.others.length > 0
  const answers = questionnaireAnswers(labs.entries)
  const answered = Object.keys(answers)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    setReading(true)
    setMessage(null)
    try {
      const report = parseReport(await readPdfLines(file))
      const found = report.entries.length + report.others.length
      setLabs((current) => ({ ...report, sex: report.sex || current.sex }))
      setMessage({
        failed: false,
        text: found
          ? t('labs.file_done', { count: found })
          : t('labs.file_none'),
      })
    } catch (cause) {
      // The values of another file would look like the ones of this file.
      setLabs((current) => ({ ...current, entries: [], others: [], unread: [] }))
      const problem = cause instanceof PdfError ? cause.problem : 'not_pdf'
      setMessage({ failed: true, text: t(`labs.error_${problem}`) })
    } finally {
      setReading(false)
      // The same file can be chosen again.
      input.value = ''
    }
  }

  function changeEntry(testId: LabTestId, change: Partial<LabEntry>) {
    setLabs((current) => ({
      ...current,
      entries: current.entries.map((entry) =>
        entry.testId === testId ? { ...entry, ...change } : entry,
      ),
    }))
  }

  function addTest(testId: LabTestId) {
    const entry: LabEntry = { testId, value: '', unit: labTest(testId).units[0].label }
    setLabs((current) => ({
      ...current,
      entries: [...current.entries, entry],
      unread: current.unread.filter((id) => id !== testId),
    }))
  }

  function removeTest(testId: LabTestId) {
    setLabs((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.testId !== testId),
    }))
  }

  function removeOther(result: OtherResult) {
    setLabs((current) => ({
      ...current,
      others: current.others.filter((other) => other !== result),
    }))
  }

  function useInAssessment() {
    setDraft((current) => ({
      ...current,
      values: { ...current.values, ...answers, sex: current.values.sex || sex },
    }))
    navigate('/assessment')
  }

  return (
    <>
      <h1>{t('labs.title')}</h1>
      <p>{t('labs.intro')}</p>
      <p className="disclaimer" role="note">
        {t('labs.disclaimer')}
      </p>

      <div className="labs-form">
        <div className="field">
          <label className="field__label" htmlFor="labs-file">
            {t('labs.file_label')}
          </label>
          <p className="field__hint" id="labs-file-hint">
            {t('labs.privacy')}
          </p>
          <input
            className="field__input"
            id="labs-file"
            type="file"
            accept="application/pdf,.pdf"
            disabled={reading}
            onChange={handleFile}
            aria-describedby="labs-file-hint"
          />
        </div>

        <fieldset className="choice-group">
          <legend className="choice-group__legend">{t('labs.sex_label')}</legend>
          <div className="choice-group__options">
            {(['female', 'male'] as const).map((option) => (
              <label className="choice" key={option}>
                <input
                  type="radio"
                  name="labs-sex"
                  value={option}
                  checked={sex === option}
                  onChange={() => setLabs((current) => ({ ...current, sex: option }))}
                />
                {t(`option.sex.${option}`)}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div role="status">
        {reading ? <p>{t('labs.file_reading')}</p> : null}
        {message && !message.failed ? <p className="notice">{message.text}</p> : null}
      </div>
      {message?.failed ? (
        <p className="disclaimer-top" role="alert">
          {message.text}
        </p>
      ) : null}
      {labs.unread.length > 0 ? (
        <p className="notice">{t('labs.file_unread', { list: names(labs.unread) })}</p>
      ) : null}

      <Findings rows={rows} others={labs.others} />

      <section className="section" aria-labelledby="labs-table-title">
        <h2 id="labs-table-title">{t('labs.table_title')}</h2>
        {hasValues ? (
          <table className="result-table history-table labs-table">
            <caption>{t('labs.table_caption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('labs.column_test')}</th>
                <th scope="col">{t('labs.column_value')}</th>
                <th scope="col">{t('labs.column_range')}</th>
                <th scope="col">{t('labs.column_status')}</th>
                <th scope="col">
                  <span className="visually-hidden">{t('labs.column_actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <LabRow key={row.testId} row={row} onChange={changeEntry} onRemove={removeTest} />
              ))}
              {labs.others.map((result) => (
                <OtherRow
                  key={`${otherName(result)} ${result.value} ${result.unit}`}
                  result={result}
                  onRemove={removeOther}
                />
              ))}
            </tbody>
          </table>
        ) : null}
        {labs.others.length > 0 ? <p className="field__hint">{t('labs.others_note')}</p> : null}

        <div className="field labs-add">
          <label className="field__label" htmlFor="labs-add">
            {t('labs.add_label')}
          </label>
          <select
            className="field__input"
            id="labs-add"
            value=""
            onChange={(event) => addTest(event.target.value as LabTestId)}
          >
            <option value="" disabled>
              {t('labs.add_choose')}
            </option>
            {LAB_TESTS.filter(({ id }) => !rows.some((row) => row.testId === id)).map(({ id }) => (
              <option key={id} value={id}>
                {t(`labs.${id}`)}
              </option>
            ))}
          </select>
        </div>

        {hasValues ? (
          <p className="actions">
            <button className="btn btn--secondary" type="button" onClick={() => window.print()}>
              {t('labs.print')}
            </button>
            <button
              className="btn btn--secondary"
              type="button"
              onClick={() => {
                setLabs(EMPTY_LABS)
                setMessage(null)
              }}
            >
              {t('labs.clear')}
            </button>
          </p>
        ) : null}
      </section>

      {answered.length > 0 ? (
        <section className="section" aria-labelledby="labs-use-title">
          <h2 id="labs-use-title">{t('labs.use_title')}</h2>
          <p>
            {t('labs.use_text', {
              list: answered
                .map((id) => t(`question.${id}.label` as TranslationKey).toLowerCase().replace('hdl', 'HDL'))
                .join(', '),
            })}
          </p>
          {answers.fasting_glucose ? <p className="notice">{t('labs.use_glucose')}</p> : null}
          <button className="btn" type="button" onClick={useInAssessment}>
            {t('labs.use_button')}
          </button>
        </section>
      ) : null}

      <section className="section" aria-labelledby="labs-sources-title">
        <h2 id="labs-sources-title">{t('labs.sources_title')}</h2>
        <p>{t('labs.sources_text')}</p>
        <ul>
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

function names(ids: LabTestId[]): string {
  return ids.map((id) => t(`labs.${id}`)).join(', ')
}

function rangeText(range: Range | null): string {
  if (!range) return t('labs.range_needs_sex')
  const { low, high } = range
  if (low !== null && high !== null) return t('labs.range_between', { low, high })
  return low !== null ? t('labs.range_from', { low }) : t('labs.range_to', { high: high as number })
}

function otherName({ name, sample }: OtherResult): string {
  return sample === 'blood' ? name : `${name} (${t(`labs.sample_${sample}`)})`
}

/** The text of a test for one side of the range, if it has its own. */
function finding(testId: LabTestId, status: 'low' | 'high', part: '' | '_advice'): string {
  const key = `labs.${testId}.${status}${part}`
  if (key in en) return t(key as TranslationKey)
  return t(part ? 'labs.minor_advice' : `labs.${status}_minor`)
}

/** The values outside their range, the urgent ones first, with what to do. */
function Findings({ rows, others }: { rows: Row[]; others: OtherResult[] }) {
  const judged = rows.filter((row) => row.status !== null)
  const judgedOthers = others.filter((result) => otherStatus(result) !== null)
  const total = judged.length + judgedOthers.length
  if (total === 0) return null
  const outsideOthers = judgedOthers.filter((result) => otherStatus(result) !== 'normal')
  // A value in the diabetes range counts even if the laboratory calls it normal.
  const outside = judged
    .filter((row) => row.status !== 'normal' || row.diabetesRange || row.urgent)
    .sort((a, b) => Number(b.urgent) - Number(a.urgent))
  const urgent = outside.filter((row) => row.urgent)
  const count = outside.length + outsideOthers.length

  return (
    <section className="section" aria-labelledby="labs-summary-title">
      <h2 id="labs-summary-title">{t('labs.summary_title')}</h2>
      {urgent.length > 0 ? (
        <div className="disclaimer-top" role="alert">
          <h3>{t('labs.urgent_title')}</h3>
          <p>{t('labs.urgent_text', { list: names(urgent.map((row) => row.testId)) })}</p>
        </div>
      ) : null}
      <p>
        {count > 0
          ? t('labs.summary_some', { count, total })
          : t('labs.summary_none', { total })}
      </p>
      <div className="risk-grid">
        {outside.map((row) => {
          const side = row.status === 'low' ? 'low' : 'high'
          return (
            <article className="card" key={row.testId} aria-labelledby={`finding-${row.testId}`}>
              <h3 id={`finding-${row.testId}`}>{t(`labs.${row.testId}`)}</h3>
              <p>
                <StatusBadge status={row.status} />
              </p>
              <p>
                {t('labs.your_value', {
                  value: row.value,
                  unit: row.unit,
                  range: rangeText(row.range),
                })}
              </p>
              <h4>{t('labs.why')}</h4>
              <p>{finding(row.testId, side, '')}</p>
              <h4>{t('labs.advice')}</h4>
              {row.diabetesRange ? <p>{t('labs.diabetes_range')}</p> : null}
              <p>
                {row.urgent ? t('labs.urgent_advice') : finding(row.testId, side, '_advice')}
              </p>
            </article>
          )
        })}
        {outsideOthers.length > 0 ? (
          <article className="card" aria-labelledby="finding-others">
            <h3 id="finding-others">{t('labs.others_title')}</h3>
            <ul>
              {outsideOthers.map((result) => (
                <li key={`${otherName(result)} ${result.value} ${result.unit}`}>
                  {t('labs.others_item', {
                    name: otherName(result),
                    value: result.value,
                    unit: result.unit,
                    range: rangeText(result.printedRange as Range),
                  })}{' '}
                  <StatusBadge status={otherStatus(result)} />
                </li>
              ))}
            </ul>
            <p>{t('labs.others_text')}</p>
          </article>
        ) : null}
      </div>
    </section>
  )
}

function StatusBadge({ status }: { status: LabStatus | null }) {
  if (!status) return <>{t('labs.status_none')}</>
  return (
    <span className={`risk-badge ${STATUS_CLASSES[status]}`}>
      <span className="risk-badge__symbol" aria-hidden="true">
        {STATUS_SYMBOLS[status]}
      </span>
      {t(`labs.status_${status}`)}
    </span>
  )
}

function LabRow({
  row,
  onChange,
  onRemove,
}: {
  row: Row
  onChange: (testId: LabTestId, change: Partial<LabEntry>) => void
  onRemove: (testId: LabTestId) => void
}) {
  const test = t(`labs.${row.testId}`)
  const { units } = labTest(row.testId)
  return (
    <tr>
      <th scope="row">{test}</th>
      <td data-label={t('labs.column_value')}>
        <span className="labs-value">
          <input
            className="field__input"
            type="text"
            inputMode="decimal"
            value={row.value}
            onChange={(event) => onChange(row.testId, { value: event.target.value })}
            aria-label={t('labs.value_label', { test, unit: row.unit })}
          />
          {/* A printed range belongs to the printed unit. */}
          {units.length > 1 && !row.printedRange ? (
            <select
              className="field__input"
              value={row.unit}
              onChange={(event) => onChange(row.testId, { unit: event.target.value })}
              aria-label={t('labs.unit_label', { test })}
            >
              {units.map(({ label }) => (
                <option key={label}>{label}</option>
              ))}
            </select>
          ) : (
            <span>{row.unit}</span>
          )}
        </span>
      </td>
      <td data-label={t('labs.column_range')}>
        {rangeText(row.range)}
        {row.range ? (
          <span className="labs-source">
            {t(row.printedRange ? 'labs.range_printed' : 'labs.range_general')}
          </span>
        ) : null}
      </td>
      <td data-label={t('labs.column_status')}>
        <StatusBadge status={row.status} />
      </td>
      <td>
        <button
          className="link-button"
          type="button"
          onClick={() => onRemove(row.testId)}
          aria-label={t('labs.remove_label', { test })}
        >
          {t('labs.remove')}
        </button>
      </td>
    </tr>
  )
}

/** A test without its own rules, shown the way the report prints it. */
function OtherRow({
  result,
  onRemove,
}: {
  result: OtherResult
  onRemove: (result: OtherResult) => void
}) {
  const name = otherName(result)
  return (
    <tr>
      <th scope="row">{name}</th>
      <td data-label={t('labs.column_value')}>
        {result.value ? `${result.value} ${result.unit}` : t('labs.value_missing')}
      </td>
      <td data-label={t('labs.column_range')}>
        {result.printedRange ? rangeText(result.printedRange) : t('labs.range_missing')}
        {result.printedRange ? (
          <span className="labs-source">{t('labs.range_printed')}</span>
        ) : null}
      </td>
      <td data-label={t('labs.column_status')}>
        <StatusBadge status={otherStatus(result)} />
      </td>
      <td>
        <button
          className="link-button"
          type="button"
          onClick={() => onRemove(result)}
          aria-label={t('labs.remove_label', { test: name })}
        >
          {t('labs.remove')}
        </button>
      </td>
    </tr>
  )
}
