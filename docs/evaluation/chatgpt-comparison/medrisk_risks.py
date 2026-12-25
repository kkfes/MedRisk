"""Sends every patient to the API of MedRisk three times and saves the reports.

From the repository root: `python docs/evaluation/chatgpt-comparison/medrisk_risks.py`.
The page texts are added by `medrisk_pages.test.tsx`.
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
from fastapi.testclient import TestClient  # noqa: E402

from app.main import create_app  # noqa: E402

FIELDS = {
    "Глюкоза натощак": "fasting_glucose",
    "Холестерин общий": "total_cholesterol",
    "ЛПВП": "hdl_cholesterol",
}


def answers(item):
    values = dict(item["person"])
    for lab in item["labs"]:
        if lab["name"] in FIELDS:
            number = float(lab["value"].replace(",", "."))
            if lab["unit"] == "мг/дл":  # the site converts with these factors, see labs/tests.ts
                number *= 0.0555 if lab["name"].startswith("Глюкоза") else 0.02586
            values[FIELDS[lab["name"]]] = round(number, 2)
    return values


def main():
    client = TestClient(create_app())
    out = {}
    for item in CASES:
        runs = []
        for _ in range(3):
            response = client.post("/api/v1/assessments", json=answers(item))
            response.raise_for_status()
            runs.append(response.json())
        lines = [
            " ".join([lab["name"], lab["value"], lab["unit"], lab["range"]]).strip()
            for lab in item["labs"]
        ]
        out[item["id"]] = {"sex": item["person"]["sex"], "lines": lines, "runs": runs}
    path = HERE / "medrisk_input.json"
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("saved", len(out))


if __name__ == "__main__":
    main()
