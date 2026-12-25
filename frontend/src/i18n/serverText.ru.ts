import { formatNumber } from './index'
import type { ServerWords } from './serverText'

/** The sentences of the service in Russian, see `serverText.ts`. */
export const serverRu: ServerWords = {
  texts: {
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
    'Diabetes in the family': 'Диабет в семье',
    'Early heart disease in the family': 'Ранняя болезнь сердца в семье',
    'Diabetes in a pregnancy': 'Диабет во время беременности',
    'Resting pulse': 'Пульс в покое',
    ALT: 'АЛТ',
    GGT: 'ГГТ',
    Triglycerides: 'Триглицериды',
    'Your fasting glucose says more than this estimate. In the survey, fewer than 1 % of the people with such a value and without a diagnosis had diabetes.':
      'Ваша глюкоза натощак говорит больше, чем эта оценка. В исследовании среди людей с таким значением и без диагноза диабет был менее чем у 1 %.',
    'Your fasting glucose says more than this estimate. It is above the normal range, but below the range of diabetes.':
      'Ваша глюкоза натощак говорит больше, чем эта оценка. Она выше нормы, но ниже границы диабета.',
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
  },
  diseases: {
    'a cardiovascular disease (heart disease or stroke)':
      'болезни сердца и сосудов (в том числе инсульт) уже были',
    'diabetes, diagnosed or not': 'диабет, выявленный или нет, уже был',
    'signs of chronic kidney disease in their blood or urine':
      'признаки хронической болезни почек в анализах крови или мочи уже были',
    'fatty liver disease on an ultrasound examination':
      'жировая болезнь печени по данным ультразвука уже была',
  },
  exampleDiseases: {
    cardiovascular: 'болезней сердца и сосудов',
    'type 2 diabetes': 'диабета 2 типа',
    'kidney disease': 'болезни почек',
    'fatty liver': 'жировой болезни печени',
  },
  positions: {
    'in the lowest quarter': 'в самую низкую четверть',
    'in the second lowest quarter': 'во вторую снизу четверть',
    'in the second highest quarter': 'во вторую сверху четверть',
    'in the highest quarter': 'в самую высокую четверть',
  },
  units: {
    'kg/m²': 'кг/м²',
    mmHg: 'мм рт. ст.',
    'beats/min': 'уд/мин',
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
    'mL/min/1.73 m²': 'мл/мин/1,73 м²',
    'U/L': 'Ед/л',
    'mIU/L': 'мМЕ/л',
    'pg/mL': 'пг/мл',
    'pmol/L': 'пмоль/л',
    'ng/dL': 'нг/дл',
    'mm/h': 'мм/ч',
    '10⁹/L': '10⁹/л',
    '10¹²/L': '10¹²/л',
  },
  summary: (disease, percent, position) =>
    `В большом исследовании здоровья в США среди взрослых с похожими ответами ${disease} ` +
    `${percent === null ? 'менее чем у 1' : `примерно у ${percent}`} %. Эта оценка попадает ` +
    `${position} среди всех участников. Она не говорит о том, что будет в будущем.`,
  value: (value, mean) => `Ваше значение: ${value}, среднее в исследовании: ${mean}`,
  outside: (name, low, high) =>
    `${name}: значение за пределами данных исследования (от ${formatNumber(low)} до ` +
    `${formatNumber(high)}), поэтому оценка менее надёжна.`,
  survey: (from, to) => `NHANES, с ${from} года по март ${to}`,
  example: (disease, percent) =>
    `Пример вывода: риск ${disease} показан как ${percent} %. ` +
    'В настоящем сервисе это предложение строится по результату модели.',
}
