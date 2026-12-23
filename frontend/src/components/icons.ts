import {
  Activity,
  Cake,
  Cigarette,
  Droplet,
  Droplets,
  Footprints,
  Gauge,
  HeartPulse,
  Ruler,
  Scale,
  Stethoscope,
  TestTube,
  Users,
  VenusAndMars,
  Weight,
  type LucideIcon,
} from 'lucide-react'
import type { RiskTarget } from '../api/types'
import type { QuestionId } from '../questionnaire/questions'

/** The icons are decoration: every one stands next to its word. */
export const TARGET_ICONS: Record<RiskTarget, LucideIcon> = {
  cvd: HeartPulse,
  t2d: Droplet,
}

export const QUESTION_ICONS: Record<QuestionId, LucideIcon> = {
  age: Cake,
  sex: VenusAndMars,
  height: Ruler,
  weight: Weight,
  smoking: Cigarette,
  physical_activity: Footprints,
  hypertension: Stethoscope,
  family_history: Users,
  systolic_bp: Gauge,
  total_cholesterol: Droplets,
  hdl_cholesterol: TestTube,
  fasting_glucose: Droplet,
}

/** Matches the English factor names of the service and of the demo mode. */
const FACTOR_ICONS: Array<[RegExp, LucideIcon]> = [
  [/age$/i, QUESTION_ICONS.age],
  [/sex$/i, QUESTION_ICONS.sex],
  [/body mass/i, Scale],
  [/systolic/i, QUESTION_ICONS.systolic_bp],
  [/hdl/i, QUESTION_ICONS.hdl_cholesterol],
  [/cholesterol/i, QUESTION_ICONS.total_cholesterol],
  [/high blood pressure/i, QUESTION_ICONS.hypertension],
  [/smoking/i, QUESTION_ICONS.smoking],
  [/family/i, QUESTION_ICONS.family_history],
  [/physical/i, QUESTION_ICONS.physical_activity],
]

export function factorIcon(name: string): LucideIcon {
  return FACTOR_ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? Activity
}
