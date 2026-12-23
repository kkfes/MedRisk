import { t } from '../i18n'
import type { LabStatus } from '../labs/interpret'

const STATUS_SYMBOLS: Record<LabStatus, string> = { low: '▼', normal: '●', high: '▲' }
const STATUS_CLASSES: Record<LabStatus, string> = {
  low: 'risk-badge--high',
  normal: 'risk-badge--low',
  high: 'risk-badge--high',
}

export function LabStatusBadge({ status }: { status: LabStatus | null }) {
  if (!status) return <>{t('labs.status_none')}</>
  return (
    <span className={`risk-badge ${STATUS_CLASSES[status]}`}>
      <span className="risk-badge__symbol" aria-hidden="true">
        {STATUS_SYMBOLS[status]}
      </span>
      {t(`labs.status_${status}`)}
    </span>
  )
}
