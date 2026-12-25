import { formatNumber } from './index'
import type { ServerWords } from './serverText'

/** The sentences of the service in Kazakh, see `serverText.ts`. */
export const serverKk: ServerWords = {
  texts: {
    'This is a statistical estimate from an educational research project, not a diagnosis and not medical advice. Discuss questions about your health with a doctor.':
      'Бұл оқу-зерттеу жобасының статистикалық бағалауы, диагноз да, медициналық кеңес те емес. Денсаулығыңызға қатысты сұрақтарды дәрігермен талқылаңыз.',
    'The model does not use your fasting glucose. A value of 7.0 mmol/L or more should be checked by a doctor, whatever this estimate says.':
      'Модель ашқарынға глюкозаңызды ескермейді. Мән 7,0 ммоль/л немесе одан жоғары болса, бұл бағалау не көрсетсе де, дәрігерге бару керек.',
    'You already have a diagnosis of diabetes. The model does not take it into account, so follow your doctor and not this estimate.':
      'Сізде «диабет» диагнозы бұрыннан бар. Модель оны ескермейді, сондықтан бұл бағалауға емес, дәрігеріңіздің айтқанына сүйеніңіз.',
    'For people under 40 the kidney model was hardly better than chance in our test. Only blood and urine tests can show how your kidneys work.':
      '40 жасқа дейінгі адамдар үшін бүйрек моделі біздің тексеруімізде кездейсоқ болжамнан айтарлықтай жақсы болған жоқ. Бүйректің қалай жұмыс істейтінін тек қан мен зәр талдаулары көрсетеді.',
    'In the survey, people with this answer had the disease more often.':
      'Зерттеуде осындай жауап берген адамдар жиірек ауырған.',
    'In the survey, people with this answer had the disease less often.':
      'Зерттеуде осындай жауап берген адамдар сирегірек ауырған.',

    Age: 'Жас',
    Sex: 'Жыныс',
    'Body mass index': 'Дене салмағының индексі',
    'Systolic blood pressure': 'Жоғарғы (систолалық) қысым',
    'Total cholesterol': 'Жалпы холестерин',
    'HDL cholesterol': 'ТЖЛП холестерині (HDL)',
    'Diagnosed high blood pressure': '«Гипертония» диагнозы',
    'Diagnosed diabetes': '«Диабет» диагнозы',
    Smoking: 'Темекі шегу',
    'Family history': 'Отбасындағы аурулар',
    'Diabetes in the family': 'Отбасындағы диабет',
    'Early heart disease in the family': 'Отбасындағы ерте жүрек ауруы',
    'Diabetes in a pregnancy': 'Жүктілік кезіндегі диабет',
    'Resting pulse': 'Тыныш күйдегі тамыр соғысы',
    ALT: 'АЛТ',
    GGT: 'ГГТ',
    Triglycerides: 'Триглицеридтер',
    'Your fasting glucose says more than this estimate. In the survey, fewer than 1 % of the people with such a value and without a diagnosis had diabetes.':
      'Ашқарынға глюкозаңыз бұл бағалаудан көбірек айтады. Зерттеуде мұндай мәні бар, диагнозы жоқ адамдардың 1 %-дан азында диабет болған.',
    'Your fasting glucose says more than this estimate. It is above the normal range, but below the range of diabetes.':
      'Ашқарынға глюкозаңыз бұл бағалаудан көбірек айтады. Ол нормадан жоғары, бірақ диабет шегінен төмен.',
    'Physical activity': 'Дене белсенділігі',

    /* The demo mode (src/api/mock.ts). */
    'Illustrative example produced by the mock adapter. These values are fixed examples and are not calculated from your answers. This is not a diagnosis and not medical advice.':
      'Бұл демо-режимдегі шартты мысал. Мәндер алдын ала берілген және жауаптарыңыз бойынша есептелмеген. Бұл диагноз да, медициналық кеңес те емес.',
    'Example factor: age': 'Фактор мысалы: жас',
    'Example factor: systolic blood pressure': 'Фактор мысалы: жоғарғы қысым',
    'Example factor: total cholesterol': 'Фактор мысалы: жалпы холестерин',
    'Example factor: family history': 'Фактор мысалы: отбасындағы аурулар',
    'Example factor: physical activity': 'Фактор мысалы: дене белсенділігі',
    'Example factor: smoking status': 'Фактор мысалы: темекі шегу',
    'example dataset A (illustrative)': 'A деректер жиынының мысалы (шартты)',
    'example dataset B (illustrative)': 'B деректер жиынының мысалы (шартты)',
  },
  diseases: {
    'a cardiovascular disease (heart disease or stroke)':
      'жүрек-қан тамырлары ауруы (соның ішінде инсульт)',
    'diabetes, diagnosed or not': 'анықталған немесе анықталмаған қант диабеті',
    'signs of chronic kidney disease in their blood or urine':
      'қан немесе зәр талдауларында созылмалы бүйрек ауруының белгілері',
    'fatty liver disease on an ultrasound examination':
      'ультрадыбыстық зерттеу бойынша бауырдың майлы ауруы',
  },
  exampleDiseases: {
    cardiovascular: 'жүрек-қан тамырлары аурулары',
    'type 2 diabetes': '2-типті қант диабеті',
    'kidney disease': 'бүйрек ауруы',
    'fatty liver': 'бауырдың майлы ауруы',
  },
  positions: {
    'in the lowest quarter': 'ең төменгі ширегіне',
    'in the second lowest quarter': 'төменнен екінші ширегіне',
    'in the second highest quarter': 'жоғарыдан екінші ширегіне',
    'in the highest quarter': 'ең жоғарғы ширегіне',
  },
  units: {
    'kg/m²': 'кг/м²',
    mmHg: 'мм сын. бағ.',
    'beats/min': 'соғу/мин',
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
    'U/L': 'бірл/л',
    'mIU/L': 'мХБ/л',
    'pg/mL': 'пг/мл',
    'pmol/L': 'пмоль/л',
    'ng/dL': 'нг/дл',
    'mm/h': 'мм/сағ',
    '10⁹/L': '10⁹/л',
    '10¹²/L': '10¹²/л',
  },
  summary: (disease, percent, position) =>
    'АҚШ-тағы үлкен денсаулық зерттеуінде жауаптары сіздікіне ұқсас ересектердің ' +
    `${percent === null ? '1 %-ынан азында' : `шамамен ${percent} %-ында`} ${disease} бұрыннан ` +
    `болған. Бұл бағалау барлық қатысушылардың ${position} кіреді. Ол болашақта не болатынын ` +
    'айтпайды.',
  value: (value, mean) => `Сіздің мәніңіз: ${value}, зерттеудегі орташа мән: ${mean}`,
  outside: (name, low, high) =>
    `${name}: мән зерттеу деректерінің шегінен тыс (${formatNumber(low)} – ` +
    `${formatNumber(high)}), сондықтан бағалаудың сенімділігі төмен.`,
  survey: (from, to) => `NHANES, ${from} жылдан ${to} жылғы наурызға дейін`,
  example: (disease, percent) =>
    `Қорытынды мысалы: ${disease}, көрсетілген қауіп ${percent} %. ` +
    'Нақты сервисте бұл сөйлем модельдің нәтижесі бойынша құрылады.',
}
