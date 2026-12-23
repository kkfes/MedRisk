import type { RiskCategory, RiskTarget } from '../api/types'
import { t } from '../i18n'
import {
  RISK_BADGE_CLASSES,
  RISK_CATEGORY_LABELS,
  RISK_SYMBOLS,
  formatProbability,
} from '../risk/format'
import { TARGET_ICONS } from './icons'
import { Ring } from './Ring'

/** The category of a risk as a symbol and a word. */
export function RiskBadge({ category }: { category: RiskCategory }) {
  return (
    <span className={`risk-badge ${RISK_BADGE_CLASSES[category]}`}>
      <span className="risk-badge__symbol" aria-hidden="true">
        {RISK_SYMBOLS[category]}
      </span>
      {t(RISK_CATEGORY_LABELS[category])}
    </span>
  )
}

/** A risk as a circle that is filled to its percentage, with the number inside. */
export function RiskRing({
  target,
  probability,
  category,
}: {
  target: RiskTarget
  probability: number
  category: RiskCategory
}) {
  const Icon = TARGET_ICONS[target]
  return (
    <Ring share={probability} tone={category}>
      <Icon className={`ring__icon ring__icon--${target}`} aria-hidden="true" />
      <p className="risk-value">
        <span className="visually-hidden">{t('report.risk_value_label')}: </span>
        <span>{formatProbability(probability)}</span>
      </p>
    </Ring>
  )
}
