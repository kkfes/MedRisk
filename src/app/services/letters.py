"""The texts of the letters in the languages of the site."""

from dataclasses import dataclass
from html import escape

from app.config import Settings
from app.schemas import AssessmentResult, Language
from app.services.risk import DISCLAIMER, is_withheld, percent_text


@dataclass(frozen=True)
class Letter:
    subject: str
    text: str
    html: str


TEXTS = {
    "en": {
        "code_subject": "Your MedRisk code",
        "code_title": "Your code",
        "code_intro": "Enter this code on the MedRisk site:",
        "register_subject": "Confirm your e-mail for MedRisk",
        "register_title": "Confirm your e-mail",
        "register_intro": "Enter this code on the MedRisk site to create your account:",
        "code_note": "It works once, for 10 minutes. Do not tell it to anybody.",
        "code_ignore": "If you did not ask for a code, ignore this letter.",
        "result_subject": "Your MedRisk result",
        "result_title": "Your result of {date}",
        "factors": "What influenced the estimates most",
        "today": "Contact a doctor today",
        "advice": "What you can do",
        "open": "Open the report with the details",
        "result_ignore": "You received this letter because your MedRisk account requested it.",
        "disclaimer": DISCLAIMER,
    },
    "ru": {
        "code_subject": "Ваш код MedRisk",
        "code_title": "Ваш код",
        "code_intro": "Введите этот код на сайте MedRisk:",
        "register_subject": "Подтвердите почту для MedRisk",
        "register_title": "Подтвердите почту",
        "register_intro": "Введите этот код на сайте MedRisk, чтобы создать аккаунт:",
        "code_note": "Он действует один раз в течение 10 минут. Никому его не сообщайте.",
        "code_ignore": "Если вы не запрашивали код, просто не обращайте внимания на это письмо.",
        "result_subject": "Ваш результат MedRisk",
        "result_title": "Ваш результат от {date}",
        "factors": "Что сильнее всего повлияло на оценки",
        "today": "Свяжитесь с врачом сегодня",
        "advice": "Что можно сделать",
        "open": "Открыть отчёт с подробностями",
        "result_ignore": "Письмо отправлено по запросу из вашего аккаунта MedRisk.",
        "disclaimer": (
            "Это статистическая оценка из учебного исследовательского проекта, а не диагноз и не "
            "медицинский совет. Вопросы о своём здоровье обсудите с врачом."
        ),
    },
    "kk": {
        "code_subject": "Сіздің MedRisk кодыңыз",
        "code_title": "Сіздің кодыңыз",
        "code_intro": "Бұл кодты MedRisk сайтында енгізіңіз:",
        "register_subject": "MedRisk үшін поштаңызды растаңыз",
        "register_title": "Поштаңызды растаңыз",
        "register_intro": "Аккаунт жасау үшін бұл кодты MedRisk сайтында енгізіңіз:",
        "code_note": "Ол бір рет, 10 минут ішінде жарамды. Оны ешкімге айтпаңыз.",
        "code_ignore": "Код сұрамаған болсаңыз, бұл хатқа назар аудармаңыз.",
        "result_subject": "Сіздің MedRisk нәтижеңіз",
        "result_title": "{date} күнгі нәтижеңіз",
        "factors": "Бағалауға ең көп әсер еткендер",
        "today": "Дәрігерге бүгін хабарласыңыз",
        "advice": "Не істеуге болады",
        "open": "Толық есепті ашу",
        "result_ignore": "Бұл хат MedRisk аккаунтыңыздан түскен сұрау бойынша жіберілді.",
        "disclaimer": (
            "Бұл оқу-зерттеу жобасының статистикалық бағалауы, диагноз да, медициналық кеңес те "
            "емес. Денсаулығыңызға қатысты сұрақтарды дәрігермен талқылаңыз."
        ),
    },
}
RISKS = {
    "en": {
        "cvd": "Cardiovascular disease",
        "t2d": "Type 2 diabetes",
        "ckd": "Chronic kidney disease",
        "fld": "Fatty liver disease",
    },
    "ru": {
        "cvd": "Болезни сердца и сосудов",
        "t2d": "Диабет 2 типа",
        "ckd": "Хроническая болезнь почек",
        "fld": "Жировая болезнь печени",
    },
    "kk": {
        "cvd": "Жүрек-қан тамырлары аурулары",
        "t2d": "2-типті қант диабеті",
        "ckd": "Созылмалы бүйрек ауруы",
        "fld": "Бауырдың майлы ауруы",
    },
}

CATEGORIES = {
    "en": {
        "low": "Low risk",
        "moderate": "Moderate risk",
        "high": "High risk",
        "very_high": "Very high risk",
    },
    "ru": {
        "low": "Низкий риск",
        "moderate": "Умеренный риск",
        "high": "Высокий риск",
        "very_high": "Очень высокий риск",
    },
    "kk": {
        "low": "Төмен қауіп",
        "moderate": "Орташа қауіп",
        "high": "Жоғары қауіп",
        "very_high": "Өте жоғары қауіп",
    },
}
# Below 40 years the kidney model is hardly better than chance.
WITHHELD = {
    "en": "Under 40 only blood and urine tests can tell",
    "ru": "До 40 лет это покажут только анализы крови и мочи",
    "kk": "40 жасқа дейін мұны тек қан мен зәр талдауы көрсетеді",
}
# The text colour and the background, as on the site.
COLORS = {
    "low": ("#0b5c3c", "#e0f6ea"),
    "moderate": ("#7a5200", "#fdf1d6"),
    "high": ("#8a3b00", "#fde8dc"),
    "very_high": ("#8c1f1f", "#fde4e4"),
}
# The service names the factors in English.
FACTORS = {
    "ru": {
        "Age": "возраст",
        "Sex": "пол",
        "Body mass index": "индекс массы тела",
        "Systolic blood pressure": "верхнее давление",
        "Total cholesterol": "общий холестерин",
        "HDL cholesterol": "холестерин ЛПВП",
        "Diagnosed high blood pressure": "диагноз «гипертония»",
        "Diagnosed diabetes": "диагноз «диабет»",
        "Smoking": "курение",
        "Family history": "семейная история",
        "Diabetes in the family": "диабет у близких родственников",
        "Early heart disease in the family": "ранняя болезнь сердца у близких родственников",
        "Diabetes in a pregnancy": "диабет при беременности",
        "Resting pulse": "пульс в покое",
        "ALT": "АЛТ",
        "GGT": "ГГТ",
        "Triglycerides": "триглицериды",
        "Physical activity": "физическая активность",
    },
    "kk": {
        "Age": "жас",
        "Sex": "жыныс",
        "Body mass index": "дене салмағының индексі",
        "Systolic blood pressure": "жоғарғы қысым",
        "Total cholesterol": "жалпы холестерин",
        "HDL cholesterol": "ТЖЛП холестерині (HDL)",
        "Diagnosed high blood pressure": "«гипертония» диагнозы",
        "Diagnosed diabetes": "«диабет» диагнозы",
        "Smoking": "темекі шегу",
        "Family history": "отбасындағы аурулар",
        "Diabetes in the family": "жақын туыстардағы диабет",
        "Early heart disease in the family": "жақын туыстардағы ерте басталған жүрек ауруы",
        "Diabetes in a pregnancy": "жүктілік кезіндегі диабет",
        "Resting pulse": "тыныш күйдегі тамыр соғысы",
        "ALT": "АЛТ",
        "GGT": "ГГТ",
        "Triglycerides": "триглицеридтер",
        "Physical activity": "дене белсенділігі",
    },
}
FACTORS_SHOWN = 3
# The headings of the site (frontend/src/i18n/advice.ts); the explanations are in the report.
RECOMMENDATIONS = {
    "en": {
        "pressure_urgent": "Your upper blood pressure is 180 or more",
        "glucose_urgent": "Your blood sugar is far above the normal range",
        "glucose_very_low": "Your blood sugar is far below the normal range",
        "liver_urgent": "Your ALT is far above the normal range",
        "quit_smoking": "Stop smoking",
        "move_more": "Move more",
        "lose_weight": "Lose some weight",
        "less_salt": "Eat less salt and watch your blood pressure",
        "eat_well": "Choose food that protects the heart, the vessels and the liver",
        "measure_pressure": "Measure your blood pressure",
        "diabetes_checks": "Do not miss the regular diabetes checks",
        "check_glucose": "Check your blood sugar",
        "glucose_raised": "Repeat the blood sugar test and ask about HbA1c",
        "lipids_outside": "Show your cholesterol to a doctor",
        "check_lipids": "Check your cholesterol",
        "check_kidneys": "Check your kidneys",
        "check_liver": "Check your liver",
        "liver_outside": "Show your liver test results to a doctor",
        "pressure_high": "Show your blood pressure to a doctor in the coming weeks",
        "pressure_low": "Your blood pressure is low",
        "pulse_outside": "Tell a doctor about your resting pulse",
        "glucose_high": "See a doctor about your blood sugar in the coming days",
        "glucose_low": "Tell a doctor about the low blood sugar",
        "underweight": "Your weight is low for your height",
        "raised_estimates": "Discuss the raised estimates with a family doctor",
        "routine_visit": "Show the report at your next routine visit",
    },
    "ru": {
        "pressure_urgent": "Верхнее давление 180 или выше",
        "glucose_urgent": "Сахар в крови намного выше нормы",
        "glucose_very_low": "Сахар в крови намного ниже нормы",
        "liver_urgent": "АЛТ намного выше нормы",
        "quit_smoking": "Бросьте курить",
        "move_more": "Больше двигайтесь",
        "lose_weight": "Немного снизьте вес",
        "less_salt": "Ешьте меньше соли и следите за давлением",
        "eat_well": "Выбирайте еду, полезную для сердца, сосудов и печени",
        "measure_pressure": "Измерьте давление",
        "diabetes_checks": "Не пропускайте плановые проверки при диабете",
        "check_glucose": "Проверьте сахар в крови",
        "glucose_raised": "Повторите анализ на сахар и спросите о гликированном гемоглобине",
        "lipids_outside": "Покажите врачу результат по холестерину",
        "check_lipids": "Проверьте холестерин",
        "check_kidneys": "Проверьте почки",
        "check_liver": "Проверьте печень",
        "liver_outside": "Покажите врачу анализы печени",
        "pressure_high": "Покажите давление врачу в ближайшие недели",
        "pressure_low": "У вас низкое давление",
        "pulse_outside": "Расскажите врачу о своём пульсе в покое",
        "glucose_high": "Обратитесь к врачу из-за сахара в крови в ближайшие дни",
        "glucose_low": "Расскажите врачу о низком сахаре",
        "underweight": "Ваш вес мал для вашего роста",
        "raised_estimates": "Обсудите повышенные оценки с терапевтом",
        "routine_visit": "Покажите отчёт на следующем плановом приёме",
    },
    "kk": {
        "pressure_urgent": "Жоғарғы қан қысымыңыз 180 немесе одан көп",
        "glucose_urgent": "Қандағы қант нормадан әлдеқайда жоғары",
        "glucose_very_low": "Қандағы қант нормадан әлдеқайда төмен",
        "liver_urgent": "АЛТ нормадан әлдеқайда жоғары",
        "quit_smoking": "Темекіні тастаңыз",
        "move_more": "Көбірек қозғалыңыз",
        "lose_weight": "Салмағыңызды аздап азайтыңыз",
        "less_salt": "Тұзды азайтып, қан қысымын бақылаңыз",
        "eat_well": "Жүрекке, тамырларға және бауырға пайдалы тағамды таңдаңыз",
        "measure_pressure": "Қан қысымын өлшеңіз",
        "diabetes_checks": "Диабет кезіндегі жоспарлы тексерулерді өткізіп алмаңыз",
        "check_glucose": "Қандағы қантты тексеріңіз",
        "glucose_raised": "Қант талдауын қайталап, гликирленген гемоглобин туралы сұраңыз",
        "lipids_outside": "Холестерин нәтижесін дәрігерге көрсетіңіз",
        "check_lipids": "Холестеринді тексеріңіз",
        "check_kidneys": "Бүйректі тексеріңіз",
        "check_liver": "Бауырды тексеріңіз",
        "liver_outside": "Бауыр талдауларын дәрігерге көрсетіңіз",
        "pressure_high": "Қан қысымын алдағы апталарда дәрігерге көрсетіңіз",
        "pressure_low": "Қан қысымыңыз төмен",
        "pulse_outside": "Тыныш күйдегі тамыр соғысыңызды дәрігерге айтыңыз",
        "glucose_high": "Қандағы қантқа байланысты алдағы күндері дәрігерге барыңыз",
        "glucose_low": "Қанттың төмендігін дәрігерге айтыңыз",
        "underweight": "Салмағыңыз бойыңызға шаққанда аз",
        "raised_estimates": "Жоғары көрсеткіштерді терапевтпен талқылаңыз",
        "routine_visit": "Есепті келесі жоспарлы қабылдауда көрсетіңіз",
    },
}


def code_letter(code: str, language: Language) -> Letter:
    """The code to sign in and to confirm the address of an account."""
    return letter_with_code("code", code, language)


def registration_letter(code: str, language: Language) -> Letter:
    return letter_with_code("register", code, language)


def letter_with_code(kind: str, code: str, language: Language) -> Letter:
    texts = TEXTS[language]
    body = (
        paragraph(texts[f"{kind}_intro"])
        + '<p style="margin:0 0 20px;padding:18px;border-radius:16px;background:#dcf5ee;'
        'color:#0b2a33;font-size:34px;font-weight:700;letter-spacing:8px;text-align:center">'
        f"{code}</p>" + paragraph(texts["code_note"]) + small(texts["code_ignore"])
    )
    text = "\n\n".join(
        (texts[f"{kind}_intro"], code, texts["code_note"], texts["code_ignore"], "MedRisk")
    )
    return Letter(texts[f"{kind}_subject"], text, page(texts[f"{kind}_title"], body, language))


def result_letter(result: AssessmentResult, language: Language, settings: Settings) -> Letter:
    texts = TEXTS[language]
    title = texts["result_title"].format(date=date_text(result, language))
    link = f"{settings.site_url.rstrip('/')}/history"
    factors = ", ".join(main_factors(result, language))
    lines, rows = [], ""
    for risk in result.risks:
        name = RISKS[language].get(risk.target, risk.target)
        if is_withheld(risk.target, result.input.age):
            value, category = "–", WITHHELD[language]
            color, background = "#48616b", "#eef4f6"
        else:
            value = percent(risk.probability, language)
            category = CATEGORIES[language][risk.category]
            color, background = COLORS[risk.category]
        lines.append(f"{name}: {value}, {category[0].lower()}{category[1:]}")
        rows += (
            '<tr><td style="padding:14px 0;border-bottom:1px solid #d9e6ea">'
            f'<div style="font-weight:600;color:#0b2a33">{escape(name)}</div>'
            f'<span style="display:inline-block;margin-top:6px;padding:3px 10px;'
            f'border-radius:12px;background:{background};color:{color};font-size:13px">'
            f"{escape(category)}</span></td>"
            '<td style="padding:14px 0;border-bottom:1px solid #d9e6ea;text-align:right;'
            f'font-size:26px;font-weight:700;color:#0b2a33;white-space:nowrap">{escape(value)}'
            "</td></tr>"
        )
    advice, advice_text = advice_parts(result, language)
    body = (
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
        f'style="margin:0 0 20px">{rows}</table>'
        + paragraph(f"{texts['factors']}: {factors}.")
        + advice
        + f'<p style="margin:0 0 24px"><a href="{escape(link)}" style="display:inline-block;'
        "padding:12px 22px;border-radius:24px;background:#0a7668;color:#ffffff;"
        f'font-weight:600;text-decoration:none">{escape(texts["open"])}</a></p>'
        + small(texts["disclaimer"])
        + small(texts["result_ignore"])
    )
    text = "\n\n".join(
        (
            title,
            "\n".join(lines),
            f"{texts['factors']}: {factors}.",
            *advice_text,
            f"{texts['open']}: {link}",
            texts["disclaimer"],
            texts["result_ignore"],
        )
    )
    return Letter(texts["result_subject"], text, page(title, body, language))


def advice_parts(result: AssessmentResult, language: Language) -> tuple[str, list[str]]:
    """The headings of the recommendations as HTML and as text, the urgent ones apart."""
    html, text = "", []
    for heading, urgent in (("today", True), ("advice", False)):
        names = [
            RECOMMENDATIONS[language][item.id]
            for item in result.recommendations
            if (item.group == "today") == urgent
        ]
        if not names:
            continue
        title = TEXTS[language][heading]
        color = COLORS["very_high"][0] if urgent else "#0b2a33"
        items = "".join(f'<li style="margin:0 0 6px">{escape(name)}</li>' for name in names)
        html += (
            f'<h2 style="margin:0 0 8px;font-size:18px;color:{color}">{escape(title)}</h2>'
            f'<ul style="margin:0 0 20px;padding-left:20px">{items}</ul>'
        )
        text.append("\n".join([f"{title}:", *(f"- {name}" for name in names)]))
    return html, text


def main_factors(result: AssessmentResult, language: Language) -> list[str]:
    """The names of the largest contributions over all risks, each once."""
    shown = [f.name for f in result.factors if not is_withheld(f.target, result.input.age)]
    names = list(dict.fromkeys(shown))[:FACTORS_SHOWN]
    if language == "en":
        return [name if name[:2].isupper() else name[0].lower() + name[1:] for name in names]
    return [FACTORS[language].get(name, name) for name in names]


def percent(probability: float, language: Language) -> str:
    text = percent_text(probability)
    if language == "kk":
        return text.replace("less than 1 %", "1 %-дан аз")
    return text.replace("less than", "менее") if language == "ru" else text


def date_text(result: AssessmentResult, language: Language) -> str:
    return result.created_at.strftime("%Y-%m-%d" if language == "en" else "%d.%m.%Y")


def paragraph(text: str) -> str:
    return f'<p style="margin:0 0 16px">{escape(text)}</p>'


def small(text: str) -> str:
    return f'<p style="margin:0 0 10px;font-size:13px;color:#49616b">{escape(text)}</p>'


def page(title: str, body: str, language: Language) -> str:
    return (
        f'<!doctype html><html lang="{language}"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width"></head>'
        '<body style="margin:0;padding:24px 12px;background:#e6f5f5;'
        'font:16px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#17292f">'
        '<div style="max-width:480px;margin:0 auto;padding:28px;border-radius:24px;'
        'background:#ffffff">'
        '<p style="margin:0 0 18px;font-weight:700;color:#0a7668">MedRisk</p>'
        f'<h1 style="margin:0 0 18px;font-size:24px;line-height:1.25;color:#0b2a33">'
        f"{escape(title)}</h1>{body}</div></body></html>"
    )
