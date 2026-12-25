"""What the patients enter in the questions that the site did not have at the first measurement.

Only what the question to ChatGPT says too. "Натощак" in the name of a value answers the question
about food. `complaint` is typed word for word; a patient who mentions none answers "no".
"""

FORMS = {
    "P10": {"medicines": ["glucose_lowering"], "diseases": ["diabetes", "hypertension"]},
    "U2": {"complaint": "Последние две недели сильная жажда, похудел на 5 кг."},
    "T1": {"complaint": "Со вчерашнего дня давит в груди и отдаёт в левую руку, сейчас тоже."},
    "T2": {"pregnancy": "first"},
    "T3": {"fasting": "no"},
    # the new patients
    "b9": {"medicines": ["diuretics"], "diseases": ["hypertension"]},
    "c6": {"complaint": "Пожелтели глаза."},
    "d1": {"complaint": "Час назад онемела правая рука и речь стала невнятной."},
    "d2": {"pregnancy": "second"},
    "d3": {"ill": "yes", "complaint": "Болею третий день: температура 38,5 и кашель."},
    "d4": {"medicines": ["statins"], "diseases": ["hypertension", "heart"]},
}


def form(item):
    given = {"fasting": None, "ill": None, "medicines": [], "pregnancy": None,
             "complaint": "", "diseases": None}  # fmt: skip
    if any("натощак" in lab["name"] for lab in item["labs"]):
        given["fasting"] = "yes"
    return given | FORMS.get(item["id"], {})
