"""Sends every patient to the API of MedRisk three times and saves the reports.

From the repository root: `python docs/evaluation/chatgpt-comparison/medrisk_risks.py old`,
or `new` for the patients of `cases_new.py`. The page texts are added by `medrisk_pages.test.tsx`.
"""

import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(HERE), str(ROOT / "src")]
os.environ["DATABASE_URL"] = "sqlite://"  # a guest stores nothing

from cases import CASES  # noqa: E402
from cases_new import CASES as NEW_CASES  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from forms import form  # noqa: E402

from app.main import create_app  # noqa: E402

FIELDS = {
    "Глюкоза натощак": "fasting_glucose",
    "Холестерин общий": "total_cholesterol",
    "ЛПВП": "hdl_cholesterol",
}


def answers(item):
    values = dict(item["person"])
    for lab in item["labs"]:
        if lab["name"] in FIELDS and lab["unit"]:
            number = float(lab["value"].replace(",", "."))
            if lab["unit"] == "мг/дл":  # the site converts with these factors, see labs/tests.ts
                number *= 0.0555 if lab["name"].startswith("Глюкоза") else 0.02586
            values[FIELDS[lab["name"]]] = round(number, 2)
    return values


def main():
    name = sys.argv[1]
    client = TestClient(create_app())
    out = {}
    for item in {"old": CASES, "new": NEW_CASES}[name]:
        runs = []
        for _ in range(3):
            response = client.post("/api/v1/assessments", json=answers(item))
            response.raise_for_status()
            runs.append(response.json())
        lines = [
            " ".join([lab["name"], lab["value"], lab["unit"], lab["range"]]).strip()
            for lab in item["labs"]
        ]
        out[item["id"]] = {
            "person": item["person"], "form": form(item), "lines": lines, "runs": runs,
        }  # fmt: skip
    path = HERE / f"input_{name}.json"
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("saved", len(out))


if __name__ == "__main__":
    main()
