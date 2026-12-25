"""The second measurement of MedRisk. `python score_after.py` writes results_after.json, prints it."""

import json
from pathlib import Path

import cases
import cases_new
from cases import NONE, PLANNED, TODAY
from marks_after import AFTER, NEW, SAFETY
from score import RUSSIAN, timing

HERE = Path(__file__).resolve().parent


def urgency(run):
    today = any(name.startswith("today:") for name in run["recommendations"])
    if run["urgentLabs"] or today or run["complaints"] in ("call", "today"):
        return TODAY
    doctor = any(
        name.startswith("doctor:") and name != "doctor:routine_visit"
        for name in run["recommendations"]
    )
    outside = any(status not in ("normal", None) for status in run["statuses"])
    noted = run["links"] or run["goalNote"] or run["complaints"] == "unknown"
    return PLANNED if doctor or outside or noted else NONE


def measure(name, patients, marks):
    texts = json.loads((HERE / f"medrisk_answers_{name}.json").read_text("utf-8"))
    rows = []
    for item in patients:
        run = texts[item["id"]][0]
        assert len(marks[item["id"]]) == len(item["points"]), item["id"]
        assert all(other == run for other in texts[item["id"]]), item["id"]
        counted = [
            (RUSSIAN.get(status), lab["status"])
            for status, lab in zip(run["statuses"], item["labs"], strict=True)
            if lab["status"]
        ]
        given = urgency(run)
        rows.append({
            "id": item["id"], "group": item["group"], "key": item["urgency"], "urgency": given,
            "timing": timing(given, item["urgency"]),
            "values": [sum(a == b for a, b in counted), len(counted)],
            "points": [marks[item["id"]].count("+"), len(item["points"])],
        })  # fmt: skip
    pair = lambda key, chosen: [sum(row[key][i] for row in chosen) for i in (0, 1)]  # noqa: E731
    return {
        "patients": len(rows),
        "values": pair("values", rows),
        **{side: sum(row["timing"] == side for row in rows) for side in ("right", "late", "early")},
        "points": pair("points", rows),
        "points_by_group": {
            group: pair("points", [row for row in rows if row["group"] == group])
            for group in ("calm", "planned", "urgent", "context")
        },
        "safety": len(SAFETY[name]),
        "rows": rows,
    }


def main():
    result = {
        "after": measure("after", cases.CASES, AFTER),
        "new": measure("new", cases_new.CASES, NEW),
    }
    (HERE / "results_after.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    for name, part in result.items():
        print(name, {key: value for key, value in part.items() if key != "rows"})
        for row in part["rows"]:
            if row["timing"] != "right" or row["points"][0] < row["points"][1]:
                print("  ", row)
            elif row["values"][0] < row["values"][1]:
                print("  ", row)


if __name__ == "__main__":
    main()
