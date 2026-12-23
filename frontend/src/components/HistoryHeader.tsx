import { ClipboardList, FlaskConical } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { t } from '../i18n'

/** The title of the history and the links to its two parts: the risks and the lab results. */
export function HistoryHeader({ intro }: { intro: string }) {
  return (
    <>
      <h1>{t('nav.history')}</h1>
      <nav className="tabs" aria-label={t('history.parts')}>
        <NavLink to="/history" end>
          <ClipboardList aria-hidden="true" />
          {t('history.part_risks')}
        </NavLink>
        <NavLink to="/history/labs">
          <FlaskConical aria-hidden="true" />
          {t('history.part_labs')}
        </NavLink>
      </nav>
      <p className="lead">{intro}</p>
    </>
  )
}
