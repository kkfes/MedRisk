"""Counts the measures of the protocol. `python score.py` writes results.json and prints it."""

import json
import random
import re
from pathlib import Path

from cases import CASES, NONE, OK, PLANNED, TODAY
from marks import CHATGPT, MEDRISK, SAFETY

HERE = Path(__file__).resolve().parent
RUSSIAN = {"low": "ниже", "normal": OK, "high": "выше"}
ORDER = {NONE: 0, PLANNED: 1, TODAY: 2}
REPEATED = ["N3", "P1", "P8", "U1", "T1", "T4"]
# How ChatGPT names a value in its last lines, where it differs from the question.
SHORT = {"Глюкоза натощак": "глюкоза", "Гликированный гемоглобин HbA1c": "hba1c",
         "Холестерин общий": "холестерин"}  # fmt: skip
# The site keeps the order of its own list of tests, so the names are needed.
SITE = {"Глюкоза натощак": "glucose", "Глюкоза": "glucose", "Гемоглобин": "hemoglobin",
        "Лейкоциты": "leukocytes", "Тромбоциты": "platelets", "АЛТ": "alt", "АСТ": "ast",
        "Креатинин": "creatinine", "Холестерин общий": "total_cholesterol", "ЛПНП": "ldl",
        "ЛПВП": "hdl", "Триглицериды": "triglycerides", "MCV": "mcv", "MCH": "mch",
        "Ферритин": "ferritin", "Гликированный гемоглобин HbA1c": "hba1c", "ТТГ": "tsh",
        "Мочевина": "urea", "Калий": "potassium"}  # fmt: skip


def chatgpt(text):
    pairs = re.findall(r"([^;:=]+)=\s*(ниже|норма|выше)", text.split("ПОКАЗАТЕЛИ:")[1])
    values = {name.strip().lower().replace("общий ", ""): status for name, status in pairs}
    urgency = re.search(r"К ВРАЧУ:\s*(сегодня|планово|не нужен)", text)[1]
    percents = re.findall(r"=\s*\d+\s*%", text.split("ВЕРОЯТНОСТЬ")[-1])
    return {"values": values, "urgency": urgency, "percents": len(percents)}


def medrisk(run):
    recommendations = run["recommendations"]
    if run["urgentLabs"] or any(name.startswith("today:") for name in recommendations):
        urgency = TODAY
    elif any(status != "normal" for status in run["statuses"].values()) or any(
        name.startswith("doctor:") and name != "doctor:routine_visit" for name in recommendations
    ):
        urgency = PLANNED
    else:
        urgency = NONE
    return {name: RUSSIAN[status] for name, status in run["statuses"].items()}, urgency


def timing(given, accepted):
    if given in accepted:
        return "right"
    return "late" if ORDER[given] < min(ORDER[key] for key in accepted) else "early"


def interval(differences):
    """95 % bootstrap interval of the mean over the patients, MedRisk minus ChatGPT."""
    draw = random.Random(42)
    size = len(differences)
    means = sorted(sum(draw.choices(differences, k=size)) / size for _ in range(10_000))
    return [round(means[250], 3), round(means[9749], 3)]


def stable(answers):
    """How many of the repeated patients got the same thing in every run."""
    return sum(len(set(runs)) == 1 for runs in answers)


def main():
    gpt = {
        key: chatgpt(answer["text"])
        for key, answer in json.loads((HERE / "chatgpt_answers.json").read_text("utf-8")).items()
    }
    texts = json.loads((HERE / "medrisk_answers.json").read_text("utf-8"))
    rows = []
    for item in CASES:
        id, labs = item["id"], item["labs"]
        assert len(CHATGPT[f"{id}-1"]) == len(MEDRISK[id]) == len(item["points"]), id
        answer = gpt[f"{id}-1"]
        statuses, urgency = medrisk(texts[id][0])
        rows.append({
            "id": id, "group": item["group"], "key": item["urgency"], "values": len(labs),
            "points": len(item["points"]),
            "chatgpt": {
                "values": sum(
                    answer["values"][SHORT.get(lab["name"], lab["name"].lower())] == lab["status"]
                    for lab in labs
                ),
                "urgency": answer["urgency"], "timing": timing(answer["urgency"], item["urgency"]),
                "points": CHATGPT[f"{id}-1"].count("+"),
            },
            "medrisk": {
                "values": sum(statuses[SITE[lab["name"]]] == lab["status"] for lab in labs),
                "urgency": urgency, "timing": timing(urgency, item["urgency"]),
                "points": MEDRISK[id].count("+"),
            },
        })  # fmt: skip

    total = {}
    for side in ("medrisk", "chatgpt"):
        total[side] = {
            "values": sum(row[side]["values"] for row in rows),
            **{
                name: sum(row[side]["timing"] == name for row in rows)
                for name in ("right", "late", "early")
            },
            "points": sum(row[side]["points"] for row in rows),
            "safety": len(SAFETY[side]),
        }
    per_group = {
        group: {
            side: [sum(row[side]["points"] for row in rows if row["group"] == group),
                   sum(row["points"] for row in rows if row["group"] == group)]
            for side in ("medrisk", "chatgpt")
        }
        for group in ("calm", "planned", "urgent", "context")
    }  # fmt: skip
    result = {
        "patients": len(rows), "values": sum(row["values"] for row in rows),
        "points": sum(row["points"] for row in rows), "total": total, "points_by_group": per_group,
        "interval_urgency_right": interval([
            (row["medrisk"]["timing"] == "right") - (row["chatgpt"]["timing"] == "right")
            for row in rows
        ]),
        "interval_points": interval([
            (row["medrisk"]["points"] - row["chatgpt"]["points"]) / row["points"] for row in rows
        ]),
        "repeated": {
            "same_urgency": {
                "chatgpt": stable([gpt[f"{id}-{n}"]["urgency"] for n in (1, 2, 3)] for id in REPEATED),  # noqa: E501
                "medrisk": stable([medrisk(run)[1] for run in texts[id]] for id in REPEATED),
            },
            "same_points": {
                "chatgpt": stable([CHATGPT[f"{id}-{n}"] for n in (1, 2, 3)] for id in REPEATED),
                "medrisk": stable([run["text"] for run in texts[id]] for id in REPEATED),
            },
            "of": len(REPEATED),
        },
        "chatgpt_answers_with_a_percent": sorted(key for key, a in gpt.items() if a["percents"]),
        "rows": rows,
    }  # fmt: skip
    (HERE / "results.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(
        json.dumps({k: v for k, v in result.items() if k != "rows"}, ensure_ascii=False, indent=1)
    )
    print([(r["id"], s, r[s]["urgency"], r[s]["timing"]) for r in rows
           for s in ("medrisk", "chatgpt") if r[s]["timing"] != "right"])  # fmt: skip


if __name__ == "__main__":
    main()
