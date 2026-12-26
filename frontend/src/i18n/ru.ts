import { score2Ru } from './score2.ru'
import { adviceRu } from './advice.ru'
import { briefRu } from './brief.ru'
import { complaintsRu } from './complaints.ru'
import { conditionsRu } from './conditions.ru'
import { knownRu } from './known.ru'
import { doctorSheetRu } from './doctorSheet.ru'
import type { TranslationKey } from './en'
import { installRu } from './install.ru'
import { labsRu } from './labs.ru'
import { laboratoryRu } from './laboratory.ru'
import { linksRu } from './links.ru'
import { signsRu } from './signs.ru'
import { urgentRu } from './urgent.ru'
import { variationRu } from './variation.ru'
import { screeningsRu } from './screenings.ru'
import { labsReferenceRu } from './labsReference.ru'
import { sourcesRu } from './sources.ru'
import { whatIfRu } from './whatIf.ru'

/** Russian translation table (FR-12), with the keys of `en.ts` in the same order. */
export const ru: Record<TranslationKey, string> = {
  ...briefRu,
  ...labsRu,
  ...labsReferenceRu,
  ...complaintsRu,
  ...conditionsRu,
  ...knownRu,
  ...installRu,
  ...laboratoryRu,
  ...linksRu,
  ...signsRu,
  ...whatIfRu,
  ...score2Ru,
  ...urgentRu,
  ...variationRu,
  ...screeningsRu,
  ...sourcesRu,
  ...doctorSheetRu,
  ...adviceRu,

  /* ------------------------------------------------------------------ app */
  'app.name': 'MedRisk',
  'app.skip_to_content': 'Перейти к содержанию',
  'app.main_navigation': 'Основное меню',
  'app.footer_note':
    'MedRisk создан как дипломный проект и помогает разобраться в рисках для здоровья. Он ' +
    'оценивает риск и объясняет, какие факторы на него влияют. Он не ставит диагноз, не назначает ' +
    'лечение и не заменяет консультацию врача.',
  'app.mock_notice':
    'Демо-режим: значения риска взяты для примера и не рассчитаны по вашим ответам. ' +
    'Аккаунты и результаты хранятся только в этом браузере.',
  'app.page_title': '{page} | MedRisk',
  'app.language': 'Язык',
  'app.install_link': 'Установить приложение и включить напоминание',

  /* ----------------------------------------------------------- api errors */
  'error.unreachable': 'Сервис MedRisk недоступен. Попробуйте позже.',
  'error.sign_in': 'Войдите, чтобы увидеть свои результаты.',
  'error.forbidden': 'Это действие недоступно для вашего аккаунта.',
  'error.not_found': 'Запись не найдена.',
  'error.invalid': 'Некоторые значения не приняты. Проверьте свои ответы.',
  'error.too_many_minutes': 'Слишком много попыток. Попробуйте снова через {minutes} мин.',
  'error.too_many': 'Слишком много попыток. Попробуйте позже.',
  'error.unavailable': 'Сервис MedRisk временно недоступен. Попробуйте позже.',
  'error.other': 'Запрос не выполнен (HTTP {status}).',
  'error.own_account': 'Нельзя отключить собственный аккаунт.',
  'error.demo_insecure':
    'Демо-аккаунты работают только по https или на localhost. Вы можете продолжить без аккаунта.',

  /* ------------------------------------------------------------ navigation */
  'nav.home': 'Главная',
  'nav.assessment': 'Оценка риска',
  'nav.labs': 'Анализы',
  'nav.history': 'История',
  'nav.admin': 'Админ',
  'nav.sign_in': 'Войти',
  'nav.register': 'Регистрация',
  'nav.sign_out': 'Выйти',
  'nav.account': 'Ваш аккаунт, {email}',

  /* ------------------------------------------------- accounts and session */
  'auth.login_title': 'Вход',
  'auth.login_intro': 'Откройте сохранённые результаты и следите, как меняется ваш риск.',
  'auth.login_submit': 'Войти',
  'auth.login_other': 'Ещё нет аккаунта?',
  'auth.login_failed': 'Неверная почта или пароль. Проверьте их и попробуйте снова.',
  'auth.deactivated': 'Этот аккаунт отключён. Обратитесь к администратору.',
  'auth.register_title': 'Создать аккаунт',
  'auth.register_intro':
    'С аккаунтом результаты сохраняются, и вы сможете сравнивать их со временем.',
  'auth.register_submit': 'Создать аккаунт',
  'auth.register_other': 'Уже есть аккаунт?',
  'auth.email_taken': 'Аккаунт с этой почтой уже есть. Войдите в него.',
  'auth.from_notice': 'Войдите, чтобы открыть эту страницу.',
  'auth.email_label': 'Электронная почта',
  'auth.email_required': 'Введите электронную почту.',
  'auth.email_invalid': 'Введите почту в формате name@example.com.',
  'auth.password_label': 'Пароль',
  'auth.password_hint': 'Не короче {min} символов.',
  'auth.password_required': 'Введите пароль.',
  'auth.password_short': 'Нужно не меньше {min} символов.',
  'auth.password_long': 'Пароль слишком длинный. Выберите короче.',
  'auth.password_show': 'Показать пароль',
  'auth.password_hide': 'Скрыть пароль',
  'auth.submitting': 'Секунду …',
  'auth.error': 'Не получилось. Попробуйте ещё раз.',
  'auth.guest': 'Продолжить без аккаунта',
  'auth.demo_note':
    'Демо-режим: аккаунт существует только в этом браузере. Не используйте пароль от других ' +
    'сайтов.',
  /* -------------------------------------------------------------- e-mail */
  'email.login_link': 'Войти по коду из письма',
  'email.password_link': 'Войти по паролю',
  'email.login_title': 'Вход по коду',
  'email.login_intro': 'Мы отправим код на почту вашего аккаунта. Пароль не понадобится.',
  'email.get_code': 'Получить код',
  'email.sent': 'Если аккаунт с почтой {email} есть, код уже отправлен. Он действует 10 минут.',
  'email.check_spam': 'Письма нет? Проверьте папку «Спам».',
  'email.code_label': 'Код из письма',
  'email.code_invalid': 'Введите 6 цифр из письма.',
  'email.code_wrong': 'Код неверный или устарел. Проверьте его или запросите новый.',
  'email.code_submit': 'Подтвердить',
  'email.resend': 'Отправить новый код',
  'email.resent': 'Новый код отправлен. Старый больше не действует.',
  'email.other_address': 'Указать другую почту',
  'email.unavailable': 'Сервер сейчас не может отправить письмо. Попробуйте позже.',
  'email.demo': 'В демо-режиме письма не отправляются. Они работают, когда сайт запущен с сервером.',
  'email.send_result': 'Отправить на почту',
  'email.sending': 'Отправляем …',
  'email.result_sent': 'Результат отправлен на {email}.',
  'email.register_intro':
    'Мы отправили код на {email}. Аккаунт появится, когда вы его введёте. Код действует 10 минут.',
  'email.refused': 'Не получилось отправить письмо на этот адрес. Проверьте его или попробуйте позже.',
  'email.confirm_title': 'Подтвердите почту',
  'email.confirm_intro':
    'Результат содержит данные о здоровье, поэтому сначала проверим, что адрес ваш. Мы ' +
    'отправили код на {email}.',

  'session.signed_out': 'Вы вышли из аккаунта.',
  'session.expired': 'Сеанс завершён. Войдите снова, чтобы продолжить.',
  'session.account_deleted': 'Аккаунт и все его записи удалены.',
  'session.dismiss': 'Закрыть',

  /* -------------------------------------------------------------- account */
  'account.title': 'Ваш аккаунт',
  'account.email': 'Электронная почта',
  'account.created': 'Дата создания',
  'account.sections': 'На этой странице',
  'account.count': 'Пройдено оценок',
  'account.empty': 'Пройдите первую оценку. Здесь появятся ваши результаты, графики и сравнения.',
  'account.disclaimer':
    'Это статистические оценки, а не диагноз. Вопросы о своём здоровье обсудите с врачом.',
  'account.latest_title': 'Последний результат',
  'account.latest_since': 'Оценка от {date} в сравнении с предыдущей, от {previous}.',
  'account.latest_first': 'Оценка от {date}. После следующей здесь будет видно, что изменилось.',
  'account.all_records': 'Все записи: {count}',
  'change.up': 'выше на {points} п. п.',
  'change.down': 'ниже на {points} п. п.',
  'change.same': 'без изменений',
  'change.new': 'в прошлом результате не было',
  'chart.label': 'График. {label}: {from} ({from_date}), {to} ({to_date})',
  'chart.one_point': 'График появится со вторым значением.',
  'chart.show_table': 'Показать значения таблицей',
  'compare.title': 'Сравнить два результата',
  'compare.intro': 'Выберите две оценки. Более ранняя всегда показана как «было».',
  'compare.first': 'Первая оценка',
  'compare.second': 'Вторая оценка',
  'compare.other_model':
    'Эти результаты посчитаны разными версиями модели. Часть разницы может быть из-за ' +
    'модели, а не из-за ваших ответов.',
  'compare.caption': 'Было: {before}. Стало: {after}. Разница в процентных пунктах (п. п.).',
  'compare.disease': 'Заболевание',
  'compare.before': 'Было',
  'compare.after': 'Стало',
  'compare.difference': 'Разница',
  'compare.not_comparable': 'есть только в одном результате',
  'compare.answers_title': 'Какие ответы изменились',
  'compare.answers_same': 'Все ответы одинаковые.',
  'compare.drivers_title': 'Что сдвинуло оценку',
  'compare.raised': 'оценка стала выше',
  'compare.lowered': 'оценка стала ниже',
  'compare.driver_share': '{share} % от самого большого изменения',
  'compare.unmatched':
    'Ответ есть только в одном из двух результатов: {list}. Это может объяснять часть разницы.',
  'compare.note':
    'Разница показывает только то, как оценка отозвалась на другие ответы. Она не значит, ' +
    'что лечение помогло, болезнь появилась или прошла.',
  'measure.title': 'Ваши показатели',
  'measure.intro':
    'Значения из ваших анкет. Пунктиром отмечены общие границы для взрослых. Врач может ' +
    'назвать вам другие.',
  'measure.bmi': 'Индекс массы тела',
  'measure.limit.systolic_bp': 'Гипертония: от {high}',
  'measure.limit.between': 'Обычно от {low} до {high}',
  'measure.limit.up_to': 'Обычно до {high}',
  'measure.limit.from': 'Обычно от {low}',
  'measure.skipped': 'Пока не указано: {list}. Заполните это в анкете, и показатель появится здесь.',
  'measure.table': 'Показатели из всех оценок, сначала новые.',

  /* ---------------------------------------------------------------- home */
  'home.title': 'Оцените риск заболеваний',
  'home.intro':
    'Ответьте примерно на 15 вопросов о здоровье. MedRisk оценит риск четырёх распространённых ' +
    'заболеваний и покажет, какие ответы повышают или снижают каждый из них.',
  'home.start': 'Пройти оценку',
  'home.history': 'Открыть историю оценок',
  'home.example_title': 'Пример отчёта',
  'home.example_note': 'Значения придуманы, чтобы показать, как выглядит отчёт.',
  'home.example_factors': 'Что повлияло на результат',
  'home.example_factor_pressure': 'Давление',
  'home.example_factor_age': 'Возраст',
  'home.example_factor_bmi': 'Индекс массы тела',
  'home.example_raises': 'повышает риск',
  'home.example_lowers': 'снижает риск',
  'home.labs_title': 'Есть результаты анализов?',
  'home.labs_text':
    'Откройте PDF из лаборатории и узнайте, какие показатели вне нормы и что с этим делать.',
  'home.labs_link': 'Проверить анализы',
  'home.latest_title': 'Ваш последний результат',
  'home.latest_date': 'Оценка от {date}',
  'home.latest_open': 'Открыть отчёт',
  'home.diseases_title': 'Какие заболевания оценивает MedRisk',
  'home.diseases_intro':
    'Одна анкета и четыре отдельные оценки. Для каждой есть своя модель, обученная и ' +
    'проверенная на данных большого исследования здоровья.',
  'home.disease_cvd':
    'Ишемическая болезнь сердца, стенокардия, инфаркт, сердечная недостаточность и инсульт.',
  'home.disease_t2d': 'Повышенный сахар в крови, даже если диагноз ещё не поставлен.',
  'home.disease_ckd': 'Почки медленнее фильтруют кровь или пропускают белок.',
  'home.disease_fld': 'Избыток жира в печени, который годами может не давать симптомов.',
  'home.motion_stop': 'Остановить анимацию',
  'home.motion_start': 'Включить анимацию',
  'home.word_cvd': 'Сердце',
  'home.word_t2d': 'Сахар',
  'home.word_ckd': 'Почки',
  'home.word_fld': 'Печень',
  'home.steps_title': 'Как это работает',
  'home.step_answer': 'Ответьте на вопросы',
  'home.step_answer_text':
    'Девять вопросов о вас и образе жизни. Ещё четыре о показателях здоровья, их можно ' +
    'пропустить.',
  'home.step_read': 'Прочитайте отчёт',
  'home.step_read_text':
    'Вы увидите риск каждого заболевания, ответы, которые повлияли сильнее всего, и советы: что ' +
    'изменить, что проверить и к какому врачу идти.',
  'home.step_follow': 'Следите за изменениями',
  'home.step_follow_text':
    'С аккаунтом каждый результат сохраняется, а график показывает, как меняется риск.',
  'home.model_title': 'О модели',
  'home.model_version': 'Версия модели',
  'home.model_trained_at': 'Дата обучения',
  'home.model_datasets': 'Данные для обучения',
  'home.model_metrics': 'Метрики качества',
  'home.model_pending': 'Обученная модель пока не подключена. Ниже показаны условные значения.',
  'home.cannot_title': 'Чего этот сервис не может',
  'home.cannot_diagnosis':
    'Он не ставит диагноз. Оценка риска показывает вероятность, а не заключение о вашем здоровье.',
  'home.cannot_treatment':
    'Он не назначает лечение и лекарства. Его рекомендации носят общий характер.',
  'home.cannot_help':
    'Он подсказывает, куда обратиться: к семейному врачу, терапевту или в скорую помощь.',

  /* -------------------------------------------------------------- generic */
  'generic.back_home': 'На главную',
  'generic.loading': 'Загрузка …',
  'generic.not_found_title': 'Страница не найдена',
  'generic.not_found_text': 'Такого адреса не существует. Все страницы сайта есть в меню.',

  /* ------------------------------------------------------- questionnaire */
  'questionnaire.title': 'Анкета о здоровье',
  'questionnaire.loading': 'Загружаем …',
  'questionnaire.prefilled': 'Подставили за вас: {answers}.',
  'questionnaire.prefilled_change': 'Изменить эти ответы',
  'birth.title': 'Автозаполнение анкеты',
  'birth.offer_title': 'Чтобы не вводить возраст каждый раз',
  'birth.text':
    'Сохраните дату рождения, и возраст в анкете будет подставляться сам. Пол и рост ' +
    'берутся из вашей последней оценки. Дату видите только вы.',
  'birth.label': 'Дата рождения',
  'birth.save': 'Сохранить дату',
  'birth.remove': 'Удалить дату',
  'birth.error': 'Укажите дату рождения для возраста от {min} до {max} лет.',
  'birth.saved': 'Дата сохранена. Возраст в анкете подставится сам.',
  'birth.removed': 'Дата удалена.',
  'questionnaire.progress_label': 'Прогресс анкеты',
  'questionnaire.progress': 'Вопрос {number} из {total}',
  'questionnaire.section_about': 'О вас',
  'questionnaire.section_lifestyle': 'Образ жизни и история болезней',
  'questionnaire.section_measurements': 'Показатели здоровья',
  'questionnaire.optional_text':
    'Этот вопрос можно пропустить. Если не знаете значение, оставьте поле пустым и не угадывайте.',
  'questionnaire.choice_hint': 'После нажатия на ответ откроется следующий вопрос.',
  'questionnaire.liver_title': 'Знаете ли вы эти показатели из анализа крови?',
  'questionnaire.labs_link': 'Взять значения из PDF моей лаборатории',
  'questionnaire.next': 'Далее',
  'questionnaire.skip': 'Пропустить',
  'questionnaire.back': 'Назад',
  'questionnaire.session_expired':
    'Сеанс завершён, поэтому результат нельзя сохранить. Ваши ответы на месте: войдите снова, ' +
    'чтобы сохранить результат, или рассчитайте его без аккаунта.',
  'questionnaire.submit': 'Рассчитать риск',
  'questionnaire.submitting': 'Считаем …',
  'questionnaire.api_error': 'Сейчас не удалось рассчитать риск. Попробуйте через несколько минут.',

  /* ------------------------------------------------------ question labels */
  'question.age.label': 'Возраст',
  'question.age.title': 'Сколько вам лет?',
  'question.age.hint': 'От 18 до 90 лет',
  'question.sex.label': 'Пол',
  'question.sex.title': 'Ваш пол?',
  'question.height.label': 'Рост',
  'question.height.title': 'Какой у вас рост?',
  'question.height.hint': 'От 120 до 230 см',
  'question.weight.label': 'Вес',
  'question.weight.title': 'Сколько вы весите?',
  'question.weight.hint': 'От 30 до 250 кг, можно с точностью до полкилограмма',
  'question.systolic_bp.label': 'Верхнее давление',
  'question.systolic_bp.title': 'Какое у вас верхнее давление?',
  'question.systolic_bp.hint': 'Первое из двух чисел, от 80 до 250 мм рт. ст.',
  'question.pulse.label': 'Пульс в покое',
  'question.pulse.title': 'Какой у вас пульс в покое?',
  'question.pulse.hint':
    'Ударов в минуту, если посидеть спокойно пять минут, от 30 до 220. Его показывает и ' +
    'тонометр',
  'question.total_cholesterol.label': 'Общий холестерин',
  'question.total_cholesterol.title': 'Какой у вас общий холестерин?',
  'question.total_cholesterol.hint': 'От 2 до 15 ммоль/л',
  'question.hdl_cholesterol.label': 'Холестерин ЛПВП',
  'question.hdl_cholesterol.title': 'Какой у вас холестерин ЛПВП?',
  'question.hdl_cholesterol.hint': '«Хороший» холестерин, от 0,5 до 4 ммоль/л',
  'question.fasting_glucose.label': 'Глюкоза натощак',
  'question.fasting_glucose.title': 'Какой у вас сахар крови натощак?',
  'question.fasting_glucose.hint': 'От 2 до 30 ммоль/л',
  'question.alt.label': 'АЛТ',
  'question.alt.title': 'Какой у вас АЛТ?',
  'question.alt.hint': 'Показатель печени, в Ед/л',
  'question.ggt.label': 'ГГТ',
  'question.ggt.title': 'Какой у вас ГГТ?',
  'question.ggt.hint': 'Ещё один показатель печени, в Ед/л',
  'question.triglycerides.label': 'Триглицериды',
  'question.triglycerides.title': 'Какие у вас триглицериды?',
  'question.triglycerides.hint': 'От 0,1 до 60 ммоль/л',
  'question.smoking.label': 'Вы курите?',
  'question.physical_activity.label': 'Вы двигаетесь не меньше 150 минут в неделю?',
  'question.hypertension.label':
    'Вам ставили диагноз «повышенное давление» (гипертония)?',
  'question.diabetes.label': 'Вам ставили диагноз «сахарный диабет»?',
  'question.gestational_diabetes.label':
    'Говорили ли вам врачи, что у вас диабет во время беременности? Если беременности не было, ' +
    'выберите «Нет».',
  'question.family_diabetes.label': 'Есть или был ли диабет у ваших родителей, братьев или сестёр?',
  'question.family_heart.label':
    'Был ли у ваших родителей, братьев или сестёр инфаркт или стенокардия до 50 лет?',

  /* The same questions as a noun, for a list inside a sentence. */
  'input.smoking_status': 'Курение',
  'input.physical_activity': 'Физическая активность',
  'input.hypertension': 'Диагноз «гипертония»',
  'input.diabetes': 'Диагноз «диабет»',
  'input.gestational_diabetes': 'Диабет во время беременности',
  'input.family_diabetes': 'Диабет в семье',
  'input.family_heart': 'Ранняя болезнь сердца в семье',
  'input.family_history': 'Семейная история',

  /* ---------------------------------------------------------- answer options */
  'option.sex.female': 'Женский',
  'option.sex.male': 'Мужской',
  'option.smoking.no': 'Нет',
  'option.smoking.yes': 'Да',
  'option.smoking.former': 'Раньше курил(а), но перестал(а)',
  'option.yesno.no': 'Нет',
  'option.yesno.yes': 'Да',

  /* ------------------------------------------------------------ validation */
  'validation.required': 'Введите значение в поле «{label}».',
  'validation.number': 'Введите число в поле «{label}».',
  'validation.integer': 'Введите целое число в поле «{label}».',
  'validation.range': 'Значение в поле «{label}» должно быть от {min} до {max} {unit}.',
  'validation.step': 'Значение в поле «{label}» должно быть кратно {step}.',
  'validation.choice_required': 'Выберите один вариант: «{label}».',

  /* ------------------------------------------------------------- report */
  'report.title': 'Ваш отчёт о рисках',
  'report.loading': 'Загружаем результат …',
  'report.not_found': 'Оценка не найдена. Возможно, её удалили.',
  'report.entered_title': 'Что вы указали',
  'report.risk_title': 'Оценка риска',
  'report.overview_title': 'Общая картина',
  'report.overview_raised':
    'Выше, чем у половины участников исследования, оценок: {count} из {total}. Начните с них: ' +
    '{list}.',
  'report.overview_none':
    'Ни одна из оценок ({total}) не выше, чем у половины участников исследования.',
  'report.overview_note':
    'Каждое заболевание оценивается отдельно. Единого числа для всех болезней нет, потому что ' +
    'у одного человека их может быть несколько.',
  'report.risk_value_label': 'Оценка риска',
  'report.not_answered': 'нет ответа',
  'report.factors_title': 'Что влияет на ваш риск',
  'report.factors_list': 'Факторы, которые влияют на оценку',
  'report.factors_intro':
    'Каждая строка показывает один фактор. Чем длиннее полоса, тем сильнее он изменил оценку.',
  'report.factors_for': 'Факторы: {risk}',
  'report.warnings_title': 'Относитесь к этой оценке осторожно',
  'report.unused_inputs': 'Текущая модель не использует эти ответы: {list}.',
  'report.imputed_inputs':
    'Вы пропустили эти ответы: {list}. Оценки сделаны без них. С ними оценки будут точнее.',
  'report.no_estimate': 'До 40 лет без процента',
  'report.no_kidney_estimate':
    'Для людей младше 40 лет наша модель почек почти не отличалась от случайного угадывания, ' +
    'поэтому числа здесь нет. Как работают почки, покажут анализы: креатинин в крови и ' +
    'альбумин в моче. Спросите о них терапевта, прежде всего при диабете или высоком давлении.',
  'report.lab_values': 'Из вашего анализа крови: {list}.',
  'report.lab_t2d': 'Это говорит о диабете больше, чем оценка по ответам.',
  'report.lab_ckd':
    'Это говорит больше, чем оценка, но нормальное значение не исключает болезнь почек. Её ' +
    'ранний признак: альбумин в моче.',
  'report.lab_link': 'Открыть объяснение моих анализов',
  'report.guest_note':
    'Этот результат не сохранён в аккаунте. Войдите перед следующей оценкой, чтобы вести историю.',
  'report.print': 'Распечатать отчёт',
  'report.factor_increases': 'повышает риск',
  'report.factor_decreases': 'снижает риск',
  'report.factor_share': '{share} % от самого большого вклада в этой оценке',
  'report.help_diagnosed':
    'Если у вас уже есть диагноз, например гипертония или диабет, скажите о нём врачу: оценка ' +
    'его не заменяет.',
  'report.help_take_page':
    'Возьмите эту страницу с собой: ваши ответы и список факторов упростят разговор.',
  'report.cannot_title': 'Чего этот сервис не может',
  'report.cannot_diagnosis':
    'Он не ставит диагноз. Числа показывают вероятность, а не заключение о вашем здоровье.',
  'report.cannot_treatment':
    'Он не назначает лечение и лекарства. Его рекомендации общие и не заменяют совет врача, ' +
    'который вас знает.',
  'report.new_assessment': 'Пройти оценку ещё раз',
  'report.history': 'Открыть историю',
  'report.model_version': 'Версия модели',
  'report.created_at': 'Дата оценки',

  /* --------------------------------------------------------- risk levels */
  'risk.cvd': 'Болезни сердца и сосудов',
  'risk.t2d': 'Диабет 2 типа',
  'risk.ckd': 'Хроническая болезнь почек',
  'risk.fld': 'Жировая болезнь печени',
  'risk_short.cvd': 'Сердце и сосуды',
  'risk_short.t2d': 'Диабет',
  'risk_short.ckd': 'Почки',
  'risk_short.fld': 'Печень',
  'risk_category.low': 'Низкий риск',
  'risk_category.moderate': 'Умеренный риск',
  'risk_category.high': 'Высокий риск',
  'risk_category.very_high': 'Очень высокий риск',

  /* -------------------------------------------------------------- units */
  'unit.years': 'лет',
  'unit.cm': 'см',
  'unit.kg': 'кг',
  'unit.bmi': 'кг/м²',
  'unit.mmhg': 'мм рт. ст.',
  'unit.mmol': 'ммоль/л',
  'unit.bpm': 'уд/мин',
  'unit.per_litre': 'Ед/л',

  /* ------------------------------------------------------------- history */
  'history.title': 'История рисков',
  'history.parts': 'Разделы истории',
  'history.part_risks': 'Риски',
  'history.part_labs': 'Анализы',
  'history.intro': 'Все оценки, которые вы сделали в своём аккаунте.',
  'history.charts': 'Графики и сравнение',
  'history.loading': 'Загружаем оценки …',
  'history.load_error': 'Не удалось загрузить оценки.',
  'history.delete_error': 'Не удалось удалить запись. Попробуйте ещё раз.',
  'history.empty': 'Оценок пока нет.',
  'history.start': 'Пройти оценку',
  'history.trend_title': 'Как меняется ваш риск',
  'history.trend_intro': 'Каждая точка показывает одну оценку. Наведите на неё или нажмите, чтобы увидеть значение.',
  'history.trend_models':
    'Вертикальный пунктир отмечает новую версию модели: скачок в этом месте может быть из-за ' +
    'модели, а не из-за вас.',
  'history.trend_table': 'Риски из всех оценок, сначала новые.',
  'history.trend_hint': 'Пройдите оценку хотя бы два раза, чтобы увидеть, как меняется риск.',
  'history.list_title': 'Все оценки',
  'history.list_caption': 'Оценки этого аккаунта, сначала новые.',
  'history.column_date': 'Дата',
  'history.model': 'Модель {version}',
  'history.column_actions': 'Действия',
  'history.open_report': 'Открыть отчёт',
  'history.delete': 'Удалить запись',
  'history.delete_confirm': 'Удалить эту запись? Отменить это нельзя.',
  'history.delete_yes': 'Да, удалить запись',
  'history.delete_cancel': 'Отмена',
  'history.deleted': 'Запись удалена.',
  'history.account_title': 'Ваши данные',
  'history.account_intro':
    'Вы можете удалить аккаунт вместе со всеми результатами. Отменить это нельзя.',
  'history.delete_account': 'Удалить аккаунт',
  'history.delete_account_confirm': 'Удалить аккаунт и все его записи? Отменить это нельзя.',
  'history.delete_account_yes': 'Да, удалить аккаунт',

  /* ------------------------------------------------------ administration */
  'admin.title': 'Администрирование',
  'admin.intro': 'Аккаунты и версии моделей. Данные о здоровье пользователей здесь не видны.',
  'admin.forbidden': 'Эта страница доступна только администраторам.',
  'admin.loading': 'Загрузка …',
  'admin.error': 'Не получилось. Попробуйте ещё раз.',
  'admin.users_title': 'Аккаунты',
  'admin.search_label': 'Поиск по почте',
  'admin.search_submit': 'Найти',
  'admin.users_caption': 'Аккаунты {from}–{to} из {total}, сначала новые.',
  'admin.users_empty': 'По этому запросу аккаунтов нет.',
  'admin.column_email': 'Почта',
  'admin.column_created': 'Дата создания',
  'admin.column_assessments': 'Оценки',
  'admin.column_status': 'Статус',
  'admin.column_actions': 'Действия',
  'admin.role_admin': 'администратор',
  'admin.active': 'Активен',
  'admin.inactive': 'Отключён',
  'admin.own_account': 'Ваш аккаунт',
  'admin.deactivate': 'Отключить',
  'admin.deactivate_label': 'Отключить {email}',
  'admin.activate': 'Включить',
  'admin.activate_label': 'Включить {email}',
  'admin.deactivate_confirm':
    'Отключить этот аккаунт? Пользователь сразу выйдет из системы. Записи сохранятся.',
  'admin.deactivate_yes': 'Да, отключить',
  'admin.cancel': 'Отмена',
  'admin.deactivated': 'Аккаунт {email} отключён.',
  'admin.activated': 'Аккаунт {email} снова активен.',
  'admin.pages_label': 'Страницы списка аккаунтов',
  'admin.previous': 'Более новые',
  'admin.next': 'Более старые',
  'admin.models_title': 'Версии моделей',
  'admin.models_caption': 'Сначала модели, которые сервер использует сейчас, затем более старые.',
  'admin.column_risk': 'Риск',
  'admin.column_version': 'Версия',
  'admin.column_trained': 'Дата обучения',
  'admin.column_data': 'Данные для обучения',
  'admin.column_auc': 'ROC-AUC',
  'admin.column_brier': 'Оценка Брайера',
  'admin.column_results': 'Сохранено результатов',
  'admin.model_current': 'используется',
}
