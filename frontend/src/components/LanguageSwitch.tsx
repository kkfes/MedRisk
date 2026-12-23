import { LOCALES, setLocale, t, useLocale } from '../i18n'

/** The choice of the language (FR-12). It is kept in this browser. */
export function LanguageSwitch() {
  const locale = useLocale()
  return (
    <div className="language" role="group" aria-label={t('app.language')} data-locale={locale}>
      {LOCALES.map(({ id, label, name }) => (
        <button
          key={id}
          type="button"
          lang={id}
          title={name}
          aria-label={name}
          aria-pressed={id === locale}
          onClick={() => setLocale(id)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
