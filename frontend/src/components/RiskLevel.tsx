import type { RiskCategory } from '../api/types'
import { t } from '../i18n'
import { RISK_BADGE_CLASSES, RISK_CATEGORY_LABELS, RISK_SYMBOLS } from '../risk/format'

const LEVELS: RiskCategory[] = ['low', 'moderate', 'high', 'very_high']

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

/**
 * The four levels side by side with the current one filled. It shows where the
 * level sits among the others; the badge next to it says the same in words.
 */
export function RiskScale({ category }: { category: RiskCategory }) {
  return (
    <div className="risk-scale" aria-hidden="true">
      {LEVELS.map((level) => (
        <span
          key={level}
          className={`risk-scale__level${
            level === category ? ` is-current ${RISK_BADGE_CLASSES[level]}` : ''
          }`}
        >
          {RISK_SYMBOLS[level]}
        </span>
      ))}
    </div>
  )
}
