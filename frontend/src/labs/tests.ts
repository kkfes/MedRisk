import type { Sex } from '../api/types'

/**
 * The blood tests the lab page understands.
 *
 * Every number is in the first unit of the test. The general ranges are used
 * only when the report prints none, because every laboratory has its own.
 *
 * Sources: ABIM Laboratory Test Reference Ranges (January 2026); WHO 2024 for
 * the lower limit of haemoglobin; NHS and British Heart Foundation for the
 * lipids; ADA Standards of Care for glucose and HbA1c; MedlinePlus (003638) for the
 * ESR from the age of 50. The `urgent` limits
 * follow the Royal College of Pathologists (G158), except haemoglobin: 80 g/L
 * is the severe anaemia of the WHO.
 */
export type LabTestId =
  | 'glucose'
  | 'hba1c'
  | 'total_cholesterol'
  | 'ldl'
  | 'hdl'
  | 'triglycerides'
  | 'hemoglobin'
  | 'hematocrit'
  | 'erythrocytes'
  | 'mcv'
  | 'mch'
  | 'mchc'
  | 'rdw'
  | 'leukocytes'
  | 'platelets'
  | 'esr'
  | 'crp'
  | 'alt'
  | 'ast'
  | 'bilirubin'
  | 'total_protein'
  | 'creatinine'
  | 'urea'
  | 'uric_acid'
  | 'potassium'
  | 'iron'
  | 'ferritin'
  | 'vitamin_d'
  | 'tsh'

/** The urgent limits, by test and side; each has its own text in `i18n/urgent.ts`. */
export type UrgentId =
  | `${'glucose' | 'hemoglobin' | 'platelets' | 'potassium'}.${'low' | 'high'}`
  | `${'crp' | 'alt' | 'ast' | 'creatinine' | 'urea'}.high`
  // These tests are in `reference.ts`.
  | `${'sodium' | 'calcium'}.${'low' | 'high'}`
  | 'neutrophils.low'

/** A limit is inclusive; `null` means that the side has no limit. */
export interface Range {
  low: number | null
  high: number | null
}

export interface LabUnit {
  /** The spelling on the page. */
  label: string
  /** Multiplied by this, a value is in the first unit of the test. */
  factor: number
}

export interface LabTest {
  id: LabTestId
  units: LabUnit[]
  range: Range | Record<Sex, Range>
  /** Replaces `range` from the age of 50. */
  rangeFrom50?: Record<Sex, Range>
  /** A value outside cannot be a result of this test: it was misread. */
  plausible: [number, number]
  /** At or beyond these limits a doctor should see the result the same day. */
  urgent?: Range
}

const MMOL = { label: 'mmol/L', factor: 1 }
const UMOL = { label: 'µmol/L', factor: 1 }
const MG_DL = 'mg/dL'
const GIGA = { label: '10⁹/L', factor: 1 }
const PER_LITRE = { label: 'U/L', factor: 1 }

export const LAB_TESTS: LabTest[] = [
  {
    id: 'glucose',
    units: [MMOL, { label: MG_DL, factor: 0.0555 }],
    range: { low: 3.9, high: 5.5 },
    plausible: [1, 60],
    urgent: { low: 2.5, high: 25 },
  },
  {
    id: 'hba1c',
    units: [{ label: '%', factor: 1 }],
    range: { low: null, high: 5.6 },
    plausible: [3, 20],
  },
  {
    id: 'total_cholesterol',
    units: [MMOL, { label: MG_DL, factor: 0.02586 }],
    range: { low: null, high: 5 },
    plausible: [1, 30],
  },
  {
    id: 'ldl',
    units: [MMOL, { label: MG_DL, factor: 0.02586 }],
    range: { low: null, high: 3 },
    plausible: [0.1, 25],
  },
  {
    id: 'hdl',
    units: [MMOL, { label: MG_DL, factor: 0.02586 }],
    range: { female: { low: 1.2, high: null }, male: { low: 1, high: null } },
    plausible: [0.1, 5],
  },
  {
    id: 'triglycerides',
    units: [MMOL, { label: MG_DL, factor: 0.01129 }],
    range: { low: null, high: 1.7 },
    plausible: [0.1, 60],
  },
  {
    id: 'hemoglobin',
    units: [
      { label: 'g/L', factor: 1 },
      { label: 'g/dL', factor: 10 },
    ],
    range: { female: { low: 120, high: 160 }, male: { low: 130, high: 180 } },
    plausible: [25, 250],
    urgent: { low: 80, high: 190 },
  },
  {
    id: 'hematocrit',
    units: [{ label: '%', factor: 1 }],
    range: { female: { low: 37, high: 47 }, male: { low: 42, high: 50 } },
    plausible: [8, 80],
  },
  {
    id: 'erythrocytes',
    units: [{ label: '10¹²/L', factor: 1 }],
    range: { low: 4.2, high: 5.9 },
    plausible: [0.8, 10],
  },
  {
    id: 'mcv',
    units: [{ label: 'fL', factor: 1 }],
    range: { low: 80, high: 98 },
    plausible: [40, 160],
  },
  {
    id: 'mch',
    units: [{ label: 'pg', factor: 1 }],
    range: { low: 28, high: 32 },
    plausible: [10, 60],
  },
  {
    id: 'mchc',
    units: [
      { label: 'g/L', factor: 1 },
      { label: 'g/dL', factor: 10 },
    ],
    range: { low: 330, high: 360 },
    plausible: [200, 450],
  },
  {
    id: 'rdw',
    units: [{ label: '%', factor: 1 }],
    range: { low: 9, high: 14.5 },
    plausible: [5, 50],
  },
  { id: 'leukocytes', units: [GIGA], range: { low: 4, high: 11 }, plausible: [0.1, 500] },
  {
    id: 'platelets',
    units: [GIGA],
    range: { low: 150, high: 450 },
    plausible: [1, 3000],
    urgent: { low: 30, high: 1000 },
  },
  {
    id: 'esr',
    units: [{ label: 'mm/h', factor: 1 }],
    range: { female: { low: null, high: 20 }, male: { low: null, high: 15 } },
    rangeFrom50: { female: { low: null, high: 30 }, male: { low: null, high: 20 } },
    plausible: [0, 160],
  },
  {
    id: 'crp',
    units: [
      { label: 'mg/L', factor: 1 },
      { label: MG_DL, factor: 10 },
    ],
    range: { low: null, high: 8 },
    plausible: [0, 700],
    urgent: { low: null, high: 300 },
  },
  {
    id: 'alt',
    units: [PER_LITRE],
    range: { low: null, high: 40 },
    plausible: [0, 20000],
    urgent: { low: null, high: 600 },
  },
  {
    id: 'ast',
    units: [PER_LITRE],
    range: { low: null, high: 40 },
    plausible: [0, 20000],
    urgent: { low: null, high: 600 },
  },
  {
    id: 'bilirubin',
    units: [UMOL, { label: MG_DL, factor: 17.1 }],
    range: { low: null, high: 17 },
    plausible: [0.5, 900],
  },
  {
    id: 'total_protein',
    units: [
      { label: 'g/L', factor: 1 },
      { label: 'g/dL', factor: 10 },
    ],
    range: { low: 55, high: 90 },
    plausible: [20, 150],
  },
  {
    id: 'creatinine',
    units: [UMOL, { label: MG_DL, factor: 88.4 }],
    range: { female: { low: 44, high: 97 }, male: { low: 62, high: 115 } },
    plausible: [10, 2500],
    urgent: { low: null, high: 354 },
  },
  {
    id: 'urea',
    units: [MMOL],
    range: { low: 2.9, high: 7.1 },
    plausible: [0.3, 100],
    urgent: { low: null, high: 30 },
  },
  {
    id: 'uric_acid',
    units: [UMOL, { label: MG_DL, factor: 59.48 }, { label: 'mmol/L', factor: 1000 }],
    range: { low: 178, high: 416 },
    plausible: [30, 1500],
  },
  {
    id: 'potassium',
    units: [MMOL],
    range: { low: 3.5, high: 5 },
    plausible: [1, 12],
    urgent: { low: 2.5, high: 6.5 },
  },
  {
    id: 'iron',
    units: [UMOL, { label: 'µg/dL', factor: 0.179 }],
    range: { low: 9, high: 26.9 },
    plausible: [0.5, 150],
  },
  {
    id: 'ferritin',
    units: [
      { label: 'ng/mL', factor: 1 },
      { label: 'µg/L', factor: 1 },
    ],
    range: { female: { low: 24, high: 307 }, male: { low: 24, high: 336 } },
    plausible: [0.5, 50000],
  },
  {
    id: 'vitamin_d',
    units: [
      { label: 'ng/mL', factor: 1 },
      { label: 'nmol/L', factor: 0.4 },
    ],
    range: { low: 30, high: 60 },
    plausible: [2, 400],
  },
  {
    id: 'tsh',
    units: [{ label: 'mIU/L', factor: 1 }],
    range: { low: 0.5, high: 4 },
    plausible: [0, 500],
  },
]

export function labTest(id: LabTestId): LabTest {
  return LAB_TESTS.find((test) => test.id === id) as LabTest
}
