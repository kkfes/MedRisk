import type { Sex } from '../api/types'
import { LAB_TESTS, labTest, type LabTestId, type Range } from '../labs/tests'

/**
 * The message of the test laboratory to MedRisk: HL7 FHIR R4, LOINC codes, UCUM units.
 * The server has its own table of the same codes (src/app/services/fhir.py), because the two
 * sides know each other only through the message; a test on the server compares them.
 */
const CODE_SYSTEM = 'https://medrisk.example/fhir/connection-code'

const CODES: Record<LabTestId, [loinc: string, ucum: string]> = {
  glucose: ['14749-6', 'mmol/L'],
  hba1c: ['4548-4', '%'],
  total_cholesterol: ['14647-2', 'mmol/L'],
  ldl: ['22748-8', 'mmol/L'],
  hdl: ['14646-4', 'mmol/L'],
  triglycerides: ['14927-8', 'mmol/L'],
  hemoglobin: ['718-7', 'g/L'],
  hematocrit: ['4544-3', '%'],
  erythrocytes: ['789-8', '10*12/L'],
  mcv: ['787-2', 'fL'],
  mch: ['785-6', 'pg'],
  mchc: ['786-4', 'g/L'],
  rdw: ['788-0', '%'],
  leukocytes: ['6690-2', '10*9/L'],
  platelets: ['777-3', '10*9/L'],
  esr: ['4537-7', 'mm/h'],
  crp: ['1988-5', 'mg/L'],
  alt: ['1742-6', 'U/L'],
  ast: ['1920-8', 'U/L'],
  bilirubin: ['14631-6', 'umol/L'],
  total_protein: ['2885-2', 'g/L'],
  creatinine: ['14682-9', 'umol/L'],
  urea: ['22664-7', 'mmol/L'],
  uric_acid: ['14933-6', 'umol/L'],
  potassium: ['2823-3', 'mmol/L'],
  iron: ['14798-3', 'umol/L'],
  ferritin: ['2276-4', 'ng/mL'],
  vitamin_d: ['62292-8', 'ng/mL'],
  tsh: ['3016-3', 'm[IU]/L'],
}

export interface Sample {
  /** The eight digits from the account of the patient. */
  code: string
  sex: Sex
  /** `YYYY-MM-DD`. */
  takenOn: string
  /** In the first unit of every test. */
  values: Array<{ testId: LabTestId; value: number }>
}

/** The normal range that this laboratory prints. */
export function ownRange(testId: LabTestId, sex: Sex | ''): Range | null {
  const { range } = labTest(testId)
  return 'low' in range ? range : sex ? range[sex] : null
}

/** A number outside cannot be a result of the test: it is a slip of the pen. */
export function isPlausible(testId: LabTestId, value: number): boolean {
  const [low, high] = labTest(testId).plausible
  return value >= low && value <= high
}

/** One transaction: MedRisk takes over the whole report or nothing of it. */
export function toBundle({ code, sex, takenOn, values }: Sample, number: string, newId: () => string) {
  const patient = `urn:uuid:${newId()}`
  const observations = values.map(({ testId, value }) => {
    const [loinc, ucum] = CODES[testId]
    const { low, high } = ownRange(testId, sex) as Range
    const quantity = (amount: number) => ({
      value: amount,
      unit: labTest(testId).units[0].label,
      system: 'http://unitsofmeasure.org',
      code: ucum,
    })
    return {
      fullUrl: `urn:uuid:${newId()}`,
      resource: {
        resourceType: 'Observation',
        status: 'final',
        category: [
          {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                code: 'laboratory',
              },
            ],
          },
        ],
        code: { coding: [{ system: 'http://loinc.org', code: loinc }], text: testId },
        subject: { reference: patient },
        effectiveDateTime: takenOn,
        valueQuantity: quantity(value),
        referenceRange: [
          {
            ...(low === null ? {} : { low: quantity(low) }),
            ...(high === null ? {} : { high: quantity(high) }),
          },
        ],
      },
      request: { method: 'POST', url: 'Observation' },
    }
  })
  return {
    resourceType: 'Bundle',
    type: 'transaction',
    entry: [
      {
        fullUrl: patient,
        resource: {
          resourceType: 'Patient',
          identifier: [{ system: CODE_SYSTEM, value: code }],
          gender: sex,
        },
        request: { method: 'PUT', url: `Patient?identifier=${CODE_SYSTEM}|${code}` },
      },
      {
        fullUrl: `urn:uuid:${newId()}`,
        resource: {
          resourceType: 'DiagnosticReport',
          identifier: [{ system: 'https://test-laboratory.example/reports', value: number }],
          status: 'final',
          code: { text: 'Laboratory report' },
          subject: { reference: patient },
          effectiveDateTime: takenOn,
          performer: [{ display: 'Test laboratory of MedRisk' }],
          result: observations.map(({ fullUrl }) => ({ reference: fullUrl })),
        },
        request: { method: 'POST', url: 'DiagnosticReport' },
      },
      ...observations,
    ],
  }
}

export type LabBundle = ReturnType<typeof toBundle>

export type Answer =
  | { kind: 'sent' | 'sent_before' | 'error_code' | 'error_setup' | 'error_connection' }
  | { kind: 'error_refused'; reason: string }

/** Sends through the server of the laboratory, which adds the key: the page never has it. */
export async function sendBundle(bundle: LabBundle): Promise<Answer> {
  let response: Response
  try {
    response = await fetch('/fhir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/fhir+json' },
      body: JSON.stringify(bundle),
    })
  } catch {
    return { kind: 'error_connection' }
  }
  const body = await response.json().catch(() => null)
  if (response.ok) {
    const isNew = String(body?.entry?.[0]?.response?.status).startsWith('201')
    return { kind: isNew ? 'sent' : 'sent_before' }
  }
  const issue = body?.issue?.[0]
  if (response.status === 401 || (response.status === 503 && issue)) return { kind: 'error_setup' }
  if (!issue) return { kind: 'error_connection' }
  if (issue.code === 'not-found') return { kind: 'error_code' }
  return { kind: 'error_refused', reason: String(issue.diagnostics) }
}

/** Made-up values. The first two belong to one patient who gets worse within half a year. */
export const EXAMPLES: Array<{
  id: 'before' | 'now' | 'normal'
  monthsAgo: number
  values: Partial<Record<LabTestId, number>>
}> = [
  {
    id: 'before',
    monthsAgo: 6,
    values: {
      glucose: 5.8, hba1c: 5.8, total_cholesterol: 5.4, ldl: 3.3, hdl: 1.3, triglycerides: 1.6,
      hemoglobin: 134, ferritin: 41, creatinine: 74, alt: 24, tsh: 2.1,
    },
  },
  {
    id: 'now',
    monthsAgo: 0,
    values: {
      glucose: 6.6, hba1c: 6.3, total_cholesterol: 6.3, ldl: 4.2, hdl: 1.1, triglycerides: 2.3,
      hemoglobin: 114, ferritin: 11, creatinine: 76, alt: 31, tsh: 2.3,
    },
  },
  {
    id: 'normal',
    monthsAgo: 0,
    values: {
      glucose: 4.8, hba1c: 5.2, total_cholesterol: 4.4, ldl: 2.4, hdl: 1.5, triglycerides: 1.0,
      hemoglobin: 142, ferritin: 88, creatinine: 78, alt: 19, tsh: 1.8,
    },
  },
]

/** The tests in the order of the site. */
export const TEST_IDS: LabTestId[] = LAB_TESTS.map(({ id }) => id)
