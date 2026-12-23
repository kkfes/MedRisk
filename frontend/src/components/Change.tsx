import { ArrowDown, ArrowUp, Equal } from 'lucide-react'
import { t } from '../i18n'

/**
 * The change of an estimate as an arrow and words. It has one neutral colour on
 * purpose: a lower number is not a proof of better health.
 */
export function Change({ points }: { points: number }) {
  const Icon = points > 0 ? ArrowUp : points < 0 ? ArrowDown : Equal
  return (
    <span className="change">
      <Icon aria-hidden="true" />
      {points === 0
        ? t('change.same')
        : t(points > 0 ? 'change.up' : 'change.down', { points: Math.abs(points) })}
    </span>
  )
}
