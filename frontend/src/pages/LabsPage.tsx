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
  Phone,
  Printer,
  Stethoscope,
  Trash2,
} from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { LabConditions as Conditions, Sex } from '../api/types'
import { Complaints } from '../components/Complaints'
import { EffectList, HiddenResults, LabConditions } from '../components/LabConditions'
import { LabArrival } from '../components/LabArrival'
import { LabKnown, NormalNotes, PregnancyUnjudged } from '../components/LabKnown'
import { useComplaints } from '../complaints/store'
import { NO_COMPLAINTS } from '../complaints/symptoms'
import { LabLinks } from '../components/LabLinks'
import { LabSave } from '../components/LabSave'
import { LabSummary, type LabBrief } from '../components/LabSummary'
import { LabStatusBadge } from '../components/LabStatusBadge'
import { RangeBar } from '../components/RangeBar'
import { Sources } from '../components/Sources'
import { formatNumber, t, type TranslationKey } from '../i18n'
import { en } from '../i18n/en'
import { unitText } from '../i18n/serverText'
import { effectsOn, NO_CONDITIONS, type Effect } from '../labs/conditions'
import { ASKED_BEFORE, diseaseNote, type Disease, type DiseaseNote } from '../labs/diseases'
import {
  factorOf,
  interpret,
  isInheritedLdlPossible,
  otherRange,
  otherStatus,
  otherUrgentId,
  parseValue,
  questionnaireAnswers,
  sideOf,
  urgentId,
  type Interpretation,
  type LabEntry,
  type LabStatus,
  type OtherResult,
} from '../labs/interpret'
import { findLinks, type LabLink } from '../labs/links'
import { groupByPace } from '../labs/pace'
import { parseReport } from '../labs/parse'
import { FileError } from '../labs/readPdf'
import { readReport, releasePhotos } from '../labs/readReport'
import { ageAt, usePerson } from '../labs/person'
import {
  PREGNANCY_SOURCES,
  pregnancyFinding,
  trimesterOf,
  WITH_WARNING_SIGNS,
  type PregnancyFinding,
  type Trimester,
} from '../labs/pregnancy'
import { findReference, REFERENCE_TESTS, type ReferenceId } from '../labs/reference'
import { EMPTY_LABS, useLabs } from '../labs/store'
import { LAB_TESTS, labTest, type LabTestId, type Range, type UrgentId } from '../labs/tests'
import { otherName, rangeText, testName } from '../labs/text'
import { useDraft } from '../questionnaire/draft'
import { DIABETES_RANGE_SOURCES, INHERITED_LDL_SOURCES, LAB_SOURCES, URGENT_SOURCES } from '../sources'
import { usePageTitle } from './usePageTitle'

/** What the page knows about the person and the day of the test. */
interface Circumstances {
  sex: Sex | ''
  age: number | null
  conditions: Conditions
  diseases: Disease[]
}

type Row = LabEntry &
  Interpretation & {
    /** How the conditions of the test may have changed the value. */
    effects: Effect[]
    urgentId: UrgentId | null
    /** What a known disease changes about it. */
    note: DiseaseNote | null
    /** The text for a pregnancy, when the general one does not fit. */
    pregnancyFinding: PregnancyFinding | null
    /** The status by the ordinary range, for a value that a pregnancy leaves without one. */
    usualStatus: LabStatus | null
  }

function toRow(entry: LabEntry, { sex, age, conditions, diseases }: Circumstances): Row {
  const pregnant = trimesterOf(conditions.pregnancy) !== null
  const result = interpret(entry, sex, age, conditions.fasting, conditions.pregnancy)
  // A value in the diabetes range is no normal one, whatever the laboratory prints.
  const judged = { status: result.diabetesRange ? 'high' : result.status, urgent: result.urgent } as const
  const urgent = urgentId(entry)
  const effects = effectsOn(entry.testId, judged, conditions).filter(
    // Nothing may make these medicines look harmless in a pregnancy.
    ({ key }) => !pregnant || !/ace_arb|statins/.test(key),
  )
  const value = parseValue(entry.value)
  const note = diseaseNote(
    entry.testId,
    value && value * factorOf(entry),
    judged,
    diseases,
    pregnant,
  )
  // The answer about the medicines already says that the diabetes is not gone.
  const isSaid =
    note?.id === 'diabetes_hba1c_normal' &&
    effects.some(({ key }) => key === 'conditions.glucose_lowering.hba1c')
  return {
    ...entry,
    ...result,
    // Beyond an urgent limit a value is outside the range of either sex: do not wait for the answer.
    status: result.status ?? (urgent ? sideOf(urgent) : null),
    urgentId: urgent,
    effects,
    note: isSaid ? null : note,
    pregnancyFinding: pregnant ? pregnancyFinding(entry.testId, result) : null,
    usualStatus: interpret(entry, sex, age, conditions.fasting).status,
  }
}

const RANGE_SOURCES: Array<[TranslationKey, string]> = [
  ['labs.source_abim', 'https://www.abim.org/Media/bfijryql/laboratory-reference-ranges.pdf'],
  ['labs.source_who', 'https://www.who.int/publications-detail-redirect/9789240088542'],
  ['labs.source_nhs', 'https://www.nhs.uk/conditions/high-cholesterol/cholesterol-levels/'],
  ['labs.source_ada', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183'],
  ['labs.source_medlineplus_esr', 'https://medlineplus.gov/ency/article/003638.htm'],
  ['labs.source_mft', 'https://mft.nhs.uk/app/uploads/2024/07/Blood-counts-reference-ranges.pdf'],
  ['labs.source_medlineplus_cells', 'https://medlineplus.gov/ency/article/003657.htm'],
  ['labs.source_bre', 'https://bigenc.ru/c/leikotsity-20bf24'],
  ['labs.source_nkf', 'https://www.kidney.org/kidney-topics/estimated-glomerular-filtration-rate-egfr'],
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
  const [, setComplaints] = useComplaints()
  const [error, setError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  /** In percent, only while a photo is read: that takes several seconds. */
  const [progress, setProgress] = useState<number | null>(null)
  /** Goes up with every file that gave results, also when the same file is read again. */
  const [resultsRead, setResultsRead] = useState(0)
  const resultRef = useRef<HTMLParagraphElement>(null)
  const sexRef = useRef<HTMLInputElement>(null)
  usePageTitle(t('labs.title'))

  const person = usePerson()
  const ownSex = labs.sex || (draft.values.sex as Sex | '')
  const sex = ownSex || person.sex
  const isSexFromAccount = !ownSex && person.sex !== ''
  // A guest may have answered the questionnaire; its age is of the person with its sex.
  const draftAge = draft.values.sex === sex ? parseValue(draft.values.age) : null
  const age = person.birthDate ? ageAt(person, sex, labs.takenOn) : draftAge
  // The answer about a pregnancy may stay from before the person chose the other sex.
  const conditions = sex === 'male' ? { ...labs.conditions, pregnancy: null } : labs.conditions
  const { pregnancy } = conditions
  const trimester = trimesterOf(pregnancy)
  // The diagnoses from the questionnaire belong to the person with its sex.
  const told = ASKED_BEFORE.filter((id) =>
    draft.values.sex === sex && draft.values[id]
      ? draft.values[id] === 'yes'
      : person.sex === sex && person.diseases?.includes(id),
  )
  const diseases: Disease[] = labs.diseases ?? told
  const rows: Row[] = labs.entries.map((entry) => toRow(entry, { sex, age, conditions, diseases }))
  const others: OtherRowData[] = labs.others.map((result) => {
    const urgent = otherUrgentId(result)
    return {
      result,
      isKnown: findReference(result) !== null,
      // No missing range of a pregnancy may hide a value that should not wait.
      range: otherRange(result, sex, urgent ? null : pregnancy),
      status: urgent ? sideOf(urgent) : otherStatus(result, sex, pregnancy),
      usualStatus: otherStatus(result, sex),
      urgentId: urgent,
      urgent: urgent !== null,
    }
  })
  const links = findLinks(rows, others, { sex, age }, conditions, diseases)
  const brief = briefOf(rows, others, links, trimester, conditions)
  const hasValues = rows.length + labs.others.length > 0
  const { fasting } = labs.conditions
  const answers = questionnaireAnswers(labs.entries, fasting, labs.others)
  const affected = rows.filter(({ effects }) => effects.length > 0)
  const answered = Object.keys(answers)
  const photos = labs.file?.photos ?? []
  const hasFileResult = labs.file !== null && labs.file.found > 0
  const needsSex =
    !sex &&
    (rows.some((row) => row.range === null) ||
      others.some(({ isKnown, range }) => isKnown && range === null))

  // The result stands below the form, often outside the screen: without this step a
  // person sees no change after the upload and chooses the file again. A layout effect moves
  // the focus together with the result; after `useEffect` it could be lost for a moment.
  useLayoutEffect(() => {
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
        diseases: current.diseases,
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

  /** Without a range of its own the result is judged by the general one, like any other. */
  function addReference(id: ReferenceId) {
    const { units } = REFERENCE_TESTS.find((test) => test.id === id) as (typeof REFERENCE_TESTS)[number]
    const other: OtherResult = {
      name: t(`labs.ref.${id}`),
      value: '',
      unit: units[0].label,
      sample: 'blood',
    }
    setLabs((current) => ({ ...current, others: [...current.others, other] }))
  }

  function changeOther(result: OtherResult, change: Partial<OtherResult>) {
    setLabs((current) => ({
      ...current,
      others: current.others.map((other) => (other === result ? { ...other, ...change } : other)),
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
          {isSexFromAccount ? <p className="field__hint">{t('labs.sex_known')}</p> : null}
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

      <LabArrival />
      {brief ? <LabSummary brief={brief} /> : null}

      <p className="note" role="note">
        <Info aria-hidden="true" />
        <span>{t('labs.disclaimer')}</span>
      </p>

      <Complaints />

      <Findings rows={rows} others={others} links={links} trimester={trimester}>
        <LabKnown
          tests={labs.entries.map(({ testId }) => testId)}
          sex={sex}
          age={age}
          pregnancy={pregnancy ?? null}
          diseases={diseases}
          isFromQuestionnaire={labs.diseases === null && told.length > 0}
          medicines={conditions.medicines}
          affected={rows.filter(({ note }) => note).map((row) => inSentence(t(`labs.${row.testId}`)))}
          onPregnancy={(answer) => changeConditions({ pregnancy: answer })}
          onDiseases={(chosen) => setLabs((current) => ({ ...current, diseases: chosen }))}
        />
        <LabConditions
          entries={labs.entries}
          conditions={labs.conditions}
          affected={affected.map((row) => inSentence(t(`labs.${row.testId}`)))}
          hasUrgent={[...rows, ...others].some(({ urgent }) => urgent)}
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
                <LabRow
                  key={row.testId}
                  row={row}
                  age={age}
                  onChange={changeEntry}
                  onRemove={removeTest}
                />
              ))}
              {others.map((row, index) => (
                <OtherRow
                  // The value is typed here, so it cannot be a part of the key.
                  key={`${row.result.name} ${index}`}
                  row={row}
                  isPregnant={trimester !== null}
                  onChange={changeOther}
                  onRemove={removeOther}
                />
              ))}
            </tbody>
          </table>
        ) : null}
        {labs.others.length > 0 && (labs.file || labs.saved) ? <p className="field__hint">{t('labs.others_note')}</p> : null}

        <div className="field labs-add">
          <label className="field__label" htmlFor="labs-add">
            {t('labs.add_label')}
          </label>
          <select
            className="field__input"
            id="labs-add"
            value=""
            onChange={({ target }) => {
              if (target.value in REFERENCE_KEYS) addReference(REFERENCE_KEYS[target.value])
              else addTest(target.value as LabTestId)
            }}
          >
            <option value="" disabled>
              {t('labs.add_choose')}
            </option>
            <optgroup label={t('labs.add_explained')}>
              {LAB_TESTS.filter(({ id }) => !rows.some((row) => row.testId === id)).map(({ id }) => (
                <option key={id} value={id}>
                  {t(`labs.${id}`)}
                </option>
              ))}
            </optgroup>
            <optgroup label={t('labs.add_compared')}>
              {REFERENCE_TESTS.filter(
                ({ id }) => !labs.others.some((other) => findReference(other)?.test.id === id),
              ).map(({ id }) => (
                <option key={id} value={`ref.${id}`}>
                  {t(`labs.ref.${id}`)}
                </option>
              ))}
            </optgroup>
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
                setComplaints(NO_COMPLAINTS)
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

      {answered.length > 0 && trimester ? (
        <p className="notice section">{t('pregnancy.no_assessment')}</p>
      ) : answered.length > 0 ? (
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
          {RANGE_SOURCES.map(([key, url]) => (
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

/** The tests of `reference.ts` in the list, where some share their id with an explained test. */
const REFERENCE_KEYS: Record<string, ReferenceId> = Object.fromEntries(
  REFERENCE_TESTS.map(({ id }) => [`ref.${id}`, id]),
)

interface OtherRowData {
  result: OtherResult
  /** `reference.ts` has a general range for it. */
  isKnown: boolean
  range: Range | null
  status: LabStatus | null
  /** By the ordinary range, also in a pregnancy. */
  usualStatus: LabStatus | null
  urgentId: UrgentId | null
  urgent: boolean
}

/** The id of the test in `reference.ts`; an urgent value always has one. */
const referenceId = ({ result }: OtherRowData) => findReference(result)?.test.id as ReferenceId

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

/** The text of a test for one side of the range, if it has its own. */
function finding(testId: LabTestId, status: 'low' | 'high', part: '' | '_advice'): string {
  const key = `labs.${testId}.${status}${part}`
  if (key in en) return t(key as TranslationKey)
  return t(part ? 'labs.minor_advice' : `labs.${status}_minor`)
}

/** The values with a verdict, and those of them that need an explanation, the most pressing first. */
function judge(rows: Row[], others: OtherRowData[]) {
  const judged = rows.filter((row) => row.status !== null)
  const judgedOthers = others.filter(({ status }) => status !== null)
  const weight = (row: Row) => (row.urgent ? 2 : 0) + (row.diabetesRange ? 1 : 0)
  return {
    judged,
    total: judged.length + judgedOthers.length,
    // A value in the diabetes range counts even if the laboratory calls it normal.
    outside: judged
      .filter((row) => row.status !== 'normal' || row.diabetesRange || row.urgent)
      .sort((a, b) => weight(b) - weight(a)),
    urgentOthers: judgedOthers.filter(({ urgent }) => urgent),
    outsideOthers: judgedOthers.filter(({ status, urgent }) => status !== 'normal' && !urgent),
  }
}

/** The values that only a pregnancy leaves without a verdict, although the ordinary range has one. */
function leftOpen(rows: Row[], others: OtherRowData[]) {
  return {
    rows: rows.filter((row) => row.pregnancy === 'none' && row.status === null && row.usualStatus),
    others: others
      .filter(({ status, usualStatus }) => status === null && usualStatus)
      .map(({ result, usualStatus }) => ({ name: otherName(result), usualStatus })),
  }
}

/** What the brief result at the top says; `null` as long as no value has a verdict. */
function briefOf(
  rows: Row[],
  others: OtherRowData[],
  links: LabLink[],
  trimester: Trimester | null,
  { medicines }: Conditions,
): LabBrief | null {
  const { judged, total, outside, urgentOthers, outsideOthers } = judge(rows, others)
  if (total === 0) return null
  const name = (row: Row) => t(`labs.${row.testId}`)
  const groups = groupByPace(
    outside.map((row) => {
      const value = parseValue(row.value)
      return { ...row, amount: value === null ? null : value * factorOf(row) }
    }),
    links,
    urgentOthers.map(referenceId),
  )
  const open = trimester ? leftOpen(rows, others) : { rows: [], others: [] }
  const isOutside = ({ usualStatus }: { usualStatus: LabStatus | null }) => usualStatus !== 'normal'
  const hurried = Object.values(groups).flat()
  const unjudged = rows.length + others.length - total
  return {
    judged: total,
    unjudged,
    outside: [
      ...urgentOthers.map((row) => ({
        name: otherName(row.result),
        value: row.result.value,
        unit: row.result.unit,
        status: row.status,
        urgent: true,
        target: `finding-${referenceId(row)}`,
      })),
      ...outside.map((row) => ({
        name: name(row),
        value: row.value,
        unit: row.unit,
        status: row.status,
        urgent: row.urgent,
        target: `finding-${row.testId}`,
      })),
      ...outsideOthers.map(({ result, status }) => ({
        name: otherName(result),
        value: result.value,
        unit: result.unit,
        status,
        urgent: false,
        target: 'finding-others',
      })),
    ],
    links,
    pace: {
      today: groups.today.map(testName),
      tomorrow: groups.tomorrow.map(testName),
      days: [
        ...groups.days.map(testName),
        // The text about them asks for the same (`pregnancy.unjudged_outside`).
        ...open.rows.filter(isOutside).map(name),
        ...open.others.filter(isOutside).map((other) => other.name),
      ],
    },
    hasRest: outsideOthers.length > 0 || outside.some(({ testId }) => !hurried.includes(testId)),
    hasRiskyMedicine:
      trimester !== null && (medicines.includes('ace_arb') || medicines.includes('statins')),
    isPregnancyUnjudged: trimester !== null && unjudged > 0,
    affected: rows.filter(({ effects }) => effects.length > 0).map(name),
    noted: judged.filter((row) => !outside.includes(row) && row.note).map(name),
  }
}

/**
 * The values outside their range, the urgent ones first, with what to do. The questions about
 * the test stand before them as `children`.
 */
function Findings({
  rows,
  others,
  trimester,
  links,
  children,
}: {
  rows: Row[]
  others: OtherRowData[]
  trimester: Trimester | null
  links: LabLink[]
  children: ReactNode
}) {
  const { judged, total, outside, urgentOthers, outsideOthers } = judge(rows, others)
  const unjudged = trimester ? <PregnancyUnjudged {...leftOpen(rows, others)} /> : null
  if (total === 0) {
    // The answer about the pregnancy can leave no value with a verdict: it has to stay in reach.
    return trimester && (rows.length > 0 || others.length > 0) ? (
      <div className="section">
        {children}
        {unjudged}
      </div>
    ) : null
  }
  const hidden = judged.filter((row) => !outside.includes(row) && row.effects.length > 0)
  const noted = judged.filter((row) => !outside.includes(row) && row.note)
  const count = outside.length + urgentOthers.length + outsideOthers.length
  const isDefenceLow = urgentOthers.some(({ urgentId }) => urgentId === 'neutrophils.low')

  return (
    <div className="section">
      {children}
      <LabLinks links={links} />
      {count > 0 ? <h2 className="findings__title" id="labs-details">{t('labs.summary_title')}</h2> : null}
      <div className="risk-grid">
        {urgentOthers.map((row, index) => (
          <UrgentOther key={`${row.result.name} ${index}`} row={row} />
        ))}
        {outside.map((row) => (
          <Finding
            key={row.testId}
            row={row}
            // Its usual advice, to repeat the test in a few weeks, would contradict the urgent one.
            isUrgentBeside={row.testId === 'leukocytes' && row.status === 'low' && isDefenceLow}
          />
        ))}
        {outsideOthers.length > 0 ? (
          <article className="card finding" aria-labelledby="finding-others">
            <h3 id="finding-others">{t('labs.others_title')}</h3>
            <p className="finding__about">{t('labs.others_text')}</p>
            <ul className="finding__others">
              {outsideOthers.map((row, index) => (
                <OtherFinding key={`${row.result.name} ${index}`} row={row} />
              ))}
            </ul>
          </article>
        ) : null}
      </div>
      {unjudged}
      <NormalNotes
        items={noted.flatMap(({ testId, note }) => (note ? [{ name: t(`labs.${testId}`), note }] : []))}
      />
      <HiddenResults
        results={hidden.map(({ testId, effects }) => ({ name: t(`labs.${testId}`), effects }))}
      />
    </div>
  )
}

function Finding({ row, isUrgentBeside }: { row: Row; isUrgentBeside: boolean }) {
  const side = row.status === 'low' ? 'low' : 'high'
  const value = parseValue(row.value)
  const { note, pregnancyFinding: inPregnancy } = row
  const own = inPregnancy ? PREGNANCY_SOURCES[inPregnancy] : note?.replaces ? note.sources : []
  const isCardReplaced = inPregnancy !== null || note?.replaces === 'card'
  const why = inPregnancy
    ? t(`pregnancy.${inPregnancy}`)
    : note?.replaces === 'card'
      ? t(`known.${note.id}`)
      : finding(row.testId, side, '')
  const isInherited = !isCardReplaced && isInheritedLdlPossible(row)
  const hasWarning = inPregnancy !== null && WITH_WARNING_SIGNS.includes(inPregnancy)
  const advice = isUrgentBeside
    ? t('labs.urgent_advice')
    : inPregnancy
      ? t(
          inPregnancy === 'tsh_low' || inPregnancy === 'tsh_high'
            ? 'pregnancy.tsh_advice'
            : `pregnancy.${inPregnancy}_advice`,
        )
      : note?.replaces === 'card'
        ? t(`known.${note.id}_advice` as TranslationKey)
        : note?.replaces === 'advice'
          ? t(`known.${note.id}`)
          : finding(row.testId, side, '_advice')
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
      {row.urgentId ? (
        <>
          <UrgentAdvice id={row.urgentId} />
          {hasWarning ? (
            <div className="finding__text">
              <Stethoscope aria-hidden="true" />
              <div>
                <p>{t('pregnancy.warning')}</p>
                <Sources ids={['nhs_preeclampsia']} />
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div className="finding__text">
            <MessageCircleQuestionMark aria-hidden="true" />
            <div>
              <h4>{t('labs.why')}</h4>
              <p>{why}</p>
              {isInherited ? <p>{t('labs.ldl.very_high')}</p> : null}
            </div>
          </div>
          <div className="finding__text">
            <Lightbulb aria-hidden="true" />
            <div>
              <h4>{t('labs.advice')}</h4>
              {row.diabetesRange && !isCardReplaced ? <p>{t('labs.diabetes_range')}</p> : null}
              <p>{advice}</p>
              {hasWarning ? <p>{t('pregnancy.warning')}</p> : null}
            </div>
          </div>
          <Sources
            ids={[
              ...own,
              ...(row.diabetesRange && !isCardReplaced ? DIABETES_RANGE_SOURCES : []),
              ...(isInherited ? INHERITED_LDL_SOURCES : []),
              ...(isCardReplaced ? [] : (LAB_SOURCES[row.testId][side] ?? [])),
            ]}
          />
        </>
      )}
      {note && !note.replaces ? (
        <div className="finding__text finding__effects">
          <Stethoscope aria-hidden="true" />
          <div>
            <h4>{t('known.note_title')}</h4>
            <p>{t(`known.${note.id}`)}</p>
            <Sources ids={note.sources} />
          </div>
        </div>
      ) : null}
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

/**
 * The own text of an urgent value (FR-27). It replaces the usual one, which speaks of food,
 * sport and a visit in the coming days.
 */
function UrgentAdvice({ id }: { id: UrgentId }) {
  return (
    <>
      <div className="finding__text">
        <MessageCircleQuestionMark aria-hidden="true" />
        <div>
          <h4>{t('urgent.why')}</h4>
          <p>{t(`urgent.${id}.why`)}</p>
        </div>
      </div>
      <div className="finding__text">
        <HeartHandshake aria-hidden="true" />
        <div>
          <h4>{t('urgent.do')}</h4>
          <p>{t(`urgent.${id}.do`)}</p>
        </div>
      </div>
      <div className="finding__text finding__call">
        <Phone aria-hidden="true" />
        <div>
          <h4>{t('urgent.call')}</h4>
          <p>{t(`urgent.${id}.call`)}</p>
        </div>
      </div>
      <Sources ids={URGENT_SOURCES[id]} />
    </>
  )
}

/** An urgent value of a test that has no other explanation here. */
function UrgentOther({ row }: { row: OtherRowData }) {
  const { result, range, status, urgentId: id } = row
  const value = parseValue(result.value.replace(/^[<>≤≥=]+/, ''))
  const title = `finding-${referenceId(row)}`
  return (
    <article className="card finding" aria-labelledby={title}>
      <div className="finding__head">
        <h3 id={title}>{otherName(result)}</h3>
        <LabStatusBadge status={status} />
      </div>
      <p className="finding__value" aria-hidden="true">
        <strong>{formatNumber(result.value)}</strong> {unitText(result.unit)}
      </p>
      {value !== null && range ? <RangeBar value={value} range={range} /> : null}
      <p className="visually-hidden">
        {t('labs.your_value', {
          value: formatNumber(result.value),
          unit: unitText(result.unit),
          range: rangeText(range),
        })}
      </p>
      {id ? <UrgentAdvice id={id} /> : null}
    </article>
  )
}

/** A value outside its range, of a test that has no explanation here. */
function OtherFinding({ row: { result, range, status } }: { row: OtherRowData }) {
  const value = parseValue(result.value.replace(/^[<>≤≥=]+/, ''))
  return (
    <li>
      <div className="finding__head">
        <h4>{otherName(result)}</h4>
        <LabStatusBadge status={status} />
      </div>
      <p className="finding__about">
        {t('labs.your_value', {
          value: formatNumber(result.value),
          unit: unitText(result.unit),
          range: rangeText(range),
        })}
      </p>
      {value !== null && range ? <RangeBar value={value} range={range} /> : null}
    </li>
  )
}

/** Where the range of a row comes from; the general one can depend on the age. */
function rangeOrigin({ testId, printedRange, pregnancy }: Row, age: number | null): TranslationKey {
  if (pregnancy === 'own') return 'pregnancy.range_own'
  if (pregnancy === 'none') return 'pregnancy.range_not'
  if (printedRange) return 'labs.range_printed'
  if (pregnancy === 'usual') return 'pregnancy.range_usual'
  if (!labTest(testId).rangeFrom50) return 'labs.range_general'
  return age !== null && age >= 50 ? 'labs.range_general_from_50' : 'labs.range_general_to_50'
}

function LabRow({
  row,
  age,
  onChange,
  onRemove,
}: {
  row: Row
  age: number | null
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
        {row.pregnancy === 'none' && !row.range ? t('pregnancy.range_none') : rangeText(row.range)}
        {row.range ? (
          <span className="labs-source">
            {t(rangeOrigin(row, age))}
          </span>
        ) : null}
      </td>
      <td data-label={t('labs.column_status')}>
        {row.pregnancy === 'none' && !row.status ? (
          t('pregnancy.not_judged')
        ) : (
          <LabStatusBadge status={row.status} />
        )}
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
  row: { result, isKnown, range, status },
  isPregnant,
  onChange,
  onRemove,
}: {
  row: OtherRowData
  isPregnant: boolean
  onChange: (result: OtherResult, change: Partial<OtherResult>) => void
  onRemove: (result: OtherResult) => void
}) {
  const name = otherName(result)
  const units = findReference(result)?.test.units ?? []
  // A range of the report shows that the row was read; without it the value may need a hand.
  const isTyped = isKnown && !result.printedRange
  return (
    <tr>
      <th scope="row">{name}</th>
      <td data-label={t('labs.column_value')}>
        {isTyped ? (
          <span className="labs-value">
            <input
              className="field__input"
              type="text"
              inputMode="decimal"
              value={result.value}
              onChange={(event) => onChange(result, { value: event.target.value })}
              aria-label={t('labs.value_label', { test: name, unit: unitText(result.unit) })}
            />
            {units.length > 1 && units.some(({ label }) => label === result.unit) ? (
              <select
                className="field__input"
                value={result.unit}
                onChange={(event) => onChange(result, { unit: event.target.value })}
                aria-label={t('labs.unit_label', { test: name })}
              >
                {units.map(({ label }) => (
                  <option key={label} value={label}>
                    {unitText(label)}
                  </option>
                ))}
              </select>
            ) : (
              <span>{unitText(result.unit)}</span>
            )}
          </span>
        ) : result.value ? (
          otherValue(result)
        ) : (
          t('labs.value_missing')
        )}
      </td>
      <td data-label={t('labs.column_range')}>
        {isPregnant && !range
          ? t('pregnancy.range_none')
          : range || isKnown
            ? rangeText(range)
            : t('labs.range_missing')}
        {range ? (
          <span className="labs-source">
            {t(result.printedRange ? 'labs.range_printed' : 'labs.range_general')}
          </span>
        ) : null}
      </td>
      <td data-label={t('labs.column_status')}>
        {isPregnant && !range ? t('pregnancy.not_judged') : <LabStatusBadge status={status} />}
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
