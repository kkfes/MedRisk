import {
  Activity,
  Baby,
  Bean,
  Cake,
  Candy,
  Cigarette,
  Droplet,
  Droplets,
  Footprints,
  Gauge,
  HeartCrack,
  HeartPulse,
  Ruler,
  Scale,
  Stethoscope,
  TestTube,
  Users,
  VenusAndMars,
  Weight,
  createLucideIcon,
  type LucideIcon,
} from 'lucide-react'
import type { RiskTarget } from '../api/types'
import type { QuestionId } from '../questionnaire/questions'

/** The icon set has no liver, so this one is drawn in its style. */
const Liver = createLucideIcon('liver', [
  [
    'path',
    {
      d: 'M3 13c0-5 4-8 9-8h6a3 3 0 0 1 3 3c0 3-3 4-6 5s-4 6-8 6c-3 0-4-3-4-6Z',
      key: 'outline',
    },
  ],
  ['path', { d: 'M12 5c0 3 1 5 3 8', key: 'lobe' }],
])

/** The icons are decoration: every one stands next to its word. */
export const TARGET_ICONS: Record<RiskTarget, LucideIcon> = {
  cvd: HeartPulse,
  t2d: Droplet,
  ckd: Bean,
  fld: Liver,
}

export const QUESTION_ICONS: Record<QuestionId, LucideIcon> = {
  age: Cake,
  sex: VenusAndMars,
  height: Ruler,
  weight: Weight,
  smoking: Cigarette,
  physical_activity: Footprints,
  hypertension: Stethoscope,
  diabetes: Candy,
  gestational_diabetes: Baby,
  family_diabetes: Users,
  family_heart: HeartCrack,
  systolic_bp: Gauge,
  pulse: Activity,
  total_cholesterol: Droplets,
  hdl_cholesterol: TestTube,
  fasting_glucose: Droplet,
  alt: Liver,
  ggt: Liver,
  triglycerides: Droplets,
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
  [/pregnancy/i, QUESTION_ICONS.gestational_diabetes],
  [/early heart/i, QUESTION_ICONS.family_heart],
  [/family/i, QUESTION_ICONS.family_diabetes],
  [/diabetes/i, QUESTION_ICONS.diabetes],
  [/smoking/i, QUESTION_ICONS.smoking],
  [/pulse/i, QUESTION_ICONS.pulse],
  [/^(alt|ggt)$/i, QUESTION_ICONS.alt],
  [/triglycerides/i, QUESTION_ICONS.triglycerides],
  [/physical/i, QUESTION_ICONS.physical_activity],
]

export function factorIcon(name: string): LucideIcon {
  return FACTOR_ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? Activity
}
