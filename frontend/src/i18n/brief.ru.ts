import type { briefEn } from './brief'

export const briefRu: Record<keyof typeof briefEn, string> = {
  'brief.label': 'Коротко',
  'brief.outside': 'Вне нормы',
  'brief.more': 'ещё {count}',
  'brief.together': 'Что видно вместе',
  'brief.when': 'Когда к врачу',
  'brief.today': 'Сегодня',
  'brief.tomorrow': 'Сегодня или завтра',
  'brief.days': 'В ближайшие дни',
  'brief.medicines':
    'Позвоните врачу сегодня: лекарства, которые вы отметили, не рекомендуют при беременности.',
  'brief.no_rush':
    'Покажите врачу показатели вне нормы. Что делать с каждым, написано в объяснениях ниже.',
  'brief.rest': 'Что делать с остальными показателями, написано ниже.',
  'brief.care': 'Учтите',
  'brief.affected': 'Еда, болезнь или лекарства могли изменить: {list}.',
  'brief.noted': 'В норме, но из-за вашей болезни прочитайте пояснение: {list}.',
  'brief.unjudged': 'Показателей без оценки: {count}. Они есть в таблице ниже.',
  'brief.answer': 'Вас что-то беспокоит?',

  'brief.raises': 'Что повышает их сильнее всего',
  'brief.start': 'С чего начать',
  'brief.warnings': 'Относитесь осторожно к оценке: {list}. Причина указана ниже.',
  'brief.report_ask':
    'Оценки не учитывают, как вы себя чувствуете сейчас.',
}
