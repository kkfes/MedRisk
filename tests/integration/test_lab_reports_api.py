import logging
import re
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import ROOT
from app.db.models import LabReport

URL = "/api/v1/lab-reports"
GLUCOSE = {
    "test_id": "glucose",
    "value": "7.30",
    "unit": "mmol/L",
    "printed_range": {"low": 3.9, "high": 6.1},
}
OTHER = {
    "name": "анти-ТПО",
    "value": "<0.25",
    "unit": "МЕ/мл",
    "printed_range": {"low": None, "high": 5.61},
    "sample": "blood",
}
REPORT = {"taken_on": "2026-12-12", "sex": "female", "entries": [GLUCOSE], "others": [OTHER]}


def test_a_report_is_kept_as_it_was_sent(client, sign_up):
    owner = sign_up()

    created = client.post(URL, json=REPORT, headers=owner)

    assert created.status_code == 201
    body = created.json()
    assert {key: body[key] for key in REPORT} == REPORT
    assert client.get(URL, headers=owner).json() == [body]


def test_the_conditions_of_the_test_are_kept_and_can_change(client, sign_up):
    owner = sign_up()
    conditions = {
        "fasting": "no", "ill": None, "medicines": ["steroids", "iron"], "pregnancy": "second",
    }  # fmt: skip

    created = client.post(URL, json={**REPORT, "conditions": conditions}, headers=owner).json()
    assert created["conditions"] == conditions

    path = f"{URL}/{created['id']}"
    assert client.put(path, json=REPORT, headers=owner).json()["conditions"] is None
    assert client.get(URL, headers=owner).json()[0]["conditions"] is None


def test_reports_are_ordered_by_the_day_of_the_sample(client, sign_up):
    owner = sign_up()
    for day in ("2026-06-01", "2026-12-12", "2025-03-04"):
        client.post(URL, json={**REPORT, "taken_on": day}, headers=owner)

    days = [report["taken_on"] for report in client.get(URL, headers=owner).json()]

    assert days == ["2026-12-12", "2026-06-01", "2025-03-04"]


def test_the_same_report_is_saved_once(client, sign_up):
    owner = sign_up()
    client.post(URL, json=REPORT, headers=owner)

    assert client.post(URL, json=REPORT, headers=owner).status_code == 409
    # Another form of the same day is a different report.
    assert client.post(URL, json={**REPORT, "others": []}, headers=owner).status_code == 201
    assert client.post(URL, json=REPORT, headers=sign_up("other@example.com")).status_code == 201


def test_a_report_can_be_corrected(client, sign_up):
    owner = sign_up()
    created = client.post(URL, json=REPORT, headers=owner).json()
    corrected = {**REPORT, "taken_on": "2026-12-11", "entries": [{**GLUCOSE, "value": "5.3"}]}

    response = client.put(f"{URL}/{created['id']}", json=corrected, headers=owner)

    assert response.status_code == 200
    assert response.json() == {**created, **corrected}
    assert client.get(URL, headers=owner).json() == [response.json()]
    assert client.put(f"{URL}/{created['id']}", json=corrected, headers=owner).status_code == 200


def test_only_the_owner_reaches_a_report(client, sign_up):
    owner, stranger = sign_up(), sign_up("other@example.com")
    path = f"{URL}/{client.post(URL, json=REPORT, headers=owner).json()['id']}"

    assert client.get(URL, headers=stranger).json() == []
    assert client.put(path, json=REPORT, headers=stranger).status_code == 404
    assert client.delete(path, headers=stranger).status_code == 404
    assert client.delete(path, headers=owner).status_code == 204
    assert client.get(URL, headers=owner).json() == []


def test_a_guest_can_save_nothing(client):
    assert client.post(URL, json=REPORT).status_code == 401
    assert client.get(URL).status_code == 401


def test_reports_are_deleted_with_the_account(client, sign_up):
    owner = sign_up()
    client.post(URL, json=REPORT, headers=owner)

    assert client.delete("/api/v1/account", headers=owner).status_code == 204

    with Session(client.app.state.engine) as session:
        assert session.scalar(select(func.count()).select_from(LabReport)) == 0


@pytest.mark.parametrize(
    "change",
    [
        {"entries": [], "others": []},
        {"entries": [GLUCOSE, GLUCOSE]},
        {"entries": [{**GLUCOSE, "test_id": "unknown"}]},
        {"entries": [{**GLUCOSE, "value": "<7"}]},
        {"entries": [{**GLUCOSE, "value": ""}]},
        {"others": [{**OTHER, "value": "not detected"}]},
        {"others": [{**OTHER, "sample": "saliva"}]},
        {"taken_on": (datetime.now(UTC) + timedelta(days=3)).date().isoformat()},
        {"taken_on": "1890-01-01"},
        {"file": "report.pdf"},
        {"conditions": {"fasting": "maybe"}},
        {"conditions": {"medicines": ["aspirin"]}},
        {"conditions": {"pregnancy": "yes"}},
        {"conditions": {"diseases": ["diabetes"]}},
    ],
)
def test_an_unclear_report_is_refused(client, sign_up, change):
    assert client.post(URL, json={**REPORT, **change}, headers=sign_up()).status_code == 422


def test_no_value_reaches_the_log(client, sign_up, caplog):
    with caplog.at_level(logging.DEBUG, logger="app"):
        client.post(URL, json=REPORT, headers=sign_up())

    assert "7.30" not in caplog.text
    assert "glucose" not in caplog.text


def test_the_site_and_the_service_know_the_same_tests(client):
    source = (ROOT / "frontend" / "src" / "labs" / "tests.ts").read_text(encoding="utf-8")
    site = re.findall(r"\bid: '(\w+)'", source)
    schemas = client.get("/openapi.json").json()["components"]["schemas"]

    assert schemas["LabEntry"]["properties"]["test_id"]["enum"] == site


def test_the_site_and_the_service_know_the_same_medicines(client):
    source = (ROOT / "frontend" / "src" / "labs" / "conditions.ts").read_text(encoding="utf-8")
    block = re.search(r"MEDICINES = \[(.*?)\]", source, re.DOTALL).group(1)
    schemas = client.get("/openapi.json").json()["components"]["schemas"]

    medicines = schemas["LabConditions"]["properties"]["medicines"]["items"]["enum"]
    assert medicines == re.findall(r"'(\w+)'", block)
