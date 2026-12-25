/// <reference types="node" />
/**
 * Opens the lab page and the report page of the site for every patient, in Russian, and saves
 * the words a person reads there. From `frontend/`:
 * `npx vitest run --config ../docs/evaluation/chatgpt-comparison/vitest.config.ts`
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { render } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it } from 'vitest'
import { AppShell } from '../../../frontend/src/App'
import { MockMedRiskApi } from '../../../frontend/src/api/mock'
import type { AssessmentResult } from '../../../frontend/src/api/types'
import { setLocale } from '../../../frontend/src/i18n'
import { interpret, otherStatus } from '../../../frontend/src/labs/interpret'
import { parseReport } from '../../../frontend/src/labs/parse'
import { EMPTY_LABS, LabContext, type LabState } from '../../../frontend/src/labs/store'
import { LabsPage } from '../../../frontend/src/pages/LabsPage'
import { ReportPage } from '../../../frontend/src/pages/ReportPage'

interface Patient {
  sex: 'female' | 'male'
  lines: string[]
  runs: AssessmentResult[]
}

const HERE = '../docs/evaluation/chatgpt-comparison'
const patients: Record<string, Patient> = JSON.parse(readFileSync(`${HERE}/medrisk_input.json`, 'utf8'))
const LABS_BLOCKS = '.note, .urgent, .verdict, .finding, .labs-form ~ .notice'
const REPORT_BLOCKS =
  '.note, .risk-grid > *, .advice-today, [aria-labelledby="cannot-title"]'

function Page({ labs, result }: { labs: LabState; result?: AssessmentResult }) {
  const state = useState(labs)
  return (
    <MemoryRouter initialEntries={[{ pathname: '/r/1', state: { result } }]}>
      <AppShell api={new MockMedRiskApi()}>
        <LabContext.Provider value={state}>
          <Routes>
            <Route path="/r/:id" element={result ? <ReportPage /> : <LabsPage />} />
          </Routes>
        </LabContext.Provider>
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
      block.matches('p') ? [block] : [...block.querySelectorAll('h2, h3, h4, p, li > span')],
    )
    .filter((node) => !node.closest('details, [aria-hidden="true"]'))
    .map((node) => (node.textContent ?? '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

it('saves what MedRisk says', () => {
  setLocale('ru')
  const out: Record<string, unknown> = {}
  for (const [id, { sex, lines, runs }] of Object.entries(patients)) {
    const texts = runs.map((result) => {
      const report = parseReport(lines)
      const statuses = Object.fromEntries([
        ...report.entries.map((entry) => [entry.testId, interpret(entry, sex).status]),
        ...report.others.map((other) => [other.name, otherStatus(other)]),
      ])
      const labs = render(<Page labs={{ ...EMPTY_LABS, ...report, sex }} />)
      const labsText = words(labs.container, LABS_BLOCKS)
      const urgentLabs = labs.container.querySelector('.urgent') !== null
      labs.unmount()
      const page = render(<Page labs={EMPTY_LABS} result={result} />)
      const reportText = words(page.container, REPORT_BLOCKS)
      page.unmount()
      return {
        statuses,
        unread: report.unread,
        urgentLabs,
        recommendations: result.recommendations.map(({ id: name, group }) => `${group}:${name}`),
        risks: Object.fromEntries(result.risks.map((risk) => [risk.target, risk.probability])),
        text: `${labsText}\n\n${reportText}`,
      }
    })
    expect(Object.keys(texts[0].statuses).length + texts[0].unread.length).toBeGreaterThan(0)
    out[id] = texts
  }
  writeFileSync(`${HERE}/medrisk_answers.json`, `${JSON.stringify(out, null, 1)}\n`)
}, 60_000)
