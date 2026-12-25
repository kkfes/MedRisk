import type { SourceId } from '../sources'
import { FINDERS } from './words'

/**
 * The symptoms with which a person should not wait (FR-26), whatever the lab results and the
 * estimates say. `call`: an ambulance; `today`: a doctor on the same day. The names are in
 * `i18n/complaints*.ts`. After a change compare the text with its sources again.
 */
export const SYMPTOMS = [
  { id: 'chest_pain', level: 'call', sources: ['kz_ambulance', 'nhs_chest_pain', 'medline_emergency'] },
  { id: 'breathing', level: 'call', sources: ['kz_ambulance', 'medline_emergency'] },
  { id: 'stroke', level: 'call', sources: ['nhs_stroke', 'medline_emergency'] },
  { id: 'fainting', level: 'call', sources: ['kz_ambulance', 'medline_emergency'] },
  { id: 'bleeding', level: 'call', sources: ['kz_ambulance', 'medline_emergency'] },
  { id: 'headache', level: 'call', sources: ['medline_emergency', 'nhs_stroke'] },
  { id: 'severe_pain', level: 'call', sources: ['kz_ambulance', 'medline_emergency'] },
  { id: 'allergy', level: 'call', sources: ['medline_emergency'] },
  { id: 'high_sugar', level: 'call', sources: ['nhs_high_sugar'] },
  { id: 'self_harm', level: 'call', sources: ['nhs_suicidal', 'kz_111'] },
  { id: 'leg', level: 'today', sources: ['nhs_dvt'] },
  { id: 'jaundice', level: 'today', sources: ['nhs_jaundice'] },
  { id: 'blood_urine', level: 'today', sources: ['nhs_blood_urine'] },
] as const satisfies ReadonlyArray<{
  id: string
  level: 'call' | 'today'
  sources: SourceId[]
}>

export type SymptomId = (typeof SYMPTOMS)[number]['id']

/** What the person says about today. In memory only, see `store.ts`. */
export interface Complaints {
  /** Whether anything bothers the person; `null` until they answer. */
  answer: 'yes' | 'no' | null
  text: string
  ticked: SymptomId[]
  /**
   * Symptoms found in the text that the person took back, with the words they were found by.
   * Other words bring the symptom back.
   */
  dismissed: Partial<Record<SymptomId, string>>
}

export const NO_COMPLAINTS: Complaints = { answer: null, text: '', ticked: [], dismissed: {} }

/**
 * `unknown`: something bothers the person and it is none of the symptoms above. It is not a
 * sign that all is well, and no page may read it as one.
 */
export type Urgency = 'none' | 'unknown' | 'today' | 'call'

/** Small letters, single spaces, no "ё", and without "not strong", which is the opposite of a sign. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/(^|[^\p{L}])(?:не (?:очень )?(?:сильн|остр|резк)|not (?:very )?(?:severe|sharp|intens))\p{L}*/gu, '$1')
}

/** The symptoms that the text seems to name, with the words that name them. */
export function findSymptoms(text: string): Partial<Record<SymptomId, string>> {
  const words = normalize(text)
  const found: Partial<Record<SymptomId, string>> = {}
  for (const { id } of SYMPTOMS) {
    const parts = FINDERS[id].flatMap((finder) => [...words.matchAll(finder)].map(([part]) => part))
    if (parts.length > 0) found[id] = parts.join('|')
  }
  return found
}

/** The marked symptoms and, apart, those that only the text names. */
export function symptomsOf({ answer, text, ticked, dismissed }: Complaints) {
  if (answer !== 'yes') return { marked: [], fromText: [] }
  const found = findSymptoms(text)
  const fromText = SYMPTOMS.filter(
    ({ id }) => !ticked.includes(id) && id in found && dismissed[id] !== found[id],
  )
  return { marked: SYMPTOMS.filter((item) => ticked.includes(item.id) || fromText.includes(item)), fromText }
}

export function urgencyOf(complaints: Complaints): Urgency {
  if (complaints.answer !== 'yes') return 'none'
  const { marked } = symptomsOf(complaints)
  if (marked.some(({ level }) => level === 'call')) return 'call'
  return marked.length > 0 ? 'today' : 'unknown'
}

/** The person marked thoughts of self-harm and nothing else that needs an ambulance. */
export function isOnlySelfHarm(complaints: Complaints): boolean {
  const urgent = symptomsOf(complaints).marked.filter(({ level }) => level === 'call')
  return urgent.length > 0 && urgent.every(({ id }) => id === 'self_harm')
}

export function toggleSymptom(complaints: Complaints, id: SymptomId, isOn: boolean): Complaints {
  const others = complaints.ticked.filter((item) => item !== id)
  if (isOn) return { ...complaints, ticked: [...others, id] }
  return {
    ...complaints,
    ticked: others,
    dismissed: { ...complaints.dismissed, [id]: findSymptoms(complaints.text)[id] },
  }
}
