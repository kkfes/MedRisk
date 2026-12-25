import {
  ArrowDown,
  CircleCheckBig,
  FileUp,
  ClipboardCheck,
  HeartHandshake,
  History,
  Info,
  Lightbulb,
  LockKeyhole,
  MessageCircleQuestionMark,
  Printer,
  Siren,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { LabConditions as Conditions, Sex } from '../api/types'
import { EffectList, HiddenResults, LabConditions } from '../components/LabConditions'
import { LabSave } from '../components/LabSave'
import { LabStatusBadge } from '../components/LabStatusBadge'
import { RangeBar } from '../components/RangeBar'
import { Ring } from '../components/Ring'
import { formatNumber, t, type TranslationKey } from '../i18n'
import { en } from '../i18n/en'
import { unitText } from '../i18n/serverText'
import { effectsOn, NO_CONDITIONS, type Effect } from '../labs/conditions'
import {
  interpret,
  otherStatus,
  parseValue,
  questionnaireAnswers,
  type Interpretation,
  type LabEntry,
  type OtherResult,
} from '../labs/interpret'
import { parseReport } from '../labs/parse'
import { FileError } from '../labs/readPdf'
import { readReport, releasePhotos } from '../labs/readReport'
import { EMPTY_LABS, useLabs } from '../labs/store'
import { LAB_TESTS, labTest, type LabTestId, type Range } from '../labs/tests'
import { otherName, rangeText } from '../labs/text'
import { useDraft } from '../questionnaire/draft'
import { usePageTitle } from './usePageTitle'

/** `effects`: how the conditions of the test may have changed the value. */
type Row = LabEntry & Interpretation & { effects: Effect[] }

function toRow(entry: LabEntry, sex: Sex | '', conditions: Conditions): Row {
  const result = interpret(entry, sex, conditions.fasting)
  // A value in the diabetes range is no normal one, whatever the laboratory prints.
  const status = result.diabetesRange ? 'high' : result.status
  return {
    ...entry,
    ...result,
    effects: effectsOn(entry.testId, { status, urgent: result.urgent }, conditions),
  }
}

const SOURCES: Array<[TranslationKey, string]> = [
  ['labs.source_abim', 'https://www.abim.org/Media/bfijryql/laboratory-reference-ranges.pdf'],
  ['labs.source_who', 'https://www.who.int/publications-detail-redirect/9789240088542'],
  ['labs.source_nhs', 'https://www.nhs.uk/conditions/high-cholesterol/cholesterol-levels/'],
  ['labs.source_ada', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183'],
  ['labs.source_rcpath', 'https://www.rcpath.org/asset/BB86B370-1545-4C5A-B5826A2C431934F5/'],
]

/**
 * The lab results page: reads a PDF or photos in the browser, compares every value with
 * its range and says what to do about the ones outside. The file is never sent. The
 * values are stored only when the person saves them, and can be taken over into the
 * risk questionnaire.
 */
export function LabsPage() {
  const navigate = useNavigate()
  const [labs, setLabs] = useLabs()
  const [draft, setDraft] = useDraft()
  const [error, setError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  /** In percent, only while a photo is read: that takes several seconds. */
  const [progress, setProgress] = useState<number | null>(null)
  /** Goes up with every file that gave results, also when the same file is read again. */
  const [resultsRead, setResultsRead] = useState(0)
  const resultRef = useRef<HTMLParagraphElement>(null)
  const sexRef = useRef<HTMLInputElement>(null)
  usePageTitle(t('labs.title'))

  const sex = labs.sex || (draft.values.sex as Sex | '')
  const rows: Row[] = labs.entries.map((entry) => toRow(entry, sex, labs.conditions))
  const hasValues = rows.length + labs.others.length > 0
  const { fasting } = labs.conditions
  const answers = questionnaireAnswers(labs.entries, fasting)
  const affected = rows.filter(({ effects }) => effects.length > 0)
  const answered = Object.keys(answers)
  const photos = labs.file?.photos ?? []
  const hasFileResult = labs.file !== null && labs.file.found > 0
  const needsSex = !sex && rows.some((row) => row.range === null)

  // The result stands below the form, often outside the screen: without this step a
  // person sees no change after the upload and chooses the file again.
  useEffect(() => {
    if (resultsRead > 0) showResult()
  }, [resultsRead])

  function showResult() {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    resultRef.current?.focus({ preventScroll: true })
    resultRef.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const files = [...(input.files ?? [])]
    if (files.length === 0) return
    setReading(true)
    setError(null)
    try {
      const { lines, photos } = await readReport(files, (share) => setProgress(Math.floor(share * 100)))
      releasePhotos(labs.file?.photos ?? [])
      const report = parseReport(lines, photos.length > 0)
      const found = report.entries.length + report.others.length
      setLabs((current) => ({
        ...report,
        file: { name: files.map(({ name }) => name).join(', '), found, photos },
        sex: report.sex || current.sex,
        conditions: NO_CONDITIONS,
        saved: null,
      }))
      if (found > 0) setResultsRead((count) => count + 1)
    } catch (cause) {
      // The values of another file would look like the ones of this file.
      releasePhotos(labs.file?.photos ?? [])
      setLabs((current) => ({ ...EMPTY_LABS, sex: current.sex }))
      const problem = cause instanceof FileError ? cause.problem : 'not_pdf'
      setError(t(`labs.error_${problem}`))
    } finally {
      setReading(false)
      setProgress(null)
      // The same file can be chosen again.
      input.value = ''
    }
  }

  function changeConditions(change: Partial<Conditions>) {
    setLabs((current) => ({ ...current, conditions: { ...current.conditions, ...change } }))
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
    const glucose = questionnaireAnswers(labs.entries).fasting_glucose
    setDraft((current) => {
      const values = { ...current.values, ...answers, sex: current.values.sex || sex }
      // Taken over before the person said that they had eaten.
      if (fasting === 'no' && values.fasting_glucose === glucose) values.fasting_glucose = ''
      return { ...current, values }
    })
    navigate('/assessment')
  }

  return (
    <>
      <h1>{t('labs.title')}</h1>
      <p className="lead">{t('labs.intro')}</p>
      <p className="actions labs-history-link">
        <Link className="btn btn--secondary" to="/history/labs">
          <History aria-hidden="true" />
          {t('labs.history_title')}
        </Link>
      </p>

      <div className="card labs-form">
        <div>
          <label className="field__label" htmlFor="labs-file">
            {t('labs.file_label')}
          </label>
          {/* The input lies over the whole area, so it takes a click and a dropped file. */}
          <div
            className={`dropzone${reading ? ' is-reading' : hasFileResult ? ' is-done' : ''}`}
          >
            {hasFileResult && !reading ? (
              <>
                <CircleCheckBig aria-hidden="true" />
                <span aria-hidden="true">{t('labs.file_ready', { name: labs.file?.name ?? '' })}</span>
                <span className="dropzone__again" aria-hidden="true">
                  {t('labs.file_again')}
                </span>
              </>
            ) : (
              <>
                <FileUp aria-hidden="true" />
                <span aria-hidden="true">
                  {progress !== null
                    ? t('labs.photo_reading', { percent: progress })
                    : t(reading ? 'labs.file_reading' : 'labs.file_drop')}
                </span>
              </>
            )}
            <input
              id="labs-file"
              type="file"
              accept="application/pdf,.pdf,image/*"
              multiple
              disabled={reading}
              onChange={handleFile}
              aria-describedby="labs-photo-hint labs-file-hint"
            />
          </div>
          <div role="status">
            {reading ? <p className="visually-hidden">{t('labs.file_reading')}</p> : null}
            {labs.file && !hasFileResult ? (
              <p className="notice labs-form__outcome">{t('labs.file_none')}</p>
            ) : null}
          </div>
          {error ? (
            <p className="disclaimer-top labs-form__outcome" role="alert">
              {error}
            </p>
          ) : null}
          {hasFileResult && !reading ? (
            <button
              className="btn btn--block labs-form__outcome"
              type="button"
              onClick={showResult}
            >
              {t('labs.show_result')}
              <ArrowDown aria-hidden="true" />
            </button>
          ) : null}
          <p className="field__hint labs-form__outcome" id="labs-photo-hint">
            {t('labs.photo_hint')}
          </p>
          <p className="labs-form__privacy" id="labs-file-hint">
            <LockKeyhole aria-hidden="true" />
            {t('labs.privacy')}
          </p>
        </div>

        <fieldset className="choice-group">
          <legend className="choice-group__legend">{t('labs.sex_label')}</legend>
          <div className="choice-group__options">
            {(['female', 'male'] as const).map((option, index) => (
              <label className="choice" key={option}>
                <input
                  ref={index === 0 ? sexRef : undefined}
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

      {hasFileResult ? (
        <p className="notice labs-result" ref={resultRef} tabIndex={-1}>
          <CircleCheckBig aria-hidden="true" />
          <span>{t('labs.file_done', { count: labs.file?.found ?? 0 })}</span>
        </p>
      ) : null}
      {photos.length > 0 && hasFileResult ? (
        <div className="disclaimer-top labs-photo">
          <p>{t('labs.photo_check')}</p>
          <details>
            <summary>{t('labs.photo_show')}</summary>
            {photos.map((address, index) => (
              <a href={address} target="_blank" rel="noreferrer" key={address}>
                <img src={address} alt={t('labs.photo_alt', { number: index + 1 })} />
              </a>
            ))}
          </details>
        </div>
      ) : null}
      {needsSex ? (
        <p className="notice">
          {t('labs.sex_needed')}{' '}
          <button className="link-button" type="button" onClick={() => sexRef.current?.focus()}>
            {t('labs.sex_choose')}
          </button>
        </p>
      ) : null}
      {labs.unread.length > 0 ? (
        <p className="notice">{t('labs.file_unread', { list: names(labs.unread) })}</p>
      ) : null}

      <p className="note" role="note">
        <Info aria-hidden="true" />
        <span>{t('labs.disclaimer')}</span>
      </p>

      <Findings rows={rows} others={labs.others}>
        <LabConditions
          entries={labs.entries}
          conditions={labs.conditions}
          affected={affected.map((row) => inSentence(t(`labs.${row.testId}`)))}
          hasUrgent={rows.some((row) => row.urgent)}
          onChange={changeConditions}
        />
      </Findings>

      <section className="card section" aria-labelledby="labs-table-title">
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
                  key={otherKey(result)}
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
              <Printer aria-hidden="true" />
              {t('labs.print')}
            </button>
            <button
              className="btn btn--secondary"
              type="button"
              onClick={() => {
                releasePhotos(photos)
                setLabs(EMPTY_LABS)
                setError(null)
              }}
            >
              <Trash2 aria-hidden="true" />
              {t('labs.clear')}
            </button>
          </p>
        ) : null}
      </section>

      <LabSave sex={sex} />

      {answered.length > 0 ? (
        <section className="card section card--accent" aria-labelledby="labs-use-title">
          <h2 id="labs-use-title">{t('labs.use_title')}</h2>
          <p>
            {t('labs.use_text', {
              list: answered
                .map((id) => inSentence(t(`question.${id}.label` as TranslationKey)))
                .join(', '),
            })}
          </p>
          {answers.fasting_glucose && fasting !== 'yes' ? (
            <p className="notice">{t('labs.use_glucose')}</p>
          ) : null}
          {fasting === 'no' && labs.entries.some(({ testId }) => testId === 'glucose') ? (
            <p className="notice">{t('conditions.use_not_fasting')}</p>
          ) : null}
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

/** A name inside a sentence; one that starts with an abbreviation or a symbol keeps its letters. */
function inSentence(name: string): string {
  return /^\p{Lu}[\p{Lu} -]/u.test(name) ? name : name[0].toLowerCase() + name.slice(1)
}

/** The value the way the report prints it, for example "<0.25 mg/L". */
function otherValue({ value, unit }: OtherResult): string {
  return `${formatNumber(value)} ${unitText(unit)}`.trim()
}

function otherKey(result: OtherResult): string {
  return `${otherName(result)} ${result.value} ${result.unit}`
}

/** The text of a test for one side of the range, if it has its own. */
function finding(testId: LabTestId, status: 'low' | 'high', part: '' | '_advice'): string {
  const key = `labs.${testId}.${status}${part}`
  if (key in en) return t(key as TranslationKey)
  return t(part ? 'labs.minor_advice' : `labs.${status}_minor`)
}

/** The overall result in one sentence: how much is fine and what to read next. */
function Verdict({ total, outside, others }: { total: number; outside: Row[]; others: number }) {
  const count = outside.length + others
  const urgent = outside.some((row) => row.urgent)
  const normal = total - count
  const kind = urgent
    ? 'urgent'
    : count === 0
      ? 'none'
      : count * 3 <= total
        ? 'some'
        : 'many'
  return (
    <div className={`card verdict verdict--${kind}`}>
      <Ring share={normal / total} tone={kind === 'urgent' ? 'very_high' : 'brand'}>
        <p className="verdict__count" aria-hidden="true">
          <strong>{normal}</strong>
          <span>{t('labs.count_normal')}</span>
        </p>
      </Ring>
      <div>
        <h2 id="labs-summary-title">{t(`labs.verdict_${kind}`)}</h2>
        <p className="verdict__summary">
          {count > 0
            ? t('labs.summary_some', { count, total })
            : t('labs.summary_none', { total })}
        </p>
        <p>
          {outside.length > 0
            ? t('labs.verdict_some_text', {
                list: outside.map((row) => inSentence(t(`labs.${row.testId}`))).join(', '),
              })
            : t(others > 0 ? 'labs.others_text' : 'labs.verdict_none_text')}
        </p>
      </div>
      {kind === 'none' ? <CircleCheckBig className="verdict__icon" aria-hidden="true" /> : null}
    </div>
  )
}

/**
 * The verdict and the values outside their range, the urgent ones first, with what to do.
 * The questions about the test stand between them as `children`.
 */
function Findings({
  rows,
  others,
  children,
}: {
  rows: Row[]
  others: OtherResult[]
  children: ReactNode
}) {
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
  const hidden = judged.filter((row) => !outside.includes(row) && row.effects.length > 0)
  const count = outside.length + outsideOthers.length

  return (
    <section className="section" aria-labelledby="labs-summary-title">
      {urgent.length > 0 ? (
        <div className="disclaimer-top urgent" role="alert">
          <Siren aria-hidden="true" />
          <div>
            <h3>{t('labs.urgent_title')}</h3>
            <p>{t('labs.urgent_text', { list: names(urgent.map((row) => row.testId)) })}</p>
          </div>
        </div>
      ) : null}
      <Verdict total={total} outside={outside} others={outsideOthers.length} />
      {children}
      {count > 0 ? <h2 className="findings__title">{t('labs.summary_title')}</h2> : null}
      <div className="risk-grid">
        {outside.map((row) => (
          <Finding key={row.testId} row={row} />
        ))}
        {outsideOthers.length > 0 ? (
          <article className="card finding" aria-labelledby="finding-others">
            <h3 id="finding-others">{t('labs.others_title')}</h3>
            <p className="finding__about">{t('labs.others_text')}</p>
            <ul className="finding__others">
              {outsideOthers.map((result) => (
                <OtherFinding key={otherKey(result)} result={result} />
              ))}
            </ul>
          </article>
        ) : null}
      </div>
      <HiddenResults
        results={hidden.map(({ testId, effects }) => ({ name: t(`labs.${testId}`), effects }))}
      />
    </section>
  )
}

function Finding({ row }: { row: Row }) {
  const side = row.status === 'low' ? 'low' : 'high'
  const value = parseValue(row.value)
  return (
    <article className="card finding" aria-labelledby={`finding-${row.testId}`}>
      <div className="finding__head">
        <h3 id={`finding-${row.testId}`}>{t(`labs.${row.testId}`)}</h3>
        <LabStatusBadge status={row.status} />
      </div>
      <p className="finding__about">{t(`labs.${row.testId}.about`)}</p>
      <p className="finding__value" aria-hidden="true">
        <strong>{formatNumber(row.value)}</strong> {unitText(row.unit)}
      </p>
      {value !== null && row.range ? <RangeBar value={value} range={row.range} /> : null}
      <p className="visually-hidden">
        {t('labs.your_value', {
          value: formatNumber(row.value),
          unit: unitText(row.unit),
          range: rangeText(row.range),
        })}
      </p>
      <div className="finding__text">
        <MessageCircleQuestionMark aria-hidden="true" />
        <div>
          <h4>{t('labs.why')}</h4>
          <p>{finding(row.testId, side, '')}</p>
        </div>
      </div>
      <div className="finding__text">
        {row.urgent ? <HeartHandshake aria-hidden="true" /> : <Lightbulb aria-hidden="true" />}
        <div>
          <h4>{t('labs.advice')}</h4>
          {row.diabetesRange ? <p>{t('labs.diabetes_range')}</p> : null}
          <p>{row.urgent ? t('labs.urgent_advice') : finding(row.testId, side, '_advice')}</p>
        </div>
      </div>
      {row.effects.length > 0 ? (
        <div className="finding__text finding__effects">
          <ClipboardCheck aria-hidden="true" />
          <div>
            <h4>{t('conditions.may_explain')}</h4>
            <EffectList effects={row.effects} />
            <p>{t('conditions.may_explain_note')}</p>
          </div>
        </div>
      ) : null}
    </article>
  )
}

/** A value outside the printed range, of a test that has no explanation here. */
function OtherFinding({ result }: { result: OtherResult }) {
  const range = result.printedRange as Range
  const value = parseValue(result.value.replace(/^[<>≤≥=]+/, ''))
  return (
    <li>
      <div className="finding__head">
        <h4>{otherName(result)}</h4>
        <LabStatusBadge status={otherStatus(result)} />
      </div>
      <p className="finding__about">
        {t('labs.your_value', {
          value: formatNumber(result.value),
          unit: unitText(result.unit),
          range: rangeText(range),
        })}
      </p>
      {value !== null ? <RangeBar value={value} range={range} /> : null}
    </li>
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
      <th scope="row">
        {test}
        <span className="labs-source">{t(`labs.${row.testId}.about`)}</span>
      </th>
      <td data-label={t('labs.column_value')}>
        <span className="labs-value">
          <input
            className="field__input"
            type="text"
            inputMode="decimal"
            value={row.value}
            onChange={(event) => onChange(row.testId, { value: event.target.value })}
            aria-label={t('labs.value_label', { test, unit: unitText(row.unit) })}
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
                <option key={label} value={label}>
                  {unitText(label)}
                </option>
              ))}
            </select>
          ) : (
            <span>{unitText(row.unit)}</span>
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
        <LabStatusBadge status={row.status} />
      </td>
      <td>
        <button
          className="icon-button"
          type="button"
          onClick={() => onRemove(row.testId)}
          title={t('labs.remove')}
          aria-label={t('labs.remove_label', { test })}
        >
          <Trash2 aria-hidden="true" />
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
        {result.value ? otherValue(result) : t('labs.value_missing')}
      </td>
      <td data-label={t('labs.column_range')}>
        {result.printedRange ? rangeText(result.printedRange) : t('labs.range_missing')}
        {result.printedRange ? (
          <span className="labs-source">{t('labs.range_printed')}</span>
        ) : null}
      </td>
      <td data-label={t('labs.column_status')}>
        <LabStatusBadge status={otherStatus(result)} />
      </td>
      <td>
        <button
          className="icon-button"
          type="button"
          onClick={() => onRemove(result)}
          title={t('labs.remove')}
          aria-label={t('labs.remove_label', { test: name })}
        >
          <Trash2 aria-hidden="true" />
        </button>
      </td>
    </tr>
  )
}
