import { ClipboardList, Download, FlaskConical, Info, PhoneCall, Stethoscope } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api/ApiContext'
import type { AssessmentResult, AssessmentSummary, LabReport } from '../api/types'
import { ComplaintsAlert } from '../components/Complaints'
import { useComplaints } from '../complaints/store'
import { symptomsOf, urgencyOf } from '../complaints/symptoms'
import { downloadPdf } from '../doctor/download'
import { SUGGESTED } from '../doctor/questions'
import { buildSheet, type DoctorSheet, type LabCell } from '../doctor/sheet'
import { t } from '../i18n'
import { hasMixedSex } from '../labs/history'
import { usePerson } from '../labs/person'
import { formatDate, oldestFirst } from '../risk/trend'
import { usePageTitle } from './usePageTitle'

/** Together with the length of the field this keeps the sheet on one page. */
const MAX_OWN_QUESTIONS = 8
const NOTE_LENGTH = 400

interface Records {
  result: AssessmentResult | null
  history: AssessmentSummary[]
  reports: LabReport[]
}

/**
 * The sheet for the doctor (FR-25): the saved records of the person on one page, to check,
 * to complete and to download as a PDF. What is typed here stays in the browser.
 */
export function DoctorSheetPage() {
  const api = useApi()
  const [records, setRecords] = useState<Records | null>(null)
  const [error, setError] = useState<string | null>(null)
  usePageTitle(t('doctor.title'))

  useEffect(() => {
    let active = true
    async function load() {
      const [history, reports] = await Promise.all([api.listAssessments(), api.listLabReports()])
      const newest = oldestFirst(history).pop()
      const result = newest ? await api.getAssessment(newest.id) : null
      if (active) setRecords({ result, history, reports })
    }
    load().catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('doctor.load_error'))
    })
    return () => {
      active = false
    }
  }, [api])

  return (
    <>
      <h1>{t('doctor.title')}</h1>
      {error ? (
        <p className="disclaimer-top" role="alert">
          {error}
        </p>
      ) : records === null ? (
        <p className="loading">{t('doctor.loading')}</p>
      ) : records.result === null && records.reports.length === 0 ? (
        <div className="card empty">
          <span className="icon-tile icon-tile--large" aria-hidden="true">
            <Stethoscope />
          </span>
          <p>{t('doctor.empty')}</p>
          <p className="actions">
            <Link className="btn" to="/labs">
              {t('doctor.labs_add')}
            </Link>
            <Link className="btn btn--secondary" to="/assessment">
              {t('doctor.factors_add')}
            </Link>
          </p>
        </div>
      ) : (
        <Sheet records={records} demo={api.mode === 'mock'} />
      )}
    </>
  )
}

function Sheet({ records, demo }: { records: Records; demo: boolean }) {
  const { result, history, reports } = records
  const person = usePerson()
  const sheet = useMemo(
    () => buildSheet(result, history, reports, person),
    [result, history, reports, person],
  )
  const [name, setName] = useState('')
  const [complaints] = useComplaints()
  // What the person marked or wrote on another page starts the field and can be changed here.
  const [note, setNote] = useState(() =>
    complaints.answer === 'yes'
      ? [...symptomsOf(complaints).marked.map(({ id }) => t(`complaints.${id}`)), complaints.text.trim()]
          .filter(Boolean)
          .join('; ')
          .slice(0, NOTE_LENGTH)
      : '',
  )
  const urgency = urgencyOf(complaints)
  const [ownQuestions, setOwnQuestions] = useState('')
  // Only what the person changed: the questions can grow when the date of birth is loaded.
  const [marks, setMarks] = useState<Record<string, boolean>>({})
  const chosen = new Set(
    sheet.questions.filter(({ id }, index) => marks[id] ?? index < SUGGESTED).map(({ id }) => id),
  )
  const [state, setState] = useState<'idle' | 'making' | 'ready' | 'error'>('idle')

  function toggle(id: string) {
    setMarks((current) => ({ ...current, [id]: !chosen.has(id) }))
  }

  async function download() {
    setState('making')
    const today = formatDate(new Date().toISOString())
    try {
      await downloadPdf(
        sheet,
        {
          name: name.trim(),
          note: note.trim().replace(/\s*\n\s*/g, '; '),
          questions: [
            ...ownQuestions.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, MAX_OWN_QUESTIONS),
            ...sheet.questions.filter(({ id }) => chosen.has(id)).map(({ text }) => text),
          ],
        },
        { today, demo, fileName: `${t('doctor.title')} ${today}.pdf` },
      )
      setState('ready')
    } catch {
      setState('error')
    }
  }

  return (
    <>
      <p className="lead">{t('doctor.intro')}</p>
      {urgency === 'call' || urgency === 'today' ? <ComplaintsAlert /> : null}
      {sheet.urgent.length > 0 ? (
        <div className="disclaimer-top urgent" role="alert">
          <PhoneCall aria-hidden="true" />
          <div>
            <p>
              <strong>{t('doctor.urgent')}</strong> {sheet.urgent.join('; ')}
            </p>
            <p>{t('advice.emergency')}</p>
          </div>
        </div>
      ) : null}
      {hasMixedSex(reports) ? <p className="notice">{t('doctor.mixed')}</p> : null}

      <section className="card" aria-labelledby="doctor-own">
        <h2 id="doctor-own">{t('doctor.own_title')}</h2>
        {sheet.person ? <p>{sheet.person}</p> : null}
        <div className="field">
          <label className="field__label" htmlFor="doctor-name">
            {t('doctor.name_label')}
          </label>
          <p className="field__hint" id="doctor-name-hint">
            {t('doctor.name_hint')}
          </p>
          <input
            className="field__input"
            id="doctor-name"
            aria-describedby="doctor-name-hint"
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <TextField id="note" value={note} onChange={setNote} />
      </section>

      <LabSection sheet={sheet} />
      <FactorSection sheet={sheet} demo={demo} />

      <section className="card section" aria-labelledby="doctor-questions">
        <h2 id="doctor-questions">{t('doctor.questions_title')}</h2>
        <fieldset className="choice-group" aria-describedby="doctor-questions-hint">
          <legend className="visually-hidden">{t('doctor.questions_title')}</legend>
          <p className="field__hint" id="doctor-questions-hint">
            {t('doctor.questions_hint')}
          </p>
          <div className="doctor-questions">
            {sheet.questions.map(({ id, text }) => (
              <label key={id}>
                <input type="checkbox" checked={chosen.has(id)} onChange={() => toggle(id)} />
                <span>{text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <TextField id="own_questions" value={ownQuestions} onChange={setOwnQuestions} />
      </section>

      <p className="note section" role="note">
        <Info aria-hidden="true" />
        <span>
          {t('doctor.privacy')} {t('doctor.footer')}
        </span>
      </p>
      <p className="actions">
        <button
          className="btn"
          type="button"
          aria-busy={state === 'making'}
          disabled={state === 'making'}
          onClick={download}
        >
          {state === 'making' ? null : <Download aria-hidden="true" />}
          {t(state === 'making' ? 'doctor.making' : 'doctor.download')}
        </button>
      </p>
      <div role="status">
        {state === 'ready' ? <p className="notice">{t('doctor.ready')}</p> : null}
      </div>
      {state === 'error' ? (
        <p className="disclaimer-top" role="alert">
          {t('doctor.error')}
        </p>
      ) : null}
    </>
  )
}

function TextField({
  id,
  value,
  onChange,
}: {
  id: 'note' | 'own_questions'
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="field">
      <label className="field__label" htmlFor={`doctor-${id}`}>
        {t(`doctor.${id}_label`)}
      </label>
      <p className="field__hint" id={`doctor-${id}-hint`}>
        {t(`doctor.${id}_hint`)}
      </p>
      <textarea
        className="field__input"
        id={`doctor-${id}`}
        aria-describedby={`doctor-${id}-hint`}
        rows={3}
        maxLength={NOTE_LENGTH}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

function Cell({ cell }: { cell: LabCell | null }) {
  if (!cell) return <>–</>
  return (
    <>
      {cell.text} <span className="doctor-date">{cell.date}</span>
    </>
  )
}

function LabSection({ sheet }: { sheet: DoctorSheet }) {
  return (
    <section className="card section" aria-labelledby="doctor-labs">
      <h2 id="doctor-labs">{t('doctor.labs_title')}</h2>
      {!sheet.hasLabs ? (
        <>
          <p>{t('doctor.labs_none')}</p>
          <Link className="btn btn--secondary" to="/labs">
            <FlaskConical aria-hidden="true" />
            {t('doctor.labs_add')}
          </Link>
        </>
      ) : sheet.labs.length === 0 ? (
        <p>{t('doctor.labs_fine')}</p>
      ) : (
        <table className="result-table history-table doctor-labs">
          <caption className="visually-hidden">{t('doctor.labs_title')}</caption>
          <thead>
            <tr>
              {(['test', 'before', 'last', 'range', 'change'] as const).map((column) => (
                <th key={column} scope="col">
                  {t(`doctor.column_${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.labs.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.name}</th>
                <td data-label={t('doctor.column_before')}>
                  <Cell cell={row.before} />
                </td>
                <td data-label={t('doctor.column_last')}>
                  <strong>
                    <Cell cell={row.last} />
                  </strong>
                </td>
                <td data-label={t('doctor.column_range')}>{row.range || '–'}</td>
                <td data-label={t('doctor.column_change')}>{row.comment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {sheet.signs.length > 0 ? (
        <>
          <p>
            <strong>{t('doctor.signs_title')}:</strong>
          </p>
          <ul>
            {sheet.signs.map((sign) => (
              <li key={sign}>{sign}</li>
            ))}
          </ul>
        </>
      ) : null}
      <Line label={t('doctor.labs_more')} text={sheet.moreOutside} />
      <Line label={t('doctor.labs_normal')} text={sheet.normal} />
      <Line label={t('doctor.labs_unjudged')} text={sheet.unjudged} />
      {sheet.hasLabs ? <p className="field__hint">{t('doctor.labs_note')}</p> : null}
    </section>
  )
}

function FactorSection({ sheet, demo }: { sheet: DoctorSheet; demo: boolean }) {
  return (
    <section className="card section" aria-labelledby="doctor-factors">
      <h2 id="doctor-factors">{t('doctor.factors_title')}</h2>
      {sheet.assessedOn === null ? (
        <>
          <p>{t('doctor.factors_none')}</p>
          <Link className="btn btn--secondary" to="/assessment">
            <ClipboardList aria-hidden="true" />
            {t('doctor.factors_add')}
          </Link>
        </>
      ) : (
        <>
          {sheet.factors.length > 0 ? (
            <ul>
              {sheet.factors.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
          ) : (
            <p>{t('doctor.factors_fine')}</p>
          )}
          <Line label={t('doctor.answers_title')} text={sheet.answers.join('; ')} />
          <Line
            label={t('doctor.estimates_title')}
            text={`${demo ? `${t('doctor.demo')} ` : ''}${sheet.estimates.join('; ')}`}
          />
          <p className="field__hint">
            {t('doctor.answers_from', { date: sheet.assessedOn })} {t('doctor.estimates_note')}
          </p>
        </>
      )}
    </section>
  )
}

function Line({ label, text }: { label: string; text: string }) {
  return text ? (
    <p>
      <strong>{label}:</strong> {text}
    </p>
  ) : null
}
