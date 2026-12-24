import type { RiskTarget } from '../api/types'
import { formatNumber, formatYears, getLocale, type Locale } from './index'
import { serverKk } from './serverText.kk'
import { serverRu } from './serverText.ru'

/**
 * The translation of the sentences the service writes (`src/app/services/risk.py`).
 *
 * The service answers in English and stores its texts with the assessment, so an
 * old record and a fresh one are both translated here, and a change of the
 * language needs no new request. The texts are templates with a few numbers; one
 * that is not known is shown as it came. `tests/unit/test_site_texts.py` fails
 * when the service gets a sentence that is missing here.
 */
export interface ServerWords {
  /** Whole sentences and names. */
  texts: Record<string, string>
  diseases: Record<string, string>
  /** The names in the example sentence of the demo mode. */
  exampleDiseases: Record<string, string>
  positions: Record<string, string>
  units: Record<string, string>
  /** `percent` is `null` for less than one percent. */
  summary: (disease: string, percent: string | null, position: string) => string
  /** Without the full stop: a unit can end with one. */
  value: (value: string, mean: string) => string
  outside: (name: string, low: string, high: string) => string
  survey: (from: string, to: string) => string
  example: (disease: string, percent: string) => string
}

const WORDS: Record<Locale, ServerWords | null> = { en: null, ru: serverRu, kk: serverKk }

/** The unit of a measurement in the current language. */
export function unitText(unit: string): string {
  return WORDS[getLocale()]?.units[unit] ?? unit
}

function valueText(value: string, unit: string): string {
  return unit === 'years' ? formatYears(Number(value)) : `${formatNumber(value)} ${unitText(unit)}`
}

type Pattern = [RegExp, (words: ServerWords, ...groups: string[]) => string | null]

const PATTERNS: Pattern[] = [
  [
    /^Among adults with similar answers in a large health survey in the USA, about (?:(less than 1)|(\d+)) % already had (.+)\. This estimate is (.+) of all participants\. It does not say what will happen in the future\.$/,
    ({ diseases, positions, summary }, less, percent, disease, position) =>
      diseases[disease] && positions[position]
        ? summary(diseases[disease], less ? null : percent, positions[position])
        : null,
  ],
  [
    /^Your value is ([\d.]+) (.+), the survey average is ([\d.]+) (.+)\.$/,
    (words, value, unit, mean, meanUnit) =>
      words.value(valueText(value, unit), valueText(mean, meanUnit)).replace(/\.?$/, '.'),
  ],
  [
    /^(.+) is outside the range of the study data \(([\d.]+) to ([\d.]+)\), so the estimate is less reliable\.$/,
    ({ texts, outside }, name, low, high) => (texts[name] ? outside(texts[name], low, high) : null),
  ],
  [/^NHANES (\d{4}) to March (\d{4})$/, ({ survey }, from, to) => survey(from, to)],
  [
    /^Example summary: the (.+) risk is shown at (\d+) %\. In the real service this sentence is generated from the model output\.$/,
    ({ exampleDiseases, example }, target, percent) =>
      exampleDiseases[target] ? example(exampleDiseases[target], percent) : null,
  ],
]

/** The text in the current language, or `null` when there is no translation. */
export function translateServerText(text: string): string | null {
  const words = WORDS[getLocale()]
  if (!words) return null
  if (Object.hasOwn(words.texts, text)) {
    return words.texts[text]
  }
  for (const [pattern, build] of PATTERNS) {
    const match = pattern.exec(text)
    if (match) {
      return build(words, ...match.slice(1))
    }
  }
  return null
}

/** A sentence of the service in the current language. */
export function serverText(text: string): string {
  return translateServerText(text) ?? text
}

/** The name of a headline metric, for example `cvd_auc`. */
export function metricName(name: string, targetTitle: (target: RiskTarget) => string): string {
  const match = /^(cvd|t2d|ckd|fld)_(auc|brier)$/.exec(name)
  if (!match) return name
  return `${targetTitle(match[1] as RiskTarget)}, ${match[2] === 'auc' ? 'ROC-AUC' : 'Brier'}`
}
