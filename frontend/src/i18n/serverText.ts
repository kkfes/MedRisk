import type { RiskTarget } from '../api/types'
import { formatNumber, formatYears, getLocale } from './index'

/**
 * The Russian form of the sentences the service writes (`src/app/services/risk.py`).
 *
 * The service answers in English and stores its texts with the assessment, so an
 * old record and a fresh one are both translated here, and a change of the
 * language needs no new request. The texts are templates with a few numbers; one
 * that is not known is shown as it came. `tests/unit/test_site_texts.py` fails
 * when the service gets a sentence that is missing here.
 */
const TEXTS: Record<string, string> = {
  'This is a statistical estimate from an educational research project, not a diagnosis and not medical advice. Discuss questions about your health with a doctor.':
    'Это статистическая оценка из учебного исследовательского проекта, а не диагноз и не медицинский совет. Вопросы о своём здоровье обсудите с врачом.',
  'The model does not use your fasting glucose. A value of 7.0 mmol/L or more should be checked by a doctor, whatever this estimate says.':
    'Модель не учитывает вашу глюкозу натощак. Со значением 7,0 ммоль/л или выше нужно обратиться к врачу, что бы ни показала эта оценка.',
  'You already have a diagnosis of diabetes. The model does not take it into account, so follow your doctor and not this estimate.':
    'У вас уже есть диагноз «диабет». Модель его не учитывает, поэтому ориентируйтесь на своего врача, а не на эту оценку.',
  'For people under 40 the kidney model was hardly better than chance in our test. Only blood and urine tests can show how your kidneys work.':
    'Для людей младше 40 лет модель почек в нашей проверке почти не отличалась от случайного угадывания. Как работают почки, покажут только анализы крови и мочи.',
  'In the survey, people with this answer had the disease more often.':
    'В исследовании люди с таким ответом болели чаще.',
  'In the survey, people with this answer had the disease less often.':
    'В исследовании люди с таким ответом болели реже.',

  Age: 'Возраст',
  Sex: 'Пол',
  'Body mass index': 'Индекс массы тела',
  'Systolic blood pressure': 'Верхнее давление',
  'Total cholesterol': 'Общий холестерин',
  'HDL cholesterol': 'Холестерин ЛПВП',
  'Diagnosed high blood pressure': 'Диагноз «гипертония»',
  'Diagnosed diabetes': 'Диагноз «диабет»',
  Smoking: 'Курение',
  'Family history': 'Семейная история',
  'Physical activity': 'Физическая активность',

  /* The demo mode (src/api/mock.ts). */
  'Illustrative example produced by the mock adapter. These values are fixed examples and are not calculated from your answers. This is not a diagnosis and not medical advice.':
    'Это условный пример из демо-режима. Значения заданы заранее и не рассчитаны по вашим ответам. Это не диагноз и не медицинский совет.',
  'Example factor: age': 'Пример фактора: возраст',
  'Example factor: systolic blood pressure': 'Пример фактора: верхнее давление',
  'Example factor: total cholesterol': 'Пример фактора: общий холестерин',
  'Example factor: family history': 'Пример фактора: семейная история',
  'Example factor: physical activity': 'Пример фактора: физическая активность',
  'Example factor: smoking status': 'Пример фактора: курение',
  'example dataset A (illustrative)': 'пример набора данных A (условный)',
  'example dataset B (illustrative)': 'пример набора данных B (условный)',
}

const DISEASES: Record<string, string> = {
  'a cardiovascular disease (heart disease or stroke)':
    'болезни сердца и сосудов (в том числе инсульт) уже были',
  'diabetes, diagnosed or not': 'диабет, выявленный или нет, уже был',
  'signs of chronic kidney disease in their blood or urine':
    'признаки хронической болезни почек в анализах крови или мочи уже были',
  'fatty liver disease on an ultrasound examination':
    'жировая болезнь печени по данным ультразвука уже была',
}

/** The names in the example sentence of the demo mode. */
const EXAMPLE_DISEASES: Record<string, string> = {
  cardiovascular: 'болезней сердца и сосудов',
  'type 2 diabetes': 'диабета 2 типа',
  'kidney disease': 'болезни почек',
  'fatty liver': 'жировой болезни печени',
}

const POSITIONS: Record<string, string> = {
  'in the lowest quarter': 'в самую низкую четверть',
  'in the second lowest quarter': 'во вторую снизу четверть',
  'in the second highest quarter': 'во вторую сверху четверть',
  'in the highest quarter': 'в самую высокую четверть',
}

const UNITS: Record<string, string> = {
  'kg/m²': 'кг/м²',
  mmHg: 'мм рт. ст.',
  'mmol/L': 'ммоль/л',
  'µmol/L': 'мкмоль/л',
  'nmol/L': 'нмоль/л',
  'g/L': 'г/л',
  'g/dL': 'г/дл',
  'mg/dL': 'мг/дл',
  'mg/L': 'мг/л',
  fL: 'фл',
  pg: 'пг',
  'ng/mL': 'нг/мл',
  'µg/L': 'мкг/л',
  'µg/dL': 'мкг/дл',
  'U/L': 'Ед/л',
  'mIU/L': 'мМЕ/л',
  'mm/h': 'мм/ч',
  '10⁹/L': '10⁹/л',
  '10¹²/L': '10¹²/л',
}

/** The unit of a measurement in the current language. */
export function unitText(unit: string): string {
  return getLocale() === 'ru' ? (UNITS[unit] ?? unit) : unit
}

function valueText(value: string, unit: string): string {
  return unit === 'years' ? formatYears(Number(value)) : `${formatNumber(value)} ${unitText(unit)}`
}

type Pattern = [RegExp, (...groups: string[]) => string | null]

const PATTERNS: Pattern[] = [
  [
    /^Among adults with similar answers in a large health survey in the USA, about (?:(less than 1)|(\d+)) % already had (.+)\. This estimate is (.+) of all participants\. It does not say what will happen in the future\.$/,
    (less, percent, disease, position) =>
      DISEASES[disease] && POSITIONS[position]
        ? `В большом исследовании здоровья в США среди взрослых с похожими ответами ${DISEASES[disease]} ` +
          `${less ? 'менее чем у 1' : `примерно у ${percent}`} %. Эта оценка попадает ` +
          `${POSITIONS[position]} среди всех участников. Она не говорит о том, что будет в будущем.`
        : null,
  ],
  [
    /^Your value is ([\d.]+) (.+), the survey average is ([\d.]+) (.+)\.$/,
    (value, unit, mean, meanUnit) =>
      `Ваше значение: ${valueText(value, unit)}, среднее в исследовании: ${valueText(mean, meanUnit)}`.replace(
        /\.?$/,
        '.',
      ),
  ],
  [
    /^(.+) is outside the range of the study data \(([\d.]+) to ([\d.]+)\), so the estimate is less reliable\.$/,
    (name, low, high) =>
      TEXTS[name]
        ? `${TEXTS[name]}: значение за пределами данных исследования (от ${formatNumber(low)} до ` +
          `${formatNumber(high)}), поэтому оценка менее надёжна.`
        : null,
  ],
  [/^NHANES (\d{4}) to March (\d{4})$/, (from, to) => `NHANES, с ${from} года по март ${to}`],
  [
    /^Example summary: the (.+) risk is shown at (\d+) %\. In the real service this sentence is generated from the model output\.$/,
    (target, percent) =>
      EXAMPLE_DISEASES[target]
        ? `Пример вывода: риск ${EXAMPLE_DISEASES[target]} показан как ${percent} %. ` +
          'В настоящем сервисе это предложение строится по результату модели.'
        : null,
  ],
]

/** The Russian text, or `null` when the sentence is not known. */
export function translateServerText(text: string): string | null {
  if (Object.hasOwn(TEXTS, text)) {
    return TEXTS[text]
  }
  for (const [pattern, build] of PATTERNS) {
    const match = pattern.exec(text)
    if (match) {
      return build(...match.slice(1))
    }
  }
  return null
}

/** A sentence of the service in the current language. */
export function serverText(text: string): string {
  return getLocale() === 'ru' ? (translateServerText(text) ?? text) : text
}

/** The name of a headline metric, for example `cvd_auc`. */
export function metricName(name: string, targetTitle: (target: RiskTarget) => string): string {
  const match = /^(cvd|t2d|ckd|fld)_(auc|brier)$/.exec(name)
  if (!match) return name
  return `${targetTitle(match[1] as RiskTarget)}, ${match[2] === 'auc' ? 'ROC-AUC' : 'Brier'}`
}
