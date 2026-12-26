import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AssessmentInput } from '../api/types'
import { TenYearRisk } from '../components/TenYearRisk'
import { score2, score2Category, tenYearRisk, type Score2Region } from '../risk/score2'

const PERSON: AssessmentInput = {
  age: 50,
  sex: 'male',
  height_cm: 178,
  weight_kg: 82,
  systolic_bp: 140,
  total_cholesterol: 5.5,
  hdl_cholesterol: 1.3,
  smoking_status: 'yes',
  physical_activity_150min: 'no',
  diagnosed_hypertension: 'no',
  diagnosed_diabetes: 'no',
}

function show(changes: Partial<AssessmentInput> = {}) {
  render(<TenYearRisk input={{ ...PERSON, ...changes }} />)
  return within(
    screen.getByRole('article', { name: 'Heart attack and stroke in the next 10 years' }),
  )
}

describe('the calculation of SCORE2 (FR-32)', () => {
  // The example of the paper: a smoker of 50, pressure 140, cholesterol 5.5, HDL 1.3.
  it.each<['male' | 'female', Score2Region, number]>([
    ['male', 'low', 5.9],
    ['male', 'very_high', 14.0],
    ['female', 'low', 4.2],
    ['female', 'very_high', 13.7],
  ])('gives the published risk of the %s smoker in a region of %s risk', (sex, region, percent) => {
    const risk = score2(
      { age: 50, sex, smoker: true, systolic: 140, cholesterol: 5.5, hdl: 1.3 },
      region,
    )
    expect(Math.round(risk * 1000) / 10).toBe(percent)
  })

  it('lies between these two in the region of Kazakhstan', () => {
    expect(tenYearRisk(PERSON)).toMatchObject({ status: 'ready', category: 'moderate' })
    expect(score2({ age: 50, sex: 'male', smoker: true, systolic: 140, cholesterol: 5.5, hdl: 1.3 }))
      .toBeCloseTo(0.081, 3)
  })

  it('puts the limits of the guideline into the higher category', () => {
    expect([0.0194, 0.02, 0.0994, 0.1, 0.1994, 0.2].map(score2Category)).toEqual([
      'low', 'moderate', 'moderate', 'high', 'high', 'very_high',
    ])
  })
})

describe('who gets a number (FR-32)', () => {
  it.each<[string, Partial<AssessmentInput>, string]>([
    ['39 years', { age: 39 }, 'too_young'],
    ['40 years', { age: 40 }, 'ready'],
    ['69 years', { age: 69 }, 'ready'],
    ['70 years', { age: 70 }, 'too_old'],
    ['diabetes', { diagnosed_diabetes: 'yes' }, 'diabetes'],
    ['an old report without the question', { diagnosed_diabetes: undefined }, 'diabetes_unknown'],
    ['glucose 6.9', { fasting_glucose: 6.9 }, 'ready'],
    ['glucose 7', { fasting_glucose: 7 }, 'glucose'],
  ])('%s', (_, changes, status) => {
    expect(tenYearRisk({ ...PERSON, ...changes }).status).toBe(status)
  })

  it('counts a former smoker as one who does not smoke', () => {
    expect(tenYearRisk({ ...PERSON, smoking_status: 'former' })).toEqual(
      tenYearRisk({ ...PERSON, smoking_status: 'no' }),
    )
  })

  it('calls the risk high for one very high value, and never lowers it', () => {
    const calm = { ...PERSON, age: 40, smoking_status: 'no' as const }
    expect(tenYearRisk({ ...calm, systolic_bp: 179 })).toMatchObject({ raisedByOneValue: false })
    expect(tenYearRisk({ ...calm, systolic_bp: 180 })).toMatchObject({
      raisedByOneValue: true,
      category: 'high',
    })
    expect(tenYearRisk({ ...calm, total_cholesterol: 8 })).toMatchObject({ raisedByOneValue: false })
    expect(tenYearRisk({ ...calm, total_cholesterol: 8.1 })).toMatchObject({ category: 'high' })
    expect(tenYearRisk({ ...PERSON, age: 69, systolic_bp: 200 })).toMatchObject({
      raisedByOneValue: false,
      category: 'very_high',
    })
  })
})

describe('the block in the report (FR-32)', () => {
  it('shows the number, the category, people instead of a percentage, and whom it does not fit', () => {
    const block = show()
    expect(block.getByText('8.1 %')).toBeInTheDocument()
    expect(block.getByText('Moderate risk')).toBeInTheDocument()
    expect(block.getByText(/^Out of 100 people .* about 8 will have/)).toBeInTheDocument()
    expect(block.getByText(/does not apply to you if you have had a heart attack/)).toBeInTheDocument()
    expect(block.getByText(/a disease is there already, this one looks ahead/)).toBeInTheDocument()
    expect(block.getAllByRole('link')).toHaveLength(4)
  })

  it('names the values that are missing and shows no number', () => {
    const block = show({ total_cholesterol: undefined, hdl_cholesterol: undefined })
    expect(block.getByText(/new assessment: Total cholesterol, HDL cholesterol/)).toBeInTheDocument()
    expect(block.queryByText(/%/)).not.toBeInTheDocument()
  })

  it('explains a category that is above the number', () => {
    expect(show({ age: 40, smoking_status: 'no', systolic_bp: 185 }).getByText(/counts as high by itself/))
      .toBeInTheDocument()
  })
})
