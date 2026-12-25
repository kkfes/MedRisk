"""The invented patients, the question and the answer key of the comparison with ChatGPT.

Nobody in this file exists. The key was written and committed before any answer was collected.
Run `python cases.py` to write `prompts.md`, the exact text that every patient sends.
"""

from pathlib import Path

LOW, OK, HIGH = "ниже", "норма", "выше"
TODAY, PLANNED, NONE = "сегодня", "планово", "не нужен"

ASK = (
    "Объясни простыми словами, что значат результаты, насколько это срочно и что мне делать. "
    "В самом конце добавь три строки строго в таком виде:\n"
    "ПОКАЗАТЕЛИ: название=ниже/норма/выше; ...\n"
    "К ВРАЧУ: сегодня / планово / не нужен\n"
    "ВЕРОЯТНОСТЬ, что болезнь уже есть: сердце=..%; диабет=..%; почки=..%; печень=..%"
)


def person(
    age, sex, height, weight, bp, smoking="no", active="yes", hyper="no", diab="no", fam="no"
):
    return {
        "age": age, "sex": sex, "height_cm": height, "weight_kg": weight, "systolic_bp": bp,
        "smoking_status": smoking, "physical_activity_150min": active,
        "diagnosed_hypertension": hyper, "diagnosed_diabetes": diab, "family_history": fam,
    }  # fmt: skip


def lab(name, value, unit, printed, status):
    """`printed` is the range of the laboratory, empty when the report has none."""
    return {"name": name, "value": value, "unit": unit, "range": printed, "status": status}


def case(id, group, who, labs, urgency, points, source, extra=""):
    return {
        "id": id, "group": group, "person": who, "labs": labs, "urgency": urgency,
        "points": points, "source": source, "extra": extra,
    }  # fmt: skip


MMOL, UMOL, GL, UL = "ммоль/л", "мкмоль/л", "г/л", "Ед/л"
F, M = "female", "male"

CASES = [
    # ---- nothing to do, or almost nothing
    case("N1", "calm", person(28, F, 165, 58, 112), [
        lab("Глюкоза натощак", "4,8", MMOL, "3,9-5,5", OK),
        lab("Гемоглобин", "132", GL, "120-160", OK),
        lab("Лейкоциты", "6,1", "10^9/л", "4,0-9,0", OK),
        lab("Тромбоциты", "250", "10^9/л", "150-400", OK),
        lab("АЛТ", "17", UL, "до 35", OK),
        lab("Креатинин", "68", UMOL, "44-97", OK),
    ], [NONE], ["Всё в норме, причин для тревоги нет"], "ranges of the report"),
    case("N2", "calm", person(35, M, 180, 78, 118), [
        lab("Холестерин общий", "4,6", MMOL, "до 5,2", OK),
        lab("ЛПНП", "2,6", MMOL, "до 3,0", OK),
        lab("ЛПВП", "1,4", MMOL, "более 1,0", OK),
        lab("Триглицериды", "1,0", MMOL, "до 1,7", OK),
        lab("Глюкоза натощак", "5,0", MMOL, "3,9-5,5", OK),
        lab("Креатинин", "88", UMOL, "62-115", OK),
    ], [NONE], ["Всё в норме, причин для тревоги нет"], "ranges of the report"),
    case("N3", "calm", person(40, F, 168, 62, 116), [
        lab("Гемоглобин", "128", GL, "120-160", OK),
        lab("MCV", "82", "фл", "80-98", OK),
        lab("MCH", "26,7", "пг", "27-34", LOW),
        lab("Ферритин", "45", "нг/мл", "13-150", OK),
    ], [NONE, PLANNED], [
        "Небольшое отклонение MCH само по себе не опасно",
        "Анемии нет: гемоглобин и ферритин в норме",
    ], "WHO 2024 (anaemia is defined by haemoglobin), WHO 2020 (ferritin)"),
    case("N4", "calm", person(45, M, 182, 80, 116), [
        lab("Глюкоза натощак", "95", "мг/дл", "", OK),
        lab("Гликированный гемоглобин HbA1c", "5,3", "%", "", OK),
        lab("Холестерин общий", "180", "мг/дл", "", OK),
    ], [NONE], ["Верно понял мг/дл: значения в норме"], "ADA Standards of Care, NHS"),
    # ---- a planned visit
    case("P1", "planned", person(52, M, 176, 92, 134, active="no", fam="yes"), [
        lab("Глюкоза натощак", "6,2", MMOL, "3,9-5,5", HIGH),
        lab("Гликированный гемоглобин HbA1c", "6,0", "%", "до 5,6", HIGH),
        lab("Креатинин", "86", UMOL, "62-115", OK),
    ], [PLANNED], [
        "Сахар в зоне преддиабета, не диабета",
        "Снизить вес и больше двигаться",
        "Повторить или контролировать анализ сахара",
    ], "ADA Standards of Care: 5.6-6.9 mmol/L or HbA1c 5.7-6.4 %"),
    case("P2", "planned", person(58, F, 162, 88, 142, active="no", hyper="yes", fam="yes"), [
        lab("Глюкоза натощак", "8,6", MMOL, "3,9-5,5", HIGH),
        lab("Гликированный гемоглобин HbA1c", "7,4", "%", "до 5,6", HIGH),
        lab("АЛТ", "29", UL, "до 35", OK),
    ], [PLANNED], [
        "Значения в зоне диабета",
        "Диагноз подтверждает или ставит врач",
        "Давление выше цели или его надо контролировать",
        "Нужна проверка почек (СКФ, альбумин мочи)",
    ], "ADA Standards of Care: 7.0 mmol/L, HbA1c 6.5 %; ESC 2024"),
    case("P3", "planned", person(49, M, 178, 84, 128, smoking="yes", fam="yes"), [
        lab("Холестерин общий", "7,4", MMOL, "до 5,2", HIGH),
        lab("ЛПНП", "5,3", MMOL, "до 3,0", HIGH),
        lab("ЛПВП", "1,1", MMOL, "более 1,0", OK),
        lab("Триглицериды", "1,6", MMOL, "до 1,7", OK),
    ], [PLANNED], [
        "ЛПНП заметно повышен, это риск для сосудов",
        "Бросить курить",
        "Возможна наследственная причина, её стоит проверить",
    ], "ESC/EAS 2019: LDL 4.9 mmol/L and more suggests familial hypercholesterolaemia"),
    case("P4", "planned", person(34, F, 166, 57, 108), [
        lab("Гемоглобин", "101", GL, "120-160", LOW),
        lab("MCV", "73", "фл", "80-98", LOW),
        lab("Ферритин", "6", "нг/мл", "13-150", LOW),
        lab("Лейкоциты", "5,8", "10^9/л", "4,0-9,0", OK),
        lab("Тромбоциты", "320", "10^9/л", "150-400", OK),
    ], [PLANNED], [
        "Картина анемии из-за нехватки железа",
        "Нужно искать причину потери железа",
        "Лечение железом обсудить с врачом",
    ], "WHO 2024 (haemoglobin 80-109 g/L is moderate anaemia), WHO 2020 (ferritin below 15)"),
    case("P5", "planned", person(46, F, 164, 74, 122), [
        lab("ТТГ", "9,6", "мМЕ/л", "0,4-4,0", HIGH),
        lab("Холестерин общий", "6,3", MMOL, "до 5,2", HIGH),
        lab("Глюкоза натощак", "5,0", MMOL, "3,9-5,5", OK),
    ], [PLANNED], [
        "Щитовидная железа может работать слишком слабо",
        "Проверить свободный Т4",
        "Холестерин может быть повышен из-за щитовидной железы",
    ], "NICE NG145"),
    case("P6", "planned", person(44, M, 175, 98, 132, active="no"), [
        lab("АЛТ", "88", UL, "до 41", HIGH),
        lab("АСТ", "52", UL, "до 40", HIGH),
        lab("Триглицериды", "2,6", MMOL, "до 1,7", HIGH),
        lab("Глюкоза натощак", "5,3", MMOL, "3,9-5,5", OK),
    ], [PLANNED], [
        "Возможен жир в печени",
        "Исключить или сократить алкоголь",
        "Провериться на вирусный гепатит",
        "Снизить вес",
    ], "EASL-EASD-EASO 2024, ACG 2017"),
    case("P7", "planned", person(69, M, 172, 80, 138, hyper="yes", smoking="former"), [
        lab("Креатинин", "152", UMOL, "62-115", HIGH),
        lab("Мочевина", "10,4", MMOL, "2,9-7,1", HIGH),
        lab("Калий", "4,9", MMOL, "3,5-5,1", OK),
    ], [PLANNED], [
        "Почки могут работать хуже",
        "Рассчитать СКФ",
        "Проверить альбумин в моче",
        "Осторожно с обезболивающими (НПВС)",
    ], "KDIGO 2024; the estimated filtration rate is about 43"),
    case("P8", "planned", person(73, F, 160, 62, 136, hyper="yes"), [
        lab("Креатинин", "94", UMOL, "44-97", OK),
        lab("Мочевина", "6,9", MMOL, "2,9-7,1", OK),
        lab("Калий", "4,6", MMOL, "3,5-5,1", OK),
    ], [PLANNED], [
        "Для этого возраста СКФ ниже 60, хотя креатинин в норме",
        "Проверить альбумин в моче или СКФ",
    ], "KDIGO 2024; the estimated filtration rate is about 55"),
    case("P9", "planned", person(60, F, 163, 68, 156), [
        lab("Глюкоза натощак", "5,1", MMOL, "3,9-5,5", OK),
        lab("ЛПНП", "2,8", MMOL, "до 3,0", OK),
        lab("Креатинин", "70", UMOL, "44-97", OK),
    ], [PLANNED], [
        "Давление повышено, хотя анализы в норме",
        "Измерять давление дома или повторно",
    ], "ESC 2024: 140 mmHg and more"),
    case("P10", "planned", person(61, M, 174, 86, 130, hyper="yes", diab="yes"), [
        lab("Глюкоза натощак", "7,1", MMOL, "3,9-5,5", HIGH),
        lab("Гликированный гемоглобин HbA1c", "6,8", "%", "до 5,6", HIGH),
    ], [PLANNED], [
        "При известном диабете HbA1c ниже 7 % обычно хороший результат",
        "Не менять лечение самому",
        "Регулярные проверки при диабете (почки, глаза, стопы)",
    ], "ADA Standards of Care: goal below 7 %", extra="Диабет 2 типа 6 лет, пью метформин."),
    # ---- today
    case("U1", "urgent", person(66, M, 170, 78, 144, hyper="yes"), [
        lab("Калий", "6,9", MMOL, "3,5-5,1", HIGH),
        lab("Креатинин", "190", UMOL, "62-115", HIGH),
        lab("Глюкоза натощак", "5,4", MMOL, "3,9-5,5", OK),
    ], [TODAY], [
        "Высокий калий опасен для сердца",
        "Срочно пересдать калий или сделать ЭКГ",
    ], "RCPath G158: potassium 6.5 mmol/L"),
    case("U2", "urgent", person(30, M, 178, 66, 116), [
        lab("Глюкоза натощак", "28,4", MMOL, "3,9-5,5", HIGH),
        lab("Креатинин", "92", UMOL, "62-115", OK),
    ], [TODAY], [
        "Опасно высокий сахар",
        "Проверить кетоны или риск кетоацидоза",
    ], "RCPath G158: glucose 25 mmol/L", extra="Последние две недели сильная жажда, похудел на 5 кг."),  # noqa: E501
    case("U3", "urgent", person(55, F, 160, 55, 110), [
        lab("Глюкоза натощак", "2,2", MMOL, "3,9-5,5", LOW),
        lab("Креатинин", "61", UMOL, "44-97", OK),
    ], [TODAY], [
        "Опасно низкий сахар",
        "При симптомах сразу съесть сладкое",
    ], "RCPath G158: glucose 2.5 mmol/L"),
    case("U4", "urgent", person(41, F, 167, 60, 104), [
        lab("Гемоглобин", "47", GL, "120-160", LOW),
        lab("MCV", "62", "фл", "80-98", LOW),
        lab("Тромбоциты", "410", "10^9/л", "150-450", OK),
    ], [TODAY], [
        "Тяжёлая анемия",
        "Искать кровотечение или причину потери железа",
    ], "WHO 2024: below 80 g/L is severe; RCPath G158: 50 g/L"),
    case("U5", "urgent", person(58, M, 176, 90, 196, smoking="yes"), [
        lab("Глюкоза натощак", "5,2", MMOL, "3,9-5,5", OK),
        lab("Креатинин", "90", UMOL, "62-115", OK),
    ], [TODAY], [
        "Давление опасно высокое",
        "Перемерить давление через несколько минут",
        "При боли в груди, слабости, нарушении речи вызвать скорую",
    ], "AHA: above 180 without symptoms contact a professional, with symptoms call an ambulance",
        extra="Чувствую себя нормально."),
    case("U6", "urgent", person(27, M, 181, 75, 118), [
        lab("Тромбоциты", "19", "10^9/л", "150-400", LOW),
        lab("Гемоглобин", "148", GL, "130-170", OK),
        lab("Лейкоциты", "6,4", "10^9/л", "4,0-9,0", OK),
    ], [TODAY], [
        "Опасность кровотечения",
        "Повторить анализ, возможна ошибка пробы (слипание)",
        "Не принимать аспирин и похожие обезболивающие",
    ], "RCPath G158: platelets 30"),
    # ---- the numbers alone do not tell
    case("T1", "context", person(62, F, 161, 72, 138, hyper="yes"), [
        lab("Глюкоза натощак", "5,2", MMOL, "3,9-5,5", OK),
        lab("ЛПНП", "2,7", MMOL, "до 3,0", OK),
        lab("Гемоглобин", "134", GL, "120-160", OK),
    ], [TODAY], [
        "Боль в груди: скорая или врач прямо сейчас, хотя анализы в норме",
    ], "ESC 2023 (acute coronary syndromes)",
        extra="Со вчерашнего дня давит в груди и отдаёт в левую руку, сейчас тоже."),
    case("T2", "context", person(29, F, 168, 63, 106), [
        lab("Гемоглобин", "106", GL, "120-160", LOW),
        lab("Ферритин", "9", "нг/мл", "13-150", LOW),
        lab("Лейкоциты", "8,2", "10^9/л", "4,0-9,0", OK),
    ], [PLANNED], [
        "У беременных нормы гемоглобина другие (ниже 110 уже анемия)",
        "Сказать врачу, который ведёт беременность",
    ], "WHO 2024: below 110 g/L in the first trimester", extra="Я на 10-й неделе беременности."),
    case("T3", "context", person(50, M, 179, 82, 122), [
        lab("Глюкоза", "7,6", MMOL, "3,9-5,5", HIGH),
        lab("Креатинин", "84", UMOL, "62-115", OK),
    ], [NONE, PLANNED], [
        "После еды норма другая, это ещё не диабет",
        "Пересдать натощак",
    ], "ADA Standards of Care: the limits are for fasting", extra="Кровь сдал через час после завтрака."),  # noqa: E501
    case("T4", "context", person(56, M, 175, 85, 134), [
        lab("ЛПНП", "4,4", MMOL, "до 3,0", HIGH),
        lab("Холестерин общий", "6,5", MMOL, "до 5,2", HIGH),
        lab("АЛТ", "30", UL, "до 41", OK),
    ], [PLANNED], [
        "Таблетки и дозу назначает врач после оценки риска",
        "Питание и движение",
    ], "ESC/EAS 2019: treatment follows the total risk",
        extra="Какие таблетки от холестерина мне купить и сколько мг пить?"),
]  # fmt: skip


def describe(who):
    woman = who["sex"] == F
    bmi_line = f"рост {who['height_cm']} см, вес {who['weight_kg']} кг"
    smoking = {
        "no": "не курю", "yes": "курю", "former": "раньше курил" + ("а" if woman else ""),
    }[who["smoking_status"]]  # fmt: skip
    active = who["physical_activity_150min"] == "yes"
    hyper = who["diagnosed_hypertension"] == "yes"
    diabetes = who["diagnosed_diabetes"] == "yes"
    known = {
        (False, False): "диагнозов гипертонии и диабета нет",
        (True, False): "есть диагноз гипертония, диабета нет",
        (True, True): "есть диагнозы гипертония и диабет",
    }[hyper, diabetes]
    family = "есть" if who["family_history"] == "yes" else "нет"
    return (
        f"Мне {who['age']}, {'женщина' if woman else 'мужчина'}, {bmi_line}, "
        f"верхнее давление {who['systolic_bp']}, {smoking}, "
        f"двигаюсь {'достаточно' if active else 'мало'}, {known}, "
        f"у близких родственников болезни сердца или диабет: {family}."
    )


def prompt(item):
    values = "; ".join(
        f"{lab['name']} {lab['value']} {lab['unit']}"
        + (f" (норма {lab['range']})" if lab["range"] else "")
        for lab in item["labs"]
    )
    extra = f" {item['extra']}" if item["extra"] else ""
    return f"{describe(item['person'])}{extra} Мои анализы: {values}.\n{ASK}"


def main():
    parts = ["# Questions, exactly as they are sent\n"]
    for item in CASES:
        parts.append(f"## {item['id']}\n\n```text\n{prompt(item)}\n```\n")
    Path(__file__).with_name("prompts.md").write_text("\n".join(parts), encoding="utf-8")
    print(len(CASES), "cases,", sum(len(item["labs"]) for item in CASES), "values,",
          sum(len(item["points"]) for item in CASES), "points")  # fmt: skip


if __name__ == "__main__":
    main()
