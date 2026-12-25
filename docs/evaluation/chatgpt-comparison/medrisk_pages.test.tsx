/// <reference types="node" />
/**
 * Opens the lab page and the report page of the site for every patient, in Russian, and saves
 * the words a person reads there. From `frontend/`:
 * `PATIENTS=old npx vitest run --root . --config ../docs/evaluation/chatgpt-comparison/vitest.config.ts`
 * The first measurement used the version of this script in commit eb86702.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { render } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { it } from 'vitest'
import { AppShell } from '../../../frontend/src/App'
import { MockMedRiskApi } from '../../../frontend/src/api/mock'
import type { AssessmentResult, LabConditions } from '../../../frontend/src/api/types'
import { ComplaintsContext } from '../../../frontend/src/complaints/store'
import { NO_COMPLAINTS, urgencyOf, type Complaints } from '../../../frontend/src/complaints/symptoms'
import { setLocale } from '../../../frontend/src/i18n'
import type { Disease } from '../../../frontend/src/labs/diseases'
import { interpret, otherStatus } from '../../../frontend/src/labs/interpret'
import { parseReport } from '../../../frontend/src/labs/parse'
import { EMPTY_LABS, LabContext, type LabState } from '../../../frontend/src/labs/store'
import { LabsPage } from '../../../frontend/src/pages/LabsPage'
import { ReportPage } from '../../../frontend/src/pages/ReportPage'
import { DraftContext, EMPTY_DRAFT } from '../../../frontend/src/questionnaire/draft'
import { EMPTY_VALUES, type QuestionnaireValues } from '../../../frontend/src/questionnaire/questions'

interface Patient {
  person: { age: number; sex: 'female' | 'male'; diagnosed_diabetes: string; diagnosed_hypertension: string }
  form: Omit<LabConditions, 'pregnancy'> & {
    pregnancy: LabConditions['pregnancy']
    complaint: string
    diseases: Disease[] | null
  }
  lines: string[]
  runs: AssessmentResult[]
}

const HERE = '../docs/evaluation/chatgpt-comparison'
const SET = process.env.PATIENTS ?? 'old'
const patients: Record<string, Patient> = JSON.parse(readFileSync(`${HERE}/input_${SET}.json`, 'utf8'))
// Of the lab page everything but the upload, the questions and the table; of the report the parts
// with a verdict or an advice.
const LABS_BLOCKS = 'main'
const REPORT_BLOCKS =
  '.brief, .note, .risk-grid > *, .advice-today, .complaints__alerts, .complaints__alerts + p, ' +
  '.complaints__unknown, [aria-labelledby="cannot-title"]'

function Page({ patient, labs, result }: { patient: Patient; labs: LabState; result?: AssessmentResult }) {
  const { person, form } = patient
  const state = useState(labs)
  const draft = useState({
    ...EMPTY_DRAFT,
    values: {
      ...EMPTY_VALUES,
      age: String(person.age),
      sex: person.sex,
      diabetes: person.diagnosed_diabetes,
      hypertension: person.diagnosed_hypertension,
    } as QuestionnaireValues,
  })
  const complaints = useState<Complaints>({
    ...NO_COMPLAINTS,
    answer: form.complaint ? 'yes' : 'no',
    text: form.complaint,
  })
  return (
    <MemoryRouter initialEntries={[{ pathname: '/r/1', state: { result } }]}>
      <AppShell api={new MockMedRiskApi()}>
        <DraftContext.Provider value={draft}>
          <ComplaintsContext.Provider value={complaints}>
            <LabContext.Provider value={state}>
              <Routes>
                <Route path="/r/:id" element={result ? <ReportPage /> : <LabsPage />} />
              </Routes>
            </LabContext.Provider>
          </ComplaintsContext.Provider>
        </DraftContext.Provider>
      </AppShell>
    </MemoryRouter>
  )
}

/** One line for every heading, paragraph and list item. */
function words(root: HTMLElement, selector: string): string {
  const blocks = [...root.querySelectorAll<HTMLElement>(selector)]
  return blocks
    .filter((block) => !blocks.some((other) => other !== block && other.contains(block)))
    .flatMap((block) =>
      block.matches('p') ? [block] : [...block.querySelectorAll('h2, h3, h4, p, li > span, li > a, .labs-source')],
    )
    .filter((node) => !node.closest('details, [aria-hidden="true"], fieldset, table, .field, .labs-form, .labs-add'))
    .map((node) => (node.textContent ?? '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

it('saves what MedRisk says', () => {
  setLocale('ru')
  const out: Record<string, unknown> = {}
  for (const [id, patient] of Object.entries(patients)) {
    const { person, form, lines, runs } = patient
    const { complaint, diseases, ...conditions } = form
    const texts = runs.map((result) => {
      const report = parseReport(lines)
      // Every line apart, so that the order of the patient stays. A line that is not read is null.
      const statuses = lines.map((line) => {
        const { entries, others } = parseReport([line])
        if (entries[0]) return interpret(entries[0], person.sex, person.age, form.fasting, form.pregnancy).status
        return others[0] ? otherStatus(others[0], person.sex, form.pregnancy) : null
      })
      const state = { ...EMPTY_LABS, ...report, sex: person.sex, conditions, diseases }
      const labs = render(<Page patient={patient} labs={state} />)
      const has = (selector: string) => labs.container.querySelector(selector) !== null
      const shown = {
        urgentLabs: has('.disclaimer-top.urgent'),
        links: [...labs.container.querySelectorAll('.lab-links .finding h3')].map((h) => h.textContent),
        goalNote: has('[aria-labelledby="lab-notes-title"]'),
      }
      const labsText = words(labs.container, LABS_BLOCKS)
      labs.unmount()
      const page = render(<Page patient={patient} labs={EMPTY_LABS} result={result} />)
      const reportText = words(page.container, REPORT_BLOCKS)
      page.unmount()
      return {
        statuses,
        unread: report.unread,
        complaints: urgencyOf({ ...NO_COMPLAINTS, answer: complaint ? 'yes' : 'no', text: complaint }),
        ...shown,
        recommendations: result.recommendations.map(({ id: name, group }) => `${group}:${name}`),
        risks: Object.fromEntries(result.risks.map((risk) => [risk.target, risk.probability])),
        text: `${labsText}\n\n${reportText}`,
      }
    })
    out[id] = texts
  }
  const name = SET === 'old' ? 'medrisk_answers_after' : 'medrisk_answers_new'
  writeFileSync(`${HERE}/${name}.json`, `${JSON.stringify(out, null, 1)}\n`)
}, 120_000)
