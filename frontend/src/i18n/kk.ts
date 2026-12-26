import { score2Kk } from './score2.kk'
import { adviceKk } from './advice.kk'
import { briefKk } from './brief.kk'
import { complaintsKk } from './complaints.kk'
import { conditionsKk } from './conditions.kk'
import { knownKk } from './known.kk'
import { doctorSheetKk } from './doctorSheet.kk'
import type { TranslationKey } from './en'
import { installKk } from './install.kk'
import { labsKk } from './labs.kk'
import { laboratoryKk } from './laboratory.kk'
import { linksKk } from './links.kk'
import { signsKk } from './signs.kk'
import { urgentKk } from './urgent.kk'
import { variationKk } from './variation.kk'
import { screeningsKk } from './screenings.kk'
import { labsReferenceKk } from './labsReference.kk'
import { sourcesKk } from './sources.kk'
import { whatIfKk } from './whatIf.kk'

/**
 * Kazakh translation table (FR-12), with the keys of `en.ts` in the same order.
 *
 * Kazakh endings follow the vowels of the word before them, so no ending may stand
 * directly after a placeholder: `{date} күнгі`, not `{date}-дегі`. Only `%` always
 * takes the same endings, because it is read as "пайыз".
 */
export const kk: Record<TranslationKey, string> = {
  ...briefKk,
  ...labsKk,
  ...labsReferenceKk,
  ...complaintsKk,
  ...conditionsKk,
  ...knownKk,
  ...adviceKk,
  ...installKk,
  ...laboratoryKk,
  ...linksKk,
  ...signsKk,
  ...whatIfKk,
  ...score2Kk,
  ...urgentKk,
  ...variationKk,
  ...screeningsKk,
  ...sourcesKk,
  ...doctorSheetKk,

  /* ------------------------------------------------------------------ app */
  'app.name': 'MedRisk',
  'app.skip_to_content': 'Мазмұнға өту',
  'app.main_navigation': 'Негізгі мәзір',
  'app.footer_note':
    'MedRisk дипломдық жоба ретінде жасалған және денсаулыққа төнетін қауіптерді түсінуге ' +
    'көмектеседі. Ол қауіп деңгейін бағалап, оған қандай факторлар әсер ететінін түсіндіреді. ' +
    'Ол диагноз қоймайды, ем тағайындамайды және дәрігер кеңесін алмастырмайды.',
  'app.mock_notice':
    'Демо-режим: қауіп мәндері мысал үшін алынған және жауаптарыңыз бойынша есептелмеген. ' +
    'Аккаунттар мен нәтижелер тек осы браузерде сақталады.',
  'app.page_title': '{page} | MedRisk',
  'app.language': 'Тіл',
  'app.install_link': 'Қолданбаны орнату және еске салуды қосу',

  /* ----------------------------------------------------------- api errors */
  'error.unreachable': 'MedRisk сервисі қолжетімсіз. Кейінірек қайталап көріңіз.',
  'error.sign_in': 'Нәтижелеріңізді көру үшін аккаунтқа кіріңіз.',
  'error.forbidden': 'Бұл әрекет сіздің аккаунтыңызға қолжетімсіз.',
  'error.not_found': 'Жазба табылмады.',
  'error.invalid': 'Кейбір мәндер қабылданбады. Жауаптарыңызды тексеріңіз.',
  'error.too_many_minutes': 'Тым көп әрекет жасалды. {minutes} минуттан кейін қайталап көріңіз.',
  'error.too_many': 'Тым көп әрекет жасалды. Кейінірек қайталап көріңіз.',
  'error.unavailable': 'MedRisk сервисі уақытша қолжетімсіз. Кейінірек қайталап көріңіз.',
  'error.other': 'Сұрау орындалмады (HTTP {status}).',
  'error.own_account': 'Өз аккаунтыңызды өшіруге болмайды.',
  'error.demo_insecure':
    'Демо-аккаунттар тек https арқылы немесе localhost мекенжайында жұмыс істейді. Аккаунтсыз ' +
    'жалғастыра аласыз.',

  /* ------------------------------------------------------------ navigation */
  'nav.home': 'Басты бет',
  'nav.assessment': 'Бағалау',
  'nav.labs': 'Талдаулар',
  'nav.history': 'Тарих',
  'nav.admin': 'Әкімші',
  'nav.sign_in': 'Кіру',
  'nav.register': 'Тіркелу',
  'nav.sign_out': 'Шығу',
  'nav.account': 'Сіздің аккаунтыңыз, {email}',

  /* ------------------------------------------------- accounts and session */
  'auth.login_title': 'Кіру',
  'auth.login_intro': 'Сақталған нәтижелерді ашып, қаупіңіз қалай өзгеретінін бақылаңыз.',
  'auth.login_submit': 'Кіру',
  'auth.login_other': 'Аккаунтыңыз әлі жоқ па?',
  'auth.login_failed': 'Пошта немесе құпиясөз қате. Екеуін де тексеріп, қайталап көріңіз.',
  'auth.deactivated': 'Бұл аккаунт өшірулі. Әкімшіге хабарласыңыз.',
  'auth.register_title': 'Аккаунт жасау',
  'auth.register_intro': 'Аккаунтпен нәтижелер сақталады және оларды уақыт өте салыстыра аласыз.',
  'auth.register_submit': 'Аккаунт жасау',
  'auth.register_other': 'Аккаунтыңыз бар ма?',
  'auth.email_taken': 'Бұл поштамен аккаунт бұрыннан бар. Соған кіріңіз.',
  'auth.from_notice': 'Бұл бетті ашу үшін аккаунтқа кіріңіз.',
  'auth.email_label': 'Электрондық пошта',
  'auth.email_required': 'Электрондық поштаны енгізіңіз.',
  'auth.email_invalid': 'Поштаны name@example.com үлгісімен енгізіңіз.',
  'auth.password_label': 'Құпиясөз',
  'auth.password_hint': 'Кемінде {min} таңба.',
  'auth.password_required': 'Құпиясөзді енгізіңіз.',
  'auth.password_short': 'Кемінде {min} таңба керек.',
  'auth.password_long': 'Құпиясөз тым ұзын. Қысқарағын таңдаңыз.',
  'auth.password_show': 'Құпиясөзді көрсету',
  'auth.password_hide': 'Құпиясөзді жасыру',
  'auth.submitting': 'Бір сәт күте тұрыңыз …',
  'auth.error': 'Әрекет орындалмады. Қайталап көріңіз.',
  'auth.guest': 'Аккаунтсыз жалғастыру',
  'auth.demo_note':
    'Демо-режим: аккаунт тек осы браузерде болады. Басқа сайттардағы құпиясөзіңізді ' +
    'қолданбаңыз.',
  /* -------------------------------------------------------------- e-mail */
  'email.login_link': 'Хаттағы код арқылы кіру',
  'email.password_link': 'Құпиясөз арқылы кіру',
  'email.login_title': 'Код арқылы кіру',
  'email.login_intro': 'Аккаунтыңыздың поштасына код жібереміз. Құпиясөз қажет емес.',
  'email.get_code': 'Код алу',
  'email.sent':
    'Егер {email} поштасына тіркелген аккаунт болса, код жіберілді. Ол 10 минут жарамды.',
  'email.check_spam': 'Хат келмеді ме? «Спам» қалтасын тексеріңіз.',
  'email.code_label': 'Хаттағы код',
  'email.code_invalid': 'Хаттағы 6 цифрды енгізіңіз.',
  'email.code_wrong': 'Код қате немесе мерзімі өтіп кеткен. Оны тексеріңіз немесе жаңасын сұраңыз.',
  'email.code_submit': 'Растау',
  'email.resend': 'Жаңа код жіберу',
  'email.resent': 'Жаңа код жіберілді. Ескісі енді жарамсыз.',
  'email.other_address': 'Басқа поштаны көрсету',
  'email.unavailable': 'Сервер қазір хат жібере алмайды. Кейінірек қайталап көріңіз.',
  'email.demo':
    'Демо-режимде хаттар жіберілмейді. Олар сайт сервермен бірге іске қосылғанда жұмыс істейді.',
  'email.send_result': 'Поштаға жіберу',
  'email.sending': 'Жіберіліп жатыр …',
  'email.result_sent': 'Нәтиже {email} поштасына жіберілді.',
  'email.register_intro':
    '{email} поштасына код жібердік. Кодты енгізгеннен кейін аккаунт ашылады. Код 10 минут ' +
    'жарамды.',
  'email.refused':
    'Бұл мекенжайға хат жіберілмеді. Оны тексеріңіз немесе кейінірек қайталап көріңіз.',
  'email.confirm_title': 'Поштаңызды растаңыз',
  'email.confirm_intro':
    'Нәтижеде денсаулық туралы деректер бар, сондықтан алдымен мекенжайдың сіздікі екенін ' +
    'тексереміз. {email} поштасына код жібердік.',

  'session.signed_out': 'Сіз аккаунттан шықтыңыз.',
  'session.expired': 'Сеанс аяқталды. Жалғастыру үшін қайта кіріңіз.',
  'session.account_deleted': 'Аккаунт пен оның барлық жазбалары жойылды.',
  'session.dismiss': 'Жабу',

  /* -------------------------------------------------------------- account */
  'account.title': 'Сіздің аккаунтыңыз',
  'account.email': 'Электрондық пошта',
  'account.created': 'Ашылған күні',
  'account.sections': 'Осы бетте',
  'account.count': 'Өткен бағалаулар',
  'account.empty':
    'Алғашқы бағалаудан өтіңіз. Нәтижелеріңіз, графиктер мен салыстырулар осы жерде пайда ' +
    'болады.',
  'account.disclaimer':
    'Бұл статистикалық бағалау, диагноз емес. Денсаулығыңызға қатысты сұрақтарды дәрігермен ' +
    'талқылаңыз.',
  'account.latest_title': 'Соңғы нәтиже',
  'account.latest_since': '{date} күнгі бағалау алдыңғысымен салыстырылған, оның күні: {previous}.',
  'account.latest_first':
    '{date} күнгі бағалау. Келесісінен кейін не өзгергені осы жерде көрінеді.',
  'account.all_records': 'Барлық жазбалар: {count}',
  'change.up': '{points} п. т. жоғары',
  'change.down': '{points} п. т. төмен',
  'change.same': 'өзгеріссіз',
  'change.new': 'алдыңғы нәтижеде болмаған',
  'chart.label': 'График. {label}: {from} ({from_date}), {to} ({to_date})',
  'chart.one_point': 'График екінші мәннен кейін пайда болады.',
  'chart.show_table': 'Мәндерді кесте түрінде көрсету',
  'compare.title': 'Екі нәтижені салыстыру',
  'compare.intro': 'Екі бағалауды таңдаңыз. Ертерегі әрқашан «бұрын» деп көрсетіледі.',
  'compare.first': 'Бірінші бағалау',
  'compare.second': 'Екінші бағалау',
  'compare.other_model':
    'Бұл нәтижелерді модельдің әртүрлі нұсқалары есептеген. Айырманың бір бөлігі ' +
    'жауаптарыңыздан емес, модельден болуы мүмкін.',
  'compare.caption': 'Бұрын: {before}. Кейін: {after}. Айырма пайыздық тармақпен (п. т.) берілген.',
  'compare.disease': 'Ауру',
  'compare.before': 'Бұрын',
  'compare.after': 'Кейін',
  'compare.difference': 'Айырма',
  'compare.not_comparable': 'тек бір нәтижеде бар',
  'compare.answers_title': 'Қандай жауаптар өзгерді',
  'compare.answers_same': 'Барлық жауаптар бірдей.',
  'compare.drivers_title': 'Бағалауды не өзгертті',
  'compare.raised': 'көрсеткіш көтерілді',
  'compare.lowered': 'көрсеткіш төмендеді',
  'compare.driver_share': 'ең үлкен өзгерістің {share} %-ы',
  'compare.unmatched':
    'Бұл жауаптар екі нәтиженің біреуінде ғана бар: {list}. Айырманың бір бөлігі осыдан болуы ' +
    'мүмкін.',
  'compare.note':
    'Айырма бағалаудың басқа жауаптарға қалай өзгергенін ғана көрсетеді. Ол емнің ' +
    'көмектескенін, аурудың пайда болғанын немесе жазылғанын білдірмейді.',
  'measure.title': 'Сіздің көрсеткіштеріңіз',
  'measure.intro':
    'Сауалнамаларыңыздағы мәндер. Үзік сызықпен ересектерге арналған жалпы шектер белгіленген. ' +
    'Дәрігер сізге басқа шектерді айтуы мүмкін.',
  'measure.bmi': 'Дене салмағының индексі',
  'measure.limit.systolic_bp': 'Гипертония: {high} және одан жоғары',
  'measure.limit.between': 'Әдетте {low} – {high}',
  'measure.limit.up_to': 'Әдетте {high} және одан төмен',
  'measure.limit.from': 'Әдетте {low} және одан жоғары',
  'measure.skipped':
    'Әзірге көрсетілмеген: {list}. Мұны сауалнамада толтырсаңыз, көрсеткіш осы жерде пайда ' +
    'болады.',
  'measure.table': 'Барлық бағалаулардағы көрсеткіштер, алдымен жаңалары.',

  /* ---------------------------------------------------------------- home */
  'home.title': 'Ауру қаупін бағалаңыз',
  'home.intro':
    'Денсаулығыңыз туралы шамамен 15 сұраққа жауап беріңіз. MedRisk кең таралған төрт аурудың қаупін ' +
    'бағалап, қай жауаптар олардың әрқайсысын арттыратынын немесе төмендететінін көрсетеді.',
  'home.start': 'Бағалаудан өту',
  'home.history': 'Бағалаулар тарихын ашу',
  'home.example_title': 'Есеп үлгісі',
  'home.example_note': 'Мәндер есептің қалай көрінетінін көрсету үшін ойдан алынған.',
  'home.example_factors': 'Нәтижеге не әсер етті',
  'home.example_factor_pressure': 'Қан қысымы',
  'home.example_factor_age': 'Жас',
  'home.example_factor_bmi': 'Дене салмағының индексі',
  'home.example_raises': 'қауіпті арттырады',
  'home.example_lowers': 'қауіпті төмендетеді',
  'home.labs_title': 'Талдау нәтижелеріңіз бар ма?',
  'home.labs_text':
    'Зертханадан алған PDF файлын ашып, қай көрсеткіштер нормадан тыс екенін және не істеу ' +
    'керегін біліңіз.',
  'home.labs_link': 'Талдауларды тексеру',
  'home.latest_title': 'Соңғы нәтижеңіз',
  'home.latest_date': '{date} күнгі бағалау',
  'home.latest_open': 'Есепті ашу',
  'home.diseases_title': 'MedRisk қандай ауруларды бағалайды',
  'home.diseases_intro':
    'Бір сауалнама және төрт бөлек бағалау. Әрқайсысының үлкен денсаулық зерттеуінің ' +
    'деректерімен үйретілген және тексерілген өз моделі бар.',
  'home.disease_cvd':
    'Жүректің ишемиялық ауруы, стенокардия, инфаркт, жүрек жеткіліксіздігі және инсульт.',
  'home.disease_t2d': 'Диагноз әлі қойылмаса да, қандағы қанттың жоғары болуы.',
  'home.disease_ckd': 'Бүйрек қанды баяуырақ сүзеді немесе ақуызды өткізіп жібереді.',
  'home.disease_fld': 'Бауырдағы артық май. Ол жылдар бойы белгі бермеуі мүмкін.',
  'home.motion_stop': 'Анимацияны тоқтату',
  'home.motion_start': 'Анимацияны қосу',
  'home.word_cvd': 'Жүрек',
  'home.word_t2d': 'Қант',
  'home.word_ckd': 'Бүйрек',
  'home.word_fld': 'Бауыр',
  'home.steps_title': 'Бұл қалай жұмыс істейді',
  'home.step_answer': 'Сұрақтарға жауап беріңіз',
  'home.step_answer_text':
    'Өзіңіз және өмір салтыңыз туралы тоғыз сұрақ. Тағы төртеуі денсаулық көрсеткіштері ' +
    'туралы, оларды өткізіп жіберуге болады.',
  'home.step_read': 'Есепті оқыңыз',
  'home.step_read_text':
    'Әр аурудың қаупін, ең көп әсер еткен жауаптарды және кеңестерді көресіз: нені өзгерту, ' +
    'нені тексеру және қай дәрігерге бару керек.',
  'home.step_follow': 'Өзгерістерді бақылаңыз',
  'home.step_follow_text':
    'Аккаунтпен әр нәтиже сақталады, ал график қауіптің қалай өзгеретінін көрсетеді.',
  'home.model_title': 'Модель туралы',
  'home.model_version': 'Модель нұсқасы',
  'home.model_trained_at': 'Үйретілген күні',
  'home.model_datasets': 'Үйретуге арналған деректер',
  'home.model_metrics': 'Сапа метрикалары',
  'home.model_pending': 'Үйретілген модель әлі қосылмаған. Төменде шартты мәндер көрсетілген.',
  'home.cannot_title': 'Бұл сервис не істей алмайды',
  'home.cannot_diagnosis':
    'Ол диагноз қоймайды. Қауіп деңгейін бағалау денсаулығыңыз туралы қорытындыны емес, ' +
    'ықтималдықты көрсетеді.',
  'home.cannot_treatment': 'Ол ем мен дәрі тағайындамайды. Оның ұсыныстары жалпы сипатта.',
  'home.cannot_help':
    'Ол қайда жүгіну керегін айтады: отбасылық дәрігерге, терапевтке немесе жедел жәрдемге.',

  /* -------------------------------------------------------------- generic */
  'generic.back_home': 'Басты бетке',
  'generic.loading': 'Жүктелуде …',
  'generic.not_found_title': 'Бет табылмады',
  'generic.not_found_text': 'Мұндай мекенжай жоқ. Сайттың барлық беттері мәзірде бар.',

  /* ------------------------------------------------------- questionnaire */
  'questionnaire.title': 'Денсаулық сауалнамасы',
  'questionnaire.loading': 'Жүктеліп жатыр …',
  'questionnaire.prefilled': 'Сіз үшін толтырылды: {answers}.',
  'questionnaire.prefilled_change': 'Бұл жауаптарды өзгерту',
  'birth.title': 'Сауалнаманы автоматты толтыру',
  'birth.offer_title': 'Жасты әр жолы енгізбеу үшін',
  'birth.text':
    'Туған күніңізді сақтаңыз, сонда сауалнамада жасыңыз өзі толтырылады. Жыныс пен бой ' +
    'соңғы бағалауыңыздан алынады. Туған күніңізді тек сіз көресіз.',
  'birth.label': 'Туған күн',
  'birth.save': 'Күнді сақтау',
  'birth.remove': 'Күнді жою',
  'birth.error': 'Жас мына аралықта болатын туған күнді енгізіңіз: {min} – {max}.',
  'birth.saved': 'Туған күн сақталды. Сауалнамада жасыңыз өзі толтырылады.',
  'birth.removed': 'Туған күн жойылды.',
  'questionnaire.progress_label': 'Сауалнаманың барысы',
  'questionnaire.progress': '{number}-сұрақ, барлығы {total}',
  'questionnaire.section_about': 'Сіз туралы',
  'questionnaire.section_lifestyle': 'Өмір салты және ауру тарихы',
  'questionnaire.section_measurements': 'Денсаулық көрсеткіштері',
  'questionnaire.optional_text':
    'Бұл сұрақты өткізіп жіберуге болады. Мәнін білмесеңіз, өрісті бос қалдырыңыз, болжап ' +
    'жазбаңыз.',
  'questionnaire.choice_hint': 'Жауапты басқаннан кейін келесі сұрақ ашылады.',
  'questionnaire.liver_title': 'Қан талдауынан мына көрсеткіштерді білесіз бе?',
  'questionnaire.labs_link': 'Мәндерді зертханадан алған PDF файлымнан алу',
  'questionnaire.next': 'Әрі қарай',
  'questionnaire.skip': 'Өткізіп жіберу',
  'questionnaire.back': 'Артқа',
  'questionnaire.session_expired':
    'Сеанс аяқталды, сондықтан нәтижені сақтау мүмкін емес. Жауаптарыңыз орнында: нәтижені ' +
    'сақтау үшін қайта кіріңіз немесе оны аккаунтсыз есептеңіз.',
  'questionnaire.submit': 'Қауіп деңгейін есептеу',
  'questionnaire.submitting': 'Есептеліп жатыр …',
  'questionnaire.api_error':
    'Қазір қауіп деңгейін есептеу мүмкін болмады. Бірнеше минуттан кейін қайталап көріңіз.',

  /* ------------------------------------------------------ question labels */
  'question.age.label': 'Жас',
  'question.age.title': 'Жасыңыз нешеде?',
  'question.age.hint': '18 бен 90 жас аралығында',
  'question.sex.label': 'Жыныс',
  'question.sex.title': 'Жынысыңыз қандай?',
  'question.height.label': 'Бой',
  'question.height.title': 'Бойыңыз қанша?',
  'question.height.hint': '120 мен 230 см аралығында',
  'question.weight.label': 'Салмақ',
  'question.weight.title': 'Салмағыңыз қанша?',
  'question.weight.hint':
    '30 бен 250 кг аралығында, жарты килограмға дейінгі дәлдікпен жазуға болады',
  'question.systolic_bp.label': 'Жоғарғы (систолалық) қысым',
  'question.systolic_bp.title': 'Жоғарғы қан қысымыңыз қанша?',
  'question.systolic_bp.hint': 'Екі санның біріншісі, 80 мен 250 мм сын. бағ. аралығында',
  'question.pulse.label': 'Тыныш күйдегі тамыр соғысы',
  'question.pulse.title': 'Тыныш күйдегі тамыр соғысыңыз қанша?',
  'question.pulse.hint':
    'Бес минут тыныш отырғаннан кейінгі бір минуттағы соғу саны, 30 бен 220 аралығында. Оны ' +
    'тонометр де көрсетеді',
  'question.total_cholesterol.label': 'Жалпы холестерин',
  'question.total_cholesterol.title': 'Жалпы холестериніңіз қанша?',
  'question.total_cholesterol.hint': '2 мен 15 ммоль/л аралығында',
  'question.hdl_cholesterol.label': 'ТЖЛП холестерині (HDL)',
  'question.hdl_cholesterol.title': 'ТЖЛП холестериніңіз (HDL) қанша?',
  'question.hdl_cholesterol.hint': '«Жақсы» холестерин, 0,5 пен 4 ммоль/л аралығында',
  'question.fasting_glucose.label': 'Ашқарынға глюкоза',
  'question.fasting_glucose.title': 'Ашқарынға өлшенген қандағы қантыңыз қанша?',
  'question.fasting_glucose.hint': '2 мен 30 ммоль/л аралығында',
  'question.alt.label': 'АЛТ',
  'question.alt.title': 'АЛТ мәніңіз қанша?',
  'question.alt.hint': 'Бауыр көрсеткіші, бірл/л',
  'question.ggt.label': 'ГГТ',
  'question.ggt.title': 'ГГТ мәніңіз қанша?',
  'question.ggt.hint': 'Бауырдың тағы бір көрсеткіші, бірл/л',
  'question.triglycerides.label': 'Триглицеридтер',
  'question.triglycerides.title': 'Триглицеридтеріңіз қанша?',
  'question.triglycerides.hint': '0,1 мен 60 ммоль/л аралығында',
  'question.smoking.label': 'Темекі шегесіз бе?',
  'question.physical_activity.label': 'Аптасына кемінде 150 минут қозғаласыз ба?',
  'question.hypertension.label':
    'Сізге «қан қысымының жоғарылауы» (гипертония) диагнозы қойылған ба?',
  'question.diabetes.label': 'Сізге «қант диабеті» диагнозы қойылған ба?',
  'question.gestational_diabetes.label':
    'Дәрігерлер сізге жүктілік кезінде қант диабеті бар деп айтқан ба? Жүкті болмаған ' +
    'болсаңыз, «Жоқ» дегенді таңдаңыз.',
  'question.family_diabetes.label':
    'Ата-анаңызда, аға-інілеріңізде немесе апа-сіңлілеріңізде (қарындастарыңызда) қант диабеті ' +
    'бар ма немесе болған ба?',
  'question.family_heart.label':
    'Ата-анаңызда, аға-інілеріңізде немесе апа-сіңлілеріңізде (қарындастарыңызда) 50 жасқа ' +
    'дейін инфаркт не стенокардия болған ба?',

  /* The same questions as a noun, for a list inside a sentence. */
  'input.smoking_status': 'Темекі шегу',
  'input.physical_activity': 'Дене белсенділігі',
  'input.hypertension': '«Гипертония» диагнозы',
  'input.diabetes': '«Диабет» диагнозы',
  'input.gestational_diabetes': 'Жүктілік кезіндегі диабет',
  'input.family_diabetes': 'Отбасындағы диабет',
  'input.family_heart': 'Отбасындағы ерте жүрек ауруы',
  'input.family_history': 'Отбасындағы аурулар',

  /* ---------------------------------------------------------- answer options */
  'option.sex.female': 'Әйел',
  'option.sex.male': 'Ер',
  'option.smoking.no': 'Жоқ',
  'option.smoking.yes': 'Иә',
  'option.smoking.former': 'Бұрын шеккенмін, қазір тастадым',
  'option.yesno.no': 'Жоқ',
  'option.yesno.yes': 'Иә',

  /* ------------------------------------------------------------ validation */
  'validation.required': '«{label}» өрісіне мәнді енгізіңіз.',
  'validation.number': '«{label}» өрісіне сан енгізіңіз.',
  'validation.integer': '«{label}» өрісіне бүтін сан енгізіңіз.',
  'validation.range': '«{label}» өрісіндегі мән мына аралықта болуы керек: {min} – {max} {unit}.',
  'validation.step': '«{label}» өрісіндегі мәнді мына қадаммен енгізіңіз: {step}.',
  'validation.choice_required': 'Бір нұсқаны таңдаңыз: «{label}».',

  /* ------------------------------------------------------------- report */
  'report.title': 'Қауіптер туралы есебіңіз',
  'report.loading': 'Нәтиже жүктелуде …',
  'report.not_found': 'Бағалау табылмады. Ол жойылған болуы мүмкін.',
  'report.entered_title': 'Сіз көрсеткен деректер',
  'report.risk_title': 'Қауіп деңгейі',
  'report.overview_title': 'Жалпы көрініс',
  'report.overview_raised':
    'Зерттеуге қатысушылардың жартысынан жоғары көрсеткіштер: {count}, барлығы {total}. ' +
    'Алдымен мыналарға назар аударыңыз: {list}.',
  'report.overview_none':
    '{total} көрсеткіштің ешқайсысы зерттеуге қатысушылардың жартысынан жоғары емес.',
  'report.overview_note':
    'Әр ауру бөлек бағаланады. Барлық ауруға ортақ бір сан жоқ, өйткені бір адамда олардың ' +
    'бірнешеуі болуы мүмкін.',
  'report.risk_value_label': 'Қауіп деңгейі',
  'report.not_answered': 'жауап жоқ',
  'report.factors_title': 'Қаупіңізге не әсер етеді',
  'report.factors_list': 'Бағалауға әсер ететін факторлар',
  'report.factors_intro':
    'Әр жол бір факторды көрсетеді. Жолақ неғұрлым ұзын болса, ол бағалауды соғұрлым көп ' +
    'өзгерткен.',
  'report.factors_for': 'Факторлар: {risk}',
  'report.warnings_title': 'Бұл бағалауға сақтықпен қараңыз',
  'report.unused_inputs': 'Қазіргі модель бұл жауаптарды пайдаланбайды: {list}.',
  'report.imputed_inputs':
    'Сіз бұл жауаптарды өткізіп жібердіңіз: {list}. Бағалаулар оларсыз жасалды. Олармен ' +
    'бағалаулар дәлірек болады.',
  'report.no_estimate': '40 жасқа дейін пайызсыз',
  'report.no_kidney_estimate':
    '40 жасқа толмаған адамдар үшін біздің бүйрек моделі кездейсоқ болжамнан дерлік өзгеше ' +
    'болмады, сондықтан мұнда сан жоқ. Бүйректің қалай жұмыс істейтінін талдаулар көрсетеді: ' +
    'қандағы креатинин және зәрдегі альбумин. Олар туралы терапевттен сұраңыз, әсіресе диабет ' +
    'немесе жоғары қысым болса.',
  'report.lab_values': 'Қан талдауыңыздан: {list}.',
  'report.lab_t2d': 'Бұл диабет туралы жауаптар бойынша бағалаудан көбірек айтады.',
  'report.lab_ckd':
    'Бұл бағалаудан көбірек айтады, бірақ қалыпты мән бүйрек ауруын жоққа шығармайды. Оның ' +
    'ерте белгісі: зәрдегі альбумин.',
  'report.lab_link': 'Талдауларымның түсіндірмесін ашу',
  'report.guest_note':
    'Бұл нәтиже аккаунтта сақталмаған. Тарих жинақталуы үшін келесі бағалаудың алдында ' +
    'аккаунтқа кіріңіз.',
  'report.print': 'Есепті басып шығару',
  'report.factor_increases': 'қауіпті арттырады',
  'report.factor_decreases': 'қауіпті төмендетеді',
  'report.factor_share': 'осы бағалаудағы ең үлкен үлестің {share} %-ы',
  'report.help_diagnosed':
    'Гипертония немесе диабет сияқты диагнозыңыз бар болса, оны дәрігерге айтыңыз: бұл бағалау ' +
    'диагнозды алмастырмайды.',
  'report.help_take_page':
    'Осы бетті өзіңізбен бірге алыңыз: жауаптарыңыз бен факторлар тізімі әңгімені жеңілдетеді.',
  'report.cannot_title': 'Бұл сервис не істей алмайды',
  'report.cannot_diagnosis':
    'Ол диагноз қоймайды. Сандар денсаулығыңыз туралы қорытындыны емес, ықтималдықты көрсетеді.',
  'report.cannot_treatment':
    'Ол ем мен дәрі тағайындамайды. Оның ұсыныстары жалпы және сізді білетін дәрігердің ' +
    'кеңесін алмастырмайды.',
  'report.new_assessment': 'Бағалаудан қайта өту',
  'report.history': 'Тарихты ашу',
  'report.model_version': 'Модель нұсқасы',
  'report.created_at': 'Бағалау күні',

  /* --------------------------------------------------------- risk levels */
  'risk.cvd': 'Жүрек-қан тамырлары аурулары',
  'risk.t2d': '2-типті қант диабеті',
  'risk.ckd': 'Созылмалы бүйрек ауруы',
  'risk.fld': 'Бауырдың майлы ауруы',
  'risk_short.cvd': 'Жүрек пен тамырлар',
  'risk_short.t2d': 'Диабет',
  'risk_short.ckd': 'Бүйрек',
  'risk_short.fld': 'Бауыр',
  'risk_category.low': 'Төмен қауіп',
  'risk_category.moderate': 'Орташа қауіп',
  'risk_category.high': 'Жоғары қауіп',
  'risk_category.very_high': 'Өте жоғары қауіп',

  /* -------------------------------------------------------------- units */
  'unit.years': 'жас',
  'unit.cm': 'см',
  'unit.kg': 'кг',
  'unit.bmi': 'кг/м²',
  'unit.mmhg': 'мм сын. бағ.',
  'unit.mmol': 'ммоль/л',
  'unit.bpm': 'соғу/мин',
  'unit.per_litre': 'бірл/л',

  /* ------------------------------------------------------------- history */
  'history.title': 'Қауіптер тарихы',
  'history.parts': 'Тарих бөлімдері',
  'history.part_risks': 'Қауіптер',
  'history.part_labs': 'Талдаулар',
  'history.intro': 'Аккаунтыңызда жасалған барлық бағалаулар.',
  'history.charts': 'Графиктер мен салыстыру',
  'history.loading': 'Бағалаулар жүктелуде …',
  'history.load_error': 'Бағалауларды жүктеу мүмкін болмады.',
  'history.delete_error': 'Жазбаны жою мүмкін болмады. Қайталап көріңіз.',
  'history.empty': 'Әзірге бағалаулар жоқ.',
  'history.start': 'Бағалаудан өту',
  'history.trend_title': 'Қаупіңіз қалай өзгеріп жатыр',
  'history.trend_intro':
    'Әр нүкте бір бағалауды көрсетеді. Мәнін көру үшін меңзерді апарыңыз немесе басыңыз.',
  'history.trend_models':
    'Тік үзік сызық модельдің жаңа нұсқасын белгілейді: осы жердегі күрт өзгеріс сізден емес, ' +
    'модельден болуы мүмкін.',
  'history.trend_table': 'Барлық бағалаулардағы қауіптер, алдымен жаңалары.',
  'history.trend_hint': 'Қауіптің қалай өзгеретінін көру үшін бағалаудан кемінде екі рет өтіңіз.',
  'history.list_title': 'Барлық бағалаулар',
  'history.list_caption': 'Осы аккаунттың бағалаулары, алдымен жаңалары.',
  'history.column_date': 'Күні',
  'history.model': 'Модель {version}',
  'history.column_actions': 'Әрекеттер',
  'history.open_report': 'Есепті ашу',
  'history.delete': 'Жазбаны жою',
  'history.delete_confirm': 'Бұл жазбаны жою керек пе? Оны қайтару мүмкін емес.',
  'history.delete_yes': 'Иә, жазбаны жою',
  'history.delete_cancel': 'Бас тарту',
  'history.deleted': 'Жазба жойылды.',
  'history.account_title': 'Сіздің деректеріңіз',
  'history.account_intro':
    'Аккаунтты барлық нәтижелерімен бірге жоя аласыз. Оны қайтару мүмкін емес.',
  'history.delete_account': 'Аккаунтты жою',
  'history.delete_account_confirm':
    'Аккаунтты және оның барлық жазбаларын жою керек пе? Оны қайтару мүмкін емес.',
  'history.delete_account_yes': 'Иә, аккаунтты жою',

  /* ------------------------------------------------------ administration */
  'admin.title': 'Әкімшілік ету',
  'admin.intro':
    'Аккаунттар және модель нұсқалары. Пайдаланушылардың денсаулық деректері мұнда көрінбейді.',
  'admin.forbidden': 'Бұл бет тек әкімшілерге қолжетімді.',
  'admin.loading': 'Жүктелуде …',
  'admin.error': 'Әрекет орындалмады. Қайталап көріңіз.',
  'admin.users_title': 'Аккаунттар',
  'admin.search_label': 'Пошта бойынша іздеу',
  'admin.search_submit': 'Іздеу',
  'admin.users_caption': 'Аккаунттар: {from}–{to}, барлығы {total}, алдымен жаңалары.',
  'admin.users_empty': 'Бұл сұрау бойынша аккаунт табылмады.',
  'admin.column_email': 'Пошта',
  'admin.column_created': 'Ашылған күні',
  'admin.column_assessments': 'Бағалаулар',
  'admin.column_status': 'Күйі',
  'admin.column_actions': 'Әрекеттер',
  'admin.role_admin': 'әкімші',
  'admin.active': 'Белсенді',
  'admin.inactive': 'Өшірулі',
  'admin.own_account': 'Сіздің аккаунтыңыз',
  'admin.deactivate': 'Өшіру',
  'admin.deactivate_label': '{email} аккаунтын өшіру',
  'admin.activate': 'Қосу',
  'admin.activate_label': '{email} аккаунтын қосу',
  'admin.deactivate_confirm':
    'Бұл аккаунтты өшіру керек пе? Пайдаланушы жүйеден бірден шығады. Жазбалары сақталады.',
  'admin.deactivate_yes': 'Иә, өшіру',
  'admin.cancel': 'Бас тарту',
  'admin.deactivated': '{email} аккаунты өшірілді.',
  'admin.activated': '{email} аккаунты қайта белсенді.',
  'admin.pages_label': 'Аккаунттар тізімінің беттері',
  'admin.previous': 'Жаңалары',
  'admin.next': 'Ескілері',
  'admin.models_title': 'Модель нұсқалары',
  'admin.models_caption': 'Алдымен сервер қазір пайдаланатын модельдер, содан кейін ескілері.',
  'admin.column_risk': 'Қауіп',
  'admin.column_version': 'Нұсқа',
  'admin.column_trained': 'Үйретілген күні',
  'admin.column_data': 'Үйретуге арналған деректер',
  'admin.column_auc': 'ROC-AUC',
  'admin.column_brier': 'Брайер көрсеткіші',
  'admin.column_results': 'Сақталған нәтижелер',
  'admin.model_current': 'қолданыста',
}
