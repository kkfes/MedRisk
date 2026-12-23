import type { CSSProperties, ReactNode } from 'react'

const RADIUS = 52

/**
 * A circle that fills up to a share of 0…1, with its content in the middle. The
 * drawing is hidden from screen readers, so the content has to say the value.
 */
export function Ring({
  share,
  tone,
  children,
}: {
  share: number
  /** Picks the colour: a risk level or `brand`. */
  tone: 'low' | 'moderate' | 'high' | 'very_high' | 'brand'
  children: ReactNode
}) {
  const filled = Math.min(1, Math.max(0, share)) * 100
  return (
    <div className={`ring ring--${tone}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="ring__track" cx="60" cy="60" r={RADIUS} />
        {filled > 0 ? (
          <circle
            className="ring__value"
            cx="60"
            cy="60"
            r={RADIUS}
            pathLength={100}
            strokeDasharray={`${filled} 200`}
            style={{ '--ring-filled': filled } as CSSProperties}
          />
        ) : null}
      </svg>
      <div className="ring__content">{children}</div>
    </div>
  )
}
