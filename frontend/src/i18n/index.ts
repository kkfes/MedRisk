import { useSyncExternalStore } from 'react'
import { en } from './en'
import type { TranslationKey } from './en'
import { ru } from './ru'

export type { TranslationKey } from './en'

/**
 * The available languages (FR-12). Another one needs a dictionary with the same
 * keys, an entry here and one in `LOCALES`, but no change in the components.
 */
export const dictionaries: Record<Locale, Record<TranslationKey, string>> = { en, ru }

export type Locale = 'en' | 'ru'

/** The languages of the switch: the short label and the name in the language itself. */
export const LOCALES: Array<{ id: Locale; label: string; name: string }> = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'ru', label: 'RU', name: 'Русский' },
]

const STORAGE_KEY = 'medrisk.locale'

/** The saved choice, then the language of the browser. Kazakh readers get Russian for now. */
export function detectLocale(saved: string | null, languages: readonly string[]): Locale {
  if (saved === 'en' || saved === 'ru') {
    return saved
  }
  for (const language of languages) {
    const code = language.toLowerCase().split('-')[0]
    if (code === 'ru' || code === 'kk') return 'ru'
    if (code === 'en') return 'en'
  }
  return 'en'
}

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    // Some browsers block the storage; the language then lasts until a reload.
    return null
  }
}

let current: Locale = detectLocale(readSaved(), navigator.languages ?? [navigator.language])
const listeners = new Set<() => void>()
document.documentElement.lang = current

export function getLocale(): Locale {
  return current
}

export function setLocale(locale: Locale): void {
  if (locale === current) return
  current = locale
  document.documentElement.lang = locale
  try {
    window.localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // See readSaved.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * The current language. `t` reads the language when it is called, so whatever
 * shows text has to render again after a change: the shell calls this hook and
 * uses the language as the `key` of the page.
 */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale)
}

/** A number with the decimal sign of the language: 5.9 in English, 5,9 in Russian. */
export function formatNumber(value: number | string): string {
  return current === 'ru' ? String(value).replace('.', ',') : String(value)
}

const russianYears = new Intl.PluralRules('ru')

/** An age with its unit: 52 years, 52 года, 45 лет. */
export function formatYears(years: number): string {
  if (current === 'en') return `${years} ${en['unit.years']}`
  const form = russianYears.select(years)
  return `${years} ${form === 'one' ? 'год' : form === 'few' ? 'года' : ru['unit.years']}`
}

/**
 * Translates a key into the current language. Placeholders of the form `{name}`
 * are replaced by the given values.
 */
export function t(key: TranslationKey, values?: Record<string, string | number>): string {
  const template: string = dictionaries[current][key]
  if (!values) {
    return template
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    if (!(name in values)) return match
    const value = values[name]
    return typeof value === 'number' ? formatNumber(value) : value
  })
}
