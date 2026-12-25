import { CircleCheckBig, History, Stethoscope } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { t } from '../i18n'
import { useLabs } from '../labs/store'

/** Above the result of a report that a laboratory sent: where it is from, what else is ready (FR-31). */
export function LabArrival() {
  const [labs] = useLabs()
  const location = useLocation()
  const ref = useRef<HTMLDivElement>(null)
  const isFromLaboratory = Boolean(labs.saved?.receivedFrom)
  const hasJustOpened = isFromLaboratory && location.state?.arrived === true

  // The result stands below the form for a file. The shell moves to the start of a new page
  // first, so this waits for the next frame.
  useEffect(() => {
    if (!hasJustOpened) return
    const frame = requestAnimationFrame(() => {
      ref.current?.focus({ preventScroll: true })
      ref.current?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [hasJustOpened])

  if (!isFromLaboratory) return null
  return (
    <div className="notice labs-result lab-arrival" ref={ref} tabIndex={-1}>
      <CircleCheckBig aria-hidden="true" />
      <div>
        <p>{t('laboratory.arrived')}</p>
        <p className="actions">
          <Link className="btn btn--secondary btn--small" to="/history/labs">
            <History aria-hidden="true" />
            {t('laboratory.compare')}
          </Link>
          <Link className="btn btn--secondary btn--small" to="/doctor">
            <Stethoscope aria-hidden="true" />
            {t('doctor.open')}
          </Link>
        </p>
      </div>
    </div>
  )
}
