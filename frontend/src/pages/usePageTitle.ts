import { useEffect } from 'react'
import { t } from '../i18n'

/** Names the browser tab after the page (WCAG 2.4.2). */
export function usePageTitle(page: string): void {
  useEffect(() => {
    document.title = t('app.page_title', { page })
  }, [page])
}
