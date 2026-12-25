import { Brain, HeartPulse, Microscope, Ribbon, ShieldPlus, TestTube, Wind, type LucideIcon } from 'lucide-react'
import type { ScreeningId } from './rules'

/** The icons are decoration: every one stands next to its word. */
export const SCREENING_ICONS: Record<ScreeningId, LucideIcon> = {
  heart: HeartPulse,
  stroke: Brain,
  breast: Ribbon,
  cervix: Microscope,
  colon: TestTube,
  lung: Wind,
  hepatitis: ShieldPlus,
}
