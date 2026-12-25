import type { ReactNode } from 'react'
import { t, type TranslationKey } from '../i18n'

/** One line of a brief result: what it is about and the answer. */
export function BriefRow({ title, children }: { title: TranslationKey; children: ReactNode }) {
  return (
    <div>
      <dt>{t(title)}</dt>
      <dd>{children}</dd>
    </div>
  )
}
