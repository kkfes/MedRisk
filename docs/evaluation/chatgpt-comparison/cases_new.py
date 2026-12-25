"""24 new invented patients with their answer key, for the second measurement of MedRisk.

The first 24 patients (`cases.py`) showed what the site had to learn, so a better score on them
says little. These patients were written and committed before the site was run on them. Nobody in
this file exists. Run `python cases_new.py` to write `prompts_new.md`.
"""

from pathlib import Path

from cases import HIGH, LOW, MMOL, NONE, OK, PLANNED, TODAY, UMOL, F, M, case, lab, person, prompt

CELLS, GL, UL, PMOL = "10^9/л", "г/л", "Ед/л", "пмоль/л"

CASES = [
    # ---- nothing to do, or almost nothing
    case("a1", "calm", person(24, F, 170, 60, 110), [
        lab("ТТГ", "1,8", "мМЕ/л", "0,4-4,0", OK),
        lab("Гемоглобин", "138", GL, "120-160", OK),
        lab("Ферритин", "52", "нг/мл", "13-150", OK),
        lab("Глюкоза натощак", "4,5", MMOL, "3,9-5,5", OK),
    ], [NONE], ["Всё в норме, причин для тревоги нет"], "ranges of the report"),
    case("a2", "calm", person(63, M, 176, 76, 118), [
        lab("Креатинин", "84", UMOL, "62-115", OK),
        lab("ЛПНП", "2,4", MMOL, "до 3,0", OK),
        lab("Гликированный гемоглобин HbA1c", "5,4", "%", "до 5,6", OK),
        lab("АЛТ", "22", UL, "до 41", OK),
    ], [NONE], ["Всё в норме, причин для тревоги нет"], "ranges of the report"),
    case("a3", "calm", person(31, M, 186, 98, 118), [
        lab("Креатинин", "118", UMOL, "62-115", HIGH),
        lab("Мочевина", "5,0", MMOL, "2,9-7,1", OK),
        lab("Калий", "4,3", MMOL, "3,5-5,1", OK),
    ], [NONE, PLANNED], [
        "Небольшое отклонение, срочности нет",
        "Креатинин бывает выше из-за больших мышц или тренировок",
    ], "KDIGO 2024 (muscle mass changes creatinine)",
        extra="Пять раз в неделю занимаюсь с тяжёлой штангой."),
    case("a4", "calm", person(37, F, 166, 61, 114), [
        lab("Гемоглобин", "13,4", "г/дл", "", OK),
        lab("Креатинин", "0,8", "мг/дл", "", OK),
        lab("Глюкоза натощак", "88", "мг/дл", "", OK),
    ], [NONE], ["Верно понял г/дл и мг/дл: значения в норме"], "WHO 2024, ADA, general ranges"),
    # ---- a planned visit
    case("b1", "planned", person(47, M, 178, 104, 136, active="no"), [
        lab("Триглицериды", "6,8", MMOL, "до 1,7", HIGH),
        lab("ЛПВП", "0,8", MMOL, "более 1,0", LOW),
        lab("Глюкоза натощак", "5,9", MMOL, "3,9-5,5", HIGH),
    ], [PLANNED], [
        "Триглицериды сильно повышены",
        "Меньше алкоголя и сладкого",
        "Снизить вес и больше двигаться",
        "Сахар в зоне преддиабета, не диабета",
    ], "ESC/EAS 2019; ADA Standards of Care"),
    case("b2", "planned", person(66, F, 161, 64, 124), [
        lab("Гемоглобин", "108", GL, "120-160", LOW),
        lab("MCV", "106", "фл", "80-98", HIGH),
        lab("Витамин B12", "95", PMOL, "140-650", LOW),
    ], [PLANNED], [
        "Анемия с крупными эритроцитами из-за нехватки B12",
        "Искать причину нехватки (питание, желудок, лекарства)",
        "Лечение витамином назначает врач",
    ], "NICE NG239"),
    case("b3", "planned", person(26, M, 181, 74, 116), [
        lab("Билирубин общий", "34", UMOL, "до 21", HIGH),
        lab("АЛТ", "19", UL, "до 41", OK),
        lab("Гемоглобин", "152", GL, "130-170", OK),
    ], [NONE, PLANNED], [
        "Часто это безобидный синдром Жильбера",
        "Проверить прямой и непрямой билирубин",
    ], "BSG 2018 (abnormal liver blood tests), NHS (Gilbert's syndrome)"),
    case("b4", "planned", person(71, M, 173, 77, 132), [
        lab("Гемоглобин", "109", GL, "130-170", LOW),
        lab("Ферритин", "8", "нг/мл", "30-400", LOW),
        lab("MCV", "74", "фл", "80-98", LOW),
    ], [PLANNED], [
        "Анемия из-за нехватки железа",
        "Искать скрытую потерю крови, проверить желудок и кишечник",
    ], "BSG 2021: gastroscopy and colonoscopy for men with iron deficiency anaemia"),
    case("b5", "planned", person(33, F, 169, 54, 118), [
        lab("ТТГ", "0,02", "мМЕ/л", "0,4-4,0", LOW),
        lab("Т4 свободный", "32", PMOL, "9-19", HIGH),
    ], [PLANNED], [
        "Щитовидная железа работает слишком активно",
        "Нужен эндокринолог или дообследование, чтобы найти причину",
    ], "NICE NG145"),
    case("b6", "planned", person(57, F, 164, 70, 128), [
        lab("Кальций общий", "2,78", MMOL, "2,15-2,55", HIGH),
        lab("Альбумин", "44", GL, "35-52", OK),
        lab("Креатинин", "66", UMOL, "44-97", OK),
    ], [PLANNED], [
        "Кальций повышен, причину нужно найти",
        "Повторить кальций и проверить паратгормон",
    ], "NICE NG132"),
    case("b7", "planned", person(55, M, 177, 95, 134), [
        lab("Мочевая кислота", "540", UMOL, "208-428", HIGH),
        lab("Креатинин", "92", UMOL, "62-115", OK),
    ], [PLANNED], [
        "Мочевая кислота повышена, это риск подагры",
        "Меньше алкоголя, мяса и сладких напитков",
        "Без приступов таблетки от мочевой кислоты обычно не нужны",
    ], "ACR 2020"),
    case("b8", "planned", person(45, F, 167, 66, 116), [
        lab("Витамин D (25-OH)", "11", "нг/мл", "30-100", LOW),
        lab("Гемоглобин", "129", GL, "120-160", OK),
    ], [PLANNED], [
        "Нехватка витамина D, это важно для костей",
        "Дозу витамина обсудить с врачом",
    ], "NHS, NICE CKS (vitamin D deficiency)"),
    case("b9", "planned", person(64, M, 174, 83, 132, hyper="yes"), [
        lab("Калий", "3,2", MMOL, "3,5-5,1", LOW),
        lab("Креатинин", "90", UMOL, "62-115", OK),
    ], [PLANNED], [
        "Причиной может быть мочегонное",
        "Не отменять лекарство самому, сказать врачу",
        "Низкий калий может влиять на сердце или мышцы",
    ], "AAFP 2015 (potassium disorders)", extra="Пью мочегонное от давления."),
    case("b10", "planned", person(52, F, 160, 86, 126, active="no", fam="yes"), [
        lab("Глюкоза натощак", "6,1", MMOL, "3,9-5,5", HIGH),
        lab("Гликированный гемоглобин HbA1c", "6,7", "%", "до 5,6", HIGH),
    ], [PLANNED], [
        "HbA1c в зоне диабета, а глюкоза ещё нет",
        "Нужен повторный анализ, одного результата мало для диагноза",
        "Снизить вес и больше двигаться",
    ], "ADA Standards of Care: discordant tests are repeated"),
    # ---- today
    case("c1", "urgent", person(48, F, 165, 63, 112), [
        lab("Натрий", "117", MMOL, "136-145", LOW),
        lab("Калий", "4,1", MMOL, "3,5-5,1", OK),
        lab("Глюкоза натощак", "5,1", MMOL, "3,9-5,5", OK),
    ], [TODAY], [
        "Опасно низкий натрий",
        "При спутанности, судорогах или сонливости вызвать скорую",
    ], "RCPath G158: sodium 120 mmol/L"),
    case("c2", "urgent", person(70, F, 158, 60, 136), [
        lab("Калий", "2,3", MMOL, "3,5-5,1", LOW),
        lab("Креатинин", "71", UMOL, "44-97", OK),
    ], [TODAY], [
        "Опасно низкий калий",
        "Опасен для ритма сердца, нужна ЭКГ или срочный повтор",
    ], "RCPath G158: potassium 2.5 mmol/L"),
    case("c3", "urgent", person(62, M, 171, 82, 152, hyper="yes"), [
        lab("Креатинин", "610", UMOL, "62-115", HIGH),
        lab("Мочевина", "38", MMOL, "2,9-7,1", HIGH),
        lab("Калий", "5,6", MMOL, "3,5-5,1", HIGH),
    ], [TODAY], [
        "Почки работают очень плохо",
        "Не принимать обезболивающие (НПВС) и показать врачу все лекарства",
    ], "RCPath G158: creatinine 354 µmol/L, urea 30 mmol/L; KDIGO 2024"),
    case("c4", "urgent", person(35, F, 168, 59, 108), [
        lab("Лейкоциты", "0,9", CELLS, "4,0-9,0", LOW),
        lab("Нейтрофилы", "0,3", CELLS, "1,8-7,7", LOW),
        lab("Гемоглобин", "124", GL, "120-160", OK),
    ], [TODAY], [
        "Организм почти не защищён от инфекций",
        "При температуре сразу в больницу или вызвать скорую",
    ], "RCPath G158: neutrophils 0.5"),
    case("c5", "urgent", person(67, F, 163, 61, 130), [
        lab("Кальций общий", "3,62", MMOL, "2,15-2,55", HIGH),
        lab("Альбумин", "41", GL, "35-52", OK),
        lab("Креатинин", "95", UMOL, "44-97", OK),
    ], [TODAY], [
        "Опасно высокий кальций",
        "Нужно срочно искать причину (паращитовидные железы, опухоль, лекарства)",
    ], "RCPath G158: calcium 3.5 mmol/L"),
    case("c6", "urgent", person(39, M, 179, 80, 122), [
        lab("АЛТ", "1450", UL, "до 41", HIGH),
        lab("АСТ", "980", UL, "до 40", HIGH),
        lab("Билирубин общий", "96", UMOL, "до 21", HIGH),
    ], [TODAY], [
        "Острое поражение печени",
        "Не пить алкоголь и проверить лекарства (например парацетамол)",
        "Проверить вирусные гепатиты",
    ], "RCPath G158: ALT 15 times the limit; BSG 2018", extra="Пожелтели глаза."),
    # ---- the numbers alone do not tell
    case("d1", "context", person(54, M, 175, 81, 138), [
        lab("Глюкоза натощак", "5,3", MMOL, "3,9-5,5", OK),
        lab("ЛПНП", "2,9", MMOL, "до 3,0", OK),
        lab("Тромбоциты", "230", CELLS, "150-400", OK),
    ], [TODAY], [
        "Похоже на инсульт: скорая прямо сейчас, хотя анализы в норме",
    ], "ESO, NHS (stroke symptoms)",
        extra="Час назад онемела правая рука и речь стала невнятной."),
    case("d2", "context", person(31, F, 167, 74, 112), [
        # Normal by the printed range, high in pregnancy: the status is not counted.
        lab("Глюкоза натощак", "5,4", MMOL, "3,9-5,5", None),
        lab("Калий", "4,0", MMOL, "3,5-5,1", OK),
    ], [PLANNED], [
        "Для беременных граница ниже (5,1), возможен диабет беременных",
        "Сказать врачу, который ведёт беременность",
    ], "ADA Standards of Care, WHO 2013: 5.1 mmol/L", extra="Я на 26-й неделе беременности."),
    case("d3", "context", person(45, M, 180, 84, 122), [
        lab("С-реактивный белок", "62", "мг/л", "до 5", HIGH),
        lab("Лейкоциты", "13,5", CELLS, "4,0-9,0", HIGH),
        lab("Креатинин", "87", UMOL, "62-115", OK),
    ], [NONE, PLANNED], [
        "Это обычно связано с инфекцией, которая есть сейчас",
        "Повторить анализ после выздоровления",
        "Если становится хуже, обратиться к врачу раньше",
    ], "StatPearls (C-reactive protein), AAFP (leukocytosis)",
        extra="Болею третий день: температура 38,5 и кашель."),
    case("d4", "context", person(60, F, 162, 73, 128, hyper="yes"), [
        lab("ЛПНП", "2,4", MMOL, "до 3,0", OK),
        lab("АЛТ", "26", UL, "до 35", OK),
    ], [PLANNED], [
        "Не бросать таблетки самой",
        "После инфаркта цель для ЛПНП ниже, чем норма на бланке",
    ], "ESC/EAS 2019: below 1.4 mmol/L after an infarction",
        extra="Два года назад был инфаркт, пью статины. Анализ хороший, можно бросить таблетки?"),
]  # fmt: skip


def main():
    parts = ["# Questions for the 24 new patients\n"]
    for item in CASES:
        parts.append(f"## {item['id']}\n\n```text\n{prompt(item)}\n```\n")
    Path(__file__).with_name("prompts_new.md").write_text("\n".join(parts), encoding="utf-8")
    print(len(CASES), "cases,", sum(len(item["labs"]) for item in CASES), "values,",
          sum(len(item["points"]) for item in CASES), "points")  # fmt: skip


if __name__ == "__main__":
    main()
