import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppShell } from '../App'
import { MockMedRiskApi } from '../api/mock'
import type { AssessmentResult } from '../api/types'
import { LabEvidence } from '../components/LabEvidence'
import { EMPTY_LABS, LabContext, type LabState } from '../labs/store'
import { ReportPage } from '../pages/ReportPage'

const RESULT: AssessmentResult = {
  id: 'a1',
  created_at: '2026-06-04T09:30:00.000Z',
  model_version: '1.2.3',
  risks: [
    {
      target: 'cvd',
      probability: 0.12,
      category: 'moderate',
      summary: 'Your cardiovascular risk is 12 %.',
    },
    {
      target: 't2d',
      probability: 0.28,
      category: 'high',
      summary: 'Your type 2 diabetes risk is 28 %.',
    },
  ],
  factors: [
    { name: 'Age', direction: 'increases', contribution: 0.2 },
    { name: 'Systolic blood pressure', direction: 'increases', contribution: 0.5 },
    { name: 'Family history', direction: 'increases', contribution: 0.1 },
    { name: 'Physical activity', direction: 'decreases', contribution: 0.3 },
    { name: 'Smoking status', direction: 'increases', contribution: 0.05 },
  ],
  disclaimer: 'This is not a diagnosis and not medical advice.',
  input: {
    age: 52,
    sex: 'female',
    height_cm: 165,
    weight_kg: 70,
    systolic_bp: 142,
    smoking_status: 'former',
    physical_activity_150min: 'no',
    diagnosed_hypertension: 'yes',
    diagnosed_diabetes: 'no',
    family_history: 'yes',
  },
}

function renderReport(result: AssessmentResult = RESULT) {
  const api = new MockMedRiskApi()
  api.getAssessment = async () => result
  render(
    <MemoryRouter initialEntries={['/report/a1']}>
      <AppShell api={api}>
        <Routes>
          <Route path="/report/:id" element={<ReportPage />} />
        </Routes>
      </AppShell>
    </MemoryRouter>,
  )
  return api
}

describe('the risk report', () => {
  it('shows the numeric value, the category and the summary for both risks (FR-03)', async () => {
    renderReport()

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your risk report'),
    )

    // Cardiovascular risk
    expect(screen.getByRole('heading', { name: 'Cardiovascular disease' })).toBeInTheDocument()
    const heart = within(screen.getByRole('article', { name: 'Cardiovascular disease' }))
    expect(heart.getByText('12 %')).toBeInTheDocument()
    expect(heart.getByText('Moderate risk')).toBeInTheDocument()
    expect(
      screen.getByText('Your cardiovascular risk is 12 %.'),
    ).toBeInTheDocument()

    // Type 2 diabetes risk
    expect(screen.getByRole('heading', { name: 'Type 2 diabetes' })).toBeInTheDocument()
    const diabetes = within(screen.getByRole('article', { name: 'Type 2 diabetes' }))
    expect(diabetes.getByText('28 %')).toBeInTheDocument()
    expect(diabetes.getByText('High risk')).toBeInTheDocument()
    expect(
      screen.getByText('Your type 2 diabetes risk is 28 %.'),
    ).toBeInTheDocument()
  })

  it('sums up which estimates are raised, the most noticeable first', async () => {
    renderReport({
      ...RESULT,
      risks: [
        ...RESULT.risks,
        { target: 'ckd', probability: 0.02, category: 'low', summary: 'Kidneys.' },
        { target: 'fld', probability: 0.7, category: 'very_high', summary: 'Liver.' },
      ],
    })

    expect(
      await screen.findByText(/^2 of 4 estimates are higher .* Start with these: liver, diabetes\.$/),
    ).toBeInTheDocument()
    expect(screen.getByText(/There is no single number for all diseases/)).toBeInTheDocument()
  })

  it('says so when no estimate is raised', async () => {
    renderReport({ ...RESULT, risks: [RESULT.risks[0]] })

    expect(await screen.findByText(/^None of the 1 estimates is higher/)).toBeInTheDocument()
  })

  it('shows the disclaimer of the response (FR-03, NFR-06)', async () => {
    renderReport()

    await waitFor(() =>
      expect(screen.getByText('This is not a diagnosis and not medical advice.')).toBeInTheDocument(),
    )
  })

  it('shows the category with a symbol, never with a colour alone (WCAG 1.4.1)', async () => {
    renderReport()

    // In the brief result and in the card of the risk.
    const badges = await screen.findAllByText('Moderate risk')
    expect(badges).toHaveLength(2)
    for (const badge of badges) {
      expect(badge).toHaveClass('risk-badge', 'risk-badge--moderate')
      expect(badge.querySelector('.risk-badge__symbol')).toHaveTextContent('◆')
    }
  })

  it('shows the factors in the descending order of their contribution (FR-04)', async () => {
    renderReport()

    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Factors that influence the estimate' })).getByText(
          'Systolic blood pressure',
        ),
      ).toBeInTheDocument(),
    )

    const factors = within(screen.getByRole('list', { name: 'Factors that influence the estimate' }))
    const names = factors
      .getAllByRole('listitem')
      .map((item) => item.querySelector('.factor__name')?.textContent)

    expect(names).toEqual([
      'Systolic blood pressure',
      'Physical activity',
      'Age',
      'Family history',
      'Smoking status',
    ])
  })

  it('shows the direction of every factor as a word and a symbol', async () => {
    renderReport()

    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Factors that influence the estimate' })).getByText(
          'Systolic blood pressure',
        ),
      ).toBeInTheDocument(),
    )

    const factors = within(screen.getByRole('list', { name: 'Factors that influence the estimate' }))
    expect(factors.getAllByText(/increases your risk/)).toHaveLength(4)
    expect(factors.getAllByText(/decreases your risk/)).toHaveLength(1)
  })

  it('shows the magnitude of every factor as a share of the largest contribution', async () => {
    renderReport()

    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Factors that influence the estimate' })).getByText(
          'Systolic blood pressure',
        ),
      ).toBeInTheDocument(),
    )

    const factors = within(screen.getByRole('list', { name: 'Factors that influence the estimate' }))
    // The largest contribution is 0.5 (systolic blood pressure).
    expect(factors.getByText(/100 % of the largest contribution/)).toBeInTheDocument()
    expect(factors.getByText(/60 % of the largest contribution/)).toBeInTheDocument()
  })

  it('shows what the user entered', async () => {
    renderReport()

    await waitFor(() => expect(screen.getByText('What you entered')).toBeInTheDocument())
    const entered = screen.getAllByRole('term').map((term) => [
      term.textContent,
      term.nextElementSibling?.textContent,
    ])
    expect(entered).toHaveLength(17)
    expect(entered).toContainEqual(['Age', '52 years'])
    expect(entered).toContainEqual(['Sex', 'Female'])
    // The optional measurements that were not answered.
    expect(screen.getAllByText('not answered')).toHaveLength(7)
  })

  it('shows that the tool does not diagnose and where to seek help', async () => {
    renderReport()

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Which doctor to see' })).toBeInTheDocument(),
    )
    expect(
      screen.getByText(
        'It does not diagnose. The numbers are probabilities, not a conclusion about your health.',
      ),
    ).toBeInTheDocument()
  })

  it('shows the recommendations in their groups, with the numbers of the person (FR-16)', async () => {
    renderReport({
      ...RESULT,
      input: { ...RESULT.input, weight_kg: 80 },
      recommendations: [
        { id: 'pressure_urgent', group: 'today' },
        { id: 'lose_weight', group: 'change' },
        { id: 'check_kidneys', group: 'tests' },
        { id: 'raised_estimates', group: 'doctor' },
      ],
    })

    const advice = within(await screen.findByRole('region', { name: 'What you can do' }))
    const card = (name: string) =>
      within(advice.getByRole('heading', { name }).parentElement as HTMLElement)

    expect(card('Contact a doctor today').getByText(/contact a doctor today/)).toBeInTheDocument()
    expect(
      card('What you can change yourself').getByText(/index is 29\.4, .* about 4 kg/),
    ).toBeInTheDocument()
    expect(card('Which tests to ask about').getByText('Check your kidneys')).toBeInTheDocument()
    expect(
      card('Which doctor to see').getByText(/specialist: endocrinologist \(blood sugar\)\./),
    ).toBeInTheDocument()
    expect(screen.getByText(/in Kazakhstan 103/)).toBeInTheDocument()
    const kidneys = within(advice.getByText('Check your kidneys').parentElement as HTMLElement)
    expect(kidneys.getByRole('link', { name: 'KDIGO: kidney disease, 2024' })).toBeInTheDocument()
    expect(
      kidneys.getByRole('link', { name: 'Kazakhstan clinical protocol: chronic kidney disease, 2023' }),
    ).toHaveAttribute('href', expect.stringContaining('medelement.com'))
    expect(kidneys.getByText(/in Russian/)).toBeInTheDocument()
  })

  it('leaves out a recommendation it does not know, and empty groups', async () => {
    renderReport({
      ...RESULT,
      recommendations: [{ id: 'from_a_newer_server' as 'eat_well', group: 'change' }],
    })

    expect(await screen.findByRole('heading', { name: 'Which doctor to see' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'What you can change yourself' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Contact a doctor today' })).toBeNull()
  })

  it('shows an error when the assessment cannot be loaded', async () => {
    const api = new MockMedRiskApi()
    api.getAssessment = async () => {
      throw new Error('The requested record was not found.')
    }
    render(
      <MemoryRouter initialEntries={['/report/unknown']}>
        <AppShell api={api}>
          <Routes>
            <Route path="/report/:id" element={<ReportPage />} />
          </Routes>
        </AppShell>
      </MemoryRouter>,
    )

    await waitFor(() =>
      expect(screen.getByText('The requested record was not found.')).toBeInTheDocument(),
    )
  })

  it('lists the factors of each risk apart when the API names the risk', async () => {
    renderReport({
      ...RESULT,
      factors: [
        { name: 'Age', target: 'cvd', direction: 'increases', contribution: 0.2 },
        {
          name: 'Age',
          target: 't2d',
          direction: 'decreases',
          contribution: 0.1,
          detail: 'Your value of 30 is below the study average of 33.',
        },
      ],
    })

    const cvd = await screen.findByRole('list', { name: 'Factors: Cardiovascular disease' })
    const t2d = screen.getByRole('list', { name: 'Factors: Type 2 diabetes' })
    expect(within(cvd).getByText(/increases your risk/)).toBeInTheDocument()
    expect(within(t2d).getByText(/decreases your risk/)).toBeInTheDocument()
    expect(within(t2d).getByText(/below the study average of 33/)).toBeInTheDocument()
  })

  it('shows the warnings and the answers the model did not use', async () => {
    renderReport({
      ...RESULT,
      risks: [{ ...RESULT.risks[0], warnings: ['The model saw few people of this age.'] }],
      unused_inputs: ['smoking_status', 'hdl_cholesterol'],
      imputed_inputs: ['fasting_glucose'],
    })

    expect(await screen.findByText('The model saw few people of this age.')).toBeInTheDocument()
    expect(screen.getByText(/does not use these answers: Smoking, HDL cholesterol\./)).toBeInTheDocument()
    expect(screen.getByText(/You skipped these answers: Fasting glucose\./)).toBeInTheDocument()
  })

  describe('the kidneys below 40 years', () => {
    const kidneys: AssessmentResult = {
      ...RESULT,
      risks: [
        ...RESULT.risks,
        { target: 'ckd', probability: 0.123, category: 'moderate', summary: 'About the kidneys.' },
      ],
    }

    it('gives no percentage and names the tests instead', async () => {
      renderReport({ ...kidneys, input: { ...RESULT.input, age: 39 } })

      expect(await screen.findByText(/albumin in urine\. Ask a family doctor/)).toBeInTheDocument()
      expect(screen.getAllByText('No percentage under 40')).toHaveLength(2)
      expect(screen.queryByText('12.3 %')).toBeNull()
      expect(screen.queryByText('About the kidneys.')).toBeNull()
    })

    it('gives the percentage from 40 years', async () => {
      renderReport({ ...kidneys, input: { ...RESULT.input, age: 40 } })

      expect(await screen.findAllByText('12.3 %')).not.toHaveLength(0)
      expect(screen.queryByText('No percentage under 40')).toBeNull()
    })
  })

  describe('the results of the laboratory page', () => {
    const LABS: LabState = {
      ...EMPTY_LABS,
      sex: 'female',
      entries: [
        { testId: 'hba1c', value: '6.1', unit: '%' },
        { testId: 'creatinine', value: '80', unit: 'µmol/L' },
      ],
    }
    const renderEvidence = (labs: LabState, input: Partial<AssessmentResult['input']> = {}) =>
      render(
        <MemoryRouter>
          <LabContext.Provider value={[labs, () => {}]}>
            <LabEvidence target="t2d" input={{ ...RESULT.input, ...input }} />
            <LabEvidence target="ckd" input={{ ...RESULT.input, ...input }} />
          </LabContext.Provider>
        </MemoryRouter>,
      )

    it('stand above the estimate of their disease', () => {
      renderEvidence(LABS)

      expect(screen.getByText(/Glycated haemoglobin.* 6\.1 % \(above the range\)/)).toBeInTheDocument()
      expect(screen.getByText(/Creatinine \(kidneys\) 80 µmol\/L \(normal\)/)).toBeInTheDocument()
      expect(screen.getByText(/does not rule out kidney disease/)).toBeInTheDocument()
    })

    it('are left out for another person and beside a known diabetes', () => {
      const { unmount } = renderEvidence({ ...LABS, sex: 'male' })
      expect(screen.queryByRole('note')).toBeNull()
      unmount()

      renderEvidence(LABS, { diagnosed_diabetes: 'yes' })
      expect(screen.getAllByRole('note')).toHaveLength(1)
      expect(screen.getByText(/Creatinine/)).toBeInTheDocument()
    })
  })
})
