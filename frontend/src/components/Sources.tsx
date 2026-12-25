import { BookOpenCheck } from 'lucide-react'
import { getLocale, t } from '../i18n'
import { SOURCES, type SourceId } from '../sources'

/** The sources of the text above (FR-21). A page in another language says so. */
export function Sources({ ids }: { ids: SourceId[] }) {
  if (ids.length === 0) return null
  return (
    <div className="sources">
      <BookOpenCheck aria-hidden="true" />
      <p>{t('sources.label')}</p>
      <ul>
        {[...new Set(ids)].map((id) => {
          const { label, language, url } = SOURCES[id]
          return (
            <li key={id}>
              <a href={url} target="_blank" rel="noreferrer">
                {t(label)}
              </a>
              {language === getLocale() ? null : (
                <>
                  {' '}
                  <span>({t(`sources.in_${language}`)})</span>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
