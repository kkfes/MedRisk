import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppShell } from '../App'
import { EXAMPLE_RECORDS, MockMedRiskApi } from '../api/mock'
import type { MedRiskApi } from '../api/port'
import type { AssessmentInput, WhatIfAnswer, WhatIfChange, WhatIfResult } from '../api/types'
import { ReportPage } from '../pages/ReportPage'
import { activeChange, pressureRange, smokingOptions, weightRange } from '../risk/whatIf'

const RECORD = EXAMPLE_RECORDS[0] // 165 cm, 70 kg, 142 mmHg, stopped smoking, not active

/** Invented numbers: the liver estimate falls by 1 point for a kilogram, the others stay. */
function answer(input: AssessmentInput, change: WhatIfChange, version: string): WhatIfResult {
  const lost = input.weight_kg - (change.weight_kg ?? input.weight_kg)
  const uses: Record<string, WhatIfAnswer[]> = {
    cvd: ['weight_kg', 'smoking_status', 'physical_activity_150min'],
    fld: ['weight_kg', 'physical_activity_150min'],
    ckd: ['systolic_bp'],
  }
  return {
    model_version: version,
    risks: (['cvd', 'ckd', 'fld'] as const).map((target) => ({
      target,
      before: { target, probability: 0.3, category: 'high' },
      after:
        target === 'fld' && lost !== 0
          ? { target, probability: 0.3 - lost / 100, category: 'moderate' }
          : { target, probability: 0.3, category: 'high' },
      uses: uses[target],
    })),
  }
}

function renderReport(input: Partial<AssessmentInput> = {}, version = RECORD.model_version) {
  const api: MedRiskApi = new MockMedRiskApi()
  const whatIf = vi.fn(async (answers: AssessmentInput, change: WhatIfChange) =>
    answer(answers, change, version),
  )
  api.getAssessment = async () => ({ ...RECORD, input: { ...RECORD.input, ...input } })
  api.whatIf = whatIf
  renderPage(api)
  return whatIf
}

function renderPage(api: MedRiskApi) {
  render(
    <MemoryRouter initialEntries={['/report/a1']}>
      <AppShell api={api}>
        <Routes>
          <Route path="/report/:id" element={<ReportPage />} />
        </Routes>
      </AppShell>
    </MemoryRouter>,
  )
}

const row = (name: string) =>
  within(
    within(screen.getByRole('region', { name: 'What if something changes?' }))
      .getByRole('heading', { name })
      .closest('li') as HTMLElement,
  )

describe('the block "What if" (FR-19)', () => {
  it('recalculates the estimates when the weight moves, and says what it is', async () => {
    const whatIf = renderReport()
    const slider = await screen.findByRole('slider', { name: 'Weight' })

    expect(screen.getByText(/a calculation of the model, not a promise/)).toBeInTheDocument()
    expect(row('Liver').getByText('no change')).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '60' } })

    expect(slider).toHaveAttribute('aria-valuetext', '60 kg')
    expect(await row('Liver').findByText('20 %')).toBeInTheDocument()
    expect(row('Liver').getByText('10 pp lower')).toBeInTheDocument()
    expect(row('Liver').getByText('Moderate risk')).toBeInTheDocument()
    expect(row('Heart and vessels').getByText('no change')).toBeInTheDocument()
    expect(whatIf).toHaveBeenLastCalledWith(RECORD.input, { weight_kg: 60 })
    expect(screen.getByText(/Estimates calculated again: .*Liver: 20 %/)).toHaveAttribute('role', 'status')
  })

  it('sends one request for a moving slider and returns to the answers of the report', async () => {
    const user = userEvent.setup()
    const whatIf = renderReport()
    const slider = await screen.findByRole('slider', { name: 'Weight' })
    whatIf.mockClear()

    for (const value of ['69', '68', '67', '66']) fireEvent.change(slider, { target: { value } })
    await row('Liver').findByText('26 %')
    expect(whatIf).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Back to my answers' }))
    expect(slider).toHaveValue('70')
    await waitFor(() => expect(row('Liver').getByText('no change')).toBeInTheDocument())
    expect(whatIf).toHaveBeenLastCalledWith(RECORD.input, {})
  })

  it('combines several changes', async () => {
    const user = userEvent.setup()
    const whatIf = renderReport({ smoking_status: 'yes' })

    await user.click(await screen.findByRole('radio', { name: 'I used to, but I stopped' }))
    fireEvent.change(screen.getByRole('slider', { name: 'Systolic blood pressure' }), {
      target: { value: '120' },
    })

    await waitFor(() =>
      expect(whatIf).toHaveBeenLastCalledWith(expect.anything(), {
        smoking_status: 'former',
        systolic_bp: 120,
      }),
    )
  })

  it('names the estimates an answer counts for, and why the heart ignores the pressure', async () => {
    renderReport()

    expect(await screen.findByText(/Used in the estimates: kidneys\./)).toHaveTextContent(
      'uses the diagnosis of high blood pressure, not the measured value',
    )
  })

  it('has no pressure slider when the pressure was not entered', async () => {
    renderReport({ systolic_bp: undefined })

    expect(await screen.findByText(/You did not enter your blood pressure/)).toBeInTheDocument()
    expect(screen.queryByRole('slider', { name: 'Systolic blood pressure' })).toBeNull()
  })

  it('says when the report comes from an older model', async () => {
    renderReport({}, '9.9.9')

    expect(await screen.findByText(/current version \(9\.9\.9\)/)).toBeInTheDocument()
  })

  it('hides the old numbers when the service fails', async () => {
    const whatIf = renderReport()
    const slider = await screen.findByRole('slider', { name: 'Weight' })
    whatIf.mockRejectedValueOnce(new Error('No connection.'))

    fireEvent.change(slider, { target: { value: '60' } })

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection.')
    expect(screen.queryByText('no change')).toBeNull()
  })

  it('calculates nothing in the demo mode', async () => {
    const api = new MockMedRiskApi()
    api.getAssessment = async () => RECORD
    renderPage(api)

    expect(await screen.findByText(/The demo mode calculates nothing/)).toBeInTheDocument()
    expect(screen.queryByRole('slider')).toBeNull()
  })
})

describe('the limits of the controls', () => {
  it('does not lead into underweight', () => {
    // 18.5 kg/m² at 165 cm is 50.4 kg.
    expect(weightRange({ weight_kg: 70, height_cm: 165 })).toEqual({ min: 51, max: 100 })
    expect(weightRange({ weight_kg: 45, height_cm: 165 })).toEqual({ min: 45, max: 75 })
    expect(weightRange({ weight_kg: 240, height_cm: 165 }).max).toBe(250)
  })

  it('always holds the pressure of the report', () => {
    expect(pressureRange(142)).toEqual({ min: 100, max: 180 })
    expect(pressureRange(95).min).toBe(95)
    expect(pressureRange(210).max).toBe(210)
  })

  it('does not turn a smoker into a person who never smoked', () => {
    expect(smokingOptions('yes')).toEqual(['yes', 'former'])
    expect(smokingOptions('former')).toEqual(['yes', 'former'])
    expect(smokingOptions('no')).toEqual(['no', 'yes'])
  })

  it('leaves out an answer that is back at its value', () => {
    expect(activeChange(RECORD.input, { weight_kg: 70, systolic_bp: 120 })).toEqual({
      systolic_bp: 120,
    })
  })
})
