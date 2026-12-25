import copy
import re

import pytest
from alembic import command
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.lab_connection import new_code
from app.config import ROOT
from app.db.migrations.config import alembic_config
from app.db.models import LabConnection, LabReport, User
from app.main import create_app
from app.services.fhir import CODE_SYSTEM, TESTS
from tests.integration.test_push import URL as PUSH_URL
from tests.integration.test_push import device  # noqa: F401

FHIR = "/api/v1/fhir"
CONNECTION = "/api/v1/lab-connection"
REPORTS = "/api/v1/lab-reports"
LAB_KEY = "test-laboratory-key-that-is-long-enough"
LAB = {"Authorization": f"Bearer {LAB_KEY}", "Content-Type": "application/fhir+json"}


@pytest.fixture
def client(settings):
    """The server of the other tests works with no laboratory."""
    command.upgrade(alembic_config(settings.database_url), "head")
    with TestClient(
        create_app(settings.model_copy(update={"lab_api_key": SecretStr(LAB_KEY)}))
    ) as own:
        yield own


def observation(number: int, loinc: str, value: float, unit: str, low=None, high=None) -> dict:
    limits = {"low": low, "high": high}
    return {
        "fullUrl": f"urn:uuid:00000000-0000-4000-8000-00000000000{number}",
        "resource": {
            "resourceType": "Observation",
            "status": "final",
            "code": {"coding": [{"system": "http://loinc.org", "code": loinc}], "text": "A test"},
            "subject": {"reference": PATIENT_URL},
            "valueQuantity": {
                "value": value, "unit": unit, "system": "http://unitsofmeasure.org", "code": unit,
            },
            "referenceRange": [
                {side: {"value": limit} for side, limit in limits.items() if limit is not None}
            ],
        },
        "request": {"method": "POST", "url": "Observation"},
    }  # fmt: skip


PATIENT_URL = "urn:uuid:00000000-0000-4000-8000-000000000001"


def bundle(code: str, number: str = "TL-1", day: str = "2026-12-20") -> dict:
    results = [
        observation(3, "14749-6", 7.3, "mmol/L", 3.9, 6.1),
        observation(4, "6690-2", 5.0, "10*9/L", 4, 9),
    ]
    return {
        "resourceType": "Bundle",
        "type": "transaction",
        "entry": [
            {
                "fullUrl": PATIENT_URL,
                "resource": {
                    "resourceType": "Patient",
                    "identifier": [{"system": CODE_SYSTEM, "value": code}],
                    "gender": "female",
                },
                "request": {"method": "PUT", "url": f"Patient?identifier={CODE_SYSTEM}|{code}"},
            },
            {
                "fullUrl": "urn:uuid:00000000-0000-4000-8000-000000000002",
                "resource": {
                    "resourceType": "DiagnosticReport",
                    "identifier": [{"value": number}],
                    "status": "final",
                    "code": {"text": "Blood test"},
                    "subject": {"reference": PATIENT_URL},
                    "effectiveDateTime": f"{day}T08:30:00+05:00",
                    "result": [{"reference": item["fullUrl"]} for item in results],
                },
                "request": {"method": "POST", "url": "DiagnosticReport"},
            },
            *results,
        ],
    }


def connect(client, owner) -> str:
    answer = client.post(CONNECTION, json={"consent": True}, headers=owner)
    assert answer.status_code == 200, answer.text
    return answer.json()["code"]


def test_a_result_arrives_in_the_account(client, sign_up):
    owner = sign_up()
    code = connect(client, owner)

    answer = client.post(FHIR, json=bundle(code), headers=LAB)

    assert answer.status_code == 200, answer.text
    assert answer.headers["content-type"] == "application/fhir+json"
    assert answer.json()["type"] == "transaction-response"
    assert [item["response"]["status"] for item in answer.json()["entry"]] == ["201 Created"] * 4
    [report] = client.get(REPORTS, headers=owner).json()
    assert report["taken_on"] == "2026-12-20"
    assert report["sex"] == "female"
    assert report["received_from"] == "test_lab"
    assert report["is_new"] is True
    assert report["entries"] == [
        {"test_id": "glucose", "value": "7.3", "unit": "mmol/L",
         "printed_range": {"low": 3.9, "high": 6.1}},
        {"test_id": "leukocytes", "value": "5.0", "unit": "10⁹/L",
         "printed_range": {"low": 4.0, "high": 9.0}},
    ]  # fmt: skip


def test_the_answer_tells_the_laboratory_nothing_about_the_person(client, sign_up):
    code = connect(client, sign_up("somebody@example.com"))

    assert "somebody" not in client.post(FHIR, json=bundle(code), headers=LAB).text


def test_the_devices_get_a_notification_without_values(client, sign_up, device):  # noqa: F811
    owner = sign_up()
    client.post(PUSH_URL, json=device.body(language="ru"), headers=owner)
    client.post(FHIR, json=bundle(connect(client, owner)), headers=LAB)

    report_id = client.get(REPORTS, headers=owner).json()[0]["id"]
    assert device.messages() == [
        {
            "title": "Готов новый анализ",
            "body": "Откройте MedRisk, чтобы прочитать объяснение.",
            "url": f"/labs/received/{report_id}",
        }
    ]


@pytest.mark.parametrize("problem", [500, 410])
def test_a_failed_notification_does_not_lose_the_result(client, sign_up, device, problem):  # noqa: F811
    owner = sign_up()
    client.post(PUSH_URL, json=device.body(), headers=owner)
    device.answer = problem

    assert client.post(FHIR, json=bundle(connect(client, owner)), headers=LAB).status_code == 200
    assert len(client.get(REPORTS, headers=owner).json()) == 1
    # A device that is gone is forgotten.
    assert len(client.get(PUSH_URL, headers=owner).json()) == (0 if problem == 410 else 1)


def test_the_same_report_is_stored_and_announced_once(client, sign_up, device):  # noqa: F811
    owner = sign_up()
    client.post(PUSH_URL, json=device.body(), headers=owner)
    code = connect(client, owner)
    client.post(FHIR, json=bundle(code), headers=LAB)

    # The same number again, then the same values under another number.
    changed = bundle(code)
    changed["entry"][2]["resource"]["valueQuantity"]["value"] = 5
    for repeated in (changed, bundle(code, number="TL-2")):
        answer = client.post(FHIR, json=repeated, headers=LAB)
        assert answer.json()["entry"][0]["response"]["status"] == "200 OK"

    assert len(client.get(REPORTS, headers=owner).json()) == 1
    assert len(device.requests) == 1


def test_a_received_report_is_new_until_it_is_opened(client, sign_up):
    owner, stranger = sign_up(), sign_up("other@example.com")
    client.post(FHIR, json=bundle(connect(client, owner)), headers=LAB)
    [report_id] = client.get(CONNECTION, headers=owner).json()["new_reports"]

    path = f"{REPORTS}/{report_id}/opened"
    assert client.post(path, headers=stranger).status_code == 404
    assert client.post(path, headers=owner).status_code == 204

    assert client.get(CONNECTION, headers=owner).json()["new_reports"] == []
    assert client.get(REPORTS, headers=owner).json()[0]["is_new"] is False


def test_changed_values_are_no_longer_the_ones_of_the_laboratory(client, sign_up):
    owner = sign_up()
    client.post(FHIR, json=bundle(connect(client, owner)), headers=LAB)
    report = client.get(REPORTS, headers=owner).json()[0]
    fields = ("taken_on", "sex", "entries", "others")
    body = {**{key: report[key] for key in fields}, "conditions": {"fasting": "yes"}}
    path = f"{REPORTS}/{report['id']}"

    assert client.put(path, json=body, headers=owner).json()["received_from"] == "test_lab"
    body["entries"][0]["value"] = "5.1"
    assert client.put(path, json=body, headers=owner).json()["received_from"] is None


def test_without_the_consent_nothing_is_accepted(client, sign_up):
    owner = sign_up()
    assert client.post(CONNECTION, json={}, headers=owner).status_code == 422
    assert client.post(CONNECTION, json={"consent": False}, headers=owner).status_code == 422
    assert client.get(CONNECTION, headers=owner).json() == {
        "available": True, "code": None, "consented_at": None, "new_reports": [],
    }  # fmt: skip

    answer = client.post(FHIR, json=bundle("00000000"), headers=LAB)

    assert answer.status_code == 422
    assert answer.json()["resourceType"] == "OperationOutcome"
    assert answer.json()["issue"][0]["code"] == "not-found"


def test_a_disconnected_code_stops_working_and_the_reports_stay(client, sign_up):
    owner = sign_up()
    code = connect(client, owner)
    assert connect(client, owner) == code
    client.post(FHIR, json=bundle(code), headers=LAB)

    assert client.delete(CONNECTION, headers=owner).status_code == 204

    assert client.post(FHIR, json=bundle(code, number="TL-2"), headers=LAB).status_code == 422
    assert len(client.get(REPORTS, headers=owner).json()) == 1
    assert connect(client, owner) != code


def test_a_deactivated_account_receives_nothing(client, sign_up):
    code = connect(client, sign_up())
    with Session(client.app.state.engine) as session:
        session.scalar(select(User)).is_active = False
        session.commit()

    assert client.post(FHIR, json=bundle(code), headers=LAB).status_code == 422


def test_the_connection_is_deleted_with_the_account(client, sign_up):
    owner = sign_up()
    client.post(FHIR, json=bundle(connect(client, owner)), headers=LAB)
    client.delete("/api/v1/account", headers=owner)

    with Session(client.app.state.engine) as session:
        for table in (LabConnection, LabReport):
            assert session.scalar(select(func.count()).select_from(table)) == 0


@pytest.mark.parametrize("header", [{}, {"Authorization": "Bearer wrong"}])
def test_only_the_laboratory_can_send(client, sign_up, header):
    code = connect(client, sign_up())

    answer = client.post(FHIR, json=bundle(code), headers=header)

    assert answer.status_code == 401
    assert answer.json()["resourceType"] == "OperationOutcome"


def test_a_person_is_no_laboratory_and_the_laboratory_no_person(client, sign_up):
    owner = sign_up()

    assert client.post(FHIR, json=bundle(connect(client, owner)), headers=owner).status_code == 401
    assert client.get(REPORTS, headers=LAB).status_code == 401


def test_a_page_of_another_site_cannot_send_a_form(client, sign_up):
    code = connect(client, sign_up())
    headers = {**LAB, "Content-Type": "text/plain"}

    assert client.post(FHIR, json=bundle(code), headers=headers).status_code == 422


def test_a_server_without_a_key_works_with_no_laboratory(settings, sign_up, client):
    owner = sign_up()
    connect(client, owner)

    with TestClient(create_app(settings)) as closed:
        assert closed.get(CONNECTION, headers=owner).json()["available"] is False
        assert closed.post(CONNECTION, json={"consent": True}, headers=owner).status_code == 503
        empty = {**LAB, "Authorization": "Bearer "}
        assert closed.post(FHIR, json=bundle("00000000"), headers=empty).status_code == 503


def change(path: str, value):
    """A Bundle with one change, for example at entry.2.resource.status."""

    def apply(body: dict) -> None:
        *parents, last = [int(part) if part.isdigit() else part for part in path.split(".")]
        for part in parents:
            body = body[part]
        body[last] = value

    return apply


@pytest.mark.parametrize(
    "spoil",
    [
        change("type", "batch"),
        change("entry.1.resource.status", "preliminary"),
        change("entry.1.resource.effectiveDateTime", "2026-12"),
        change("entry.1.resource.effectiveDateTime", "2099-01-01"),
        change("entry.1.resource.identifier", []),
        change("entry.2.resource.status", "entered-in-error"),
        change("entry.2.resource.code.coding.0.code", "11111-1"),
        change("entry.2.resource.code.coding.0.system", "http://example.com"),
        change("entry.2.resource.code.coding.0.code", "6690-2"),
        change("entry.2.resource.valueQuantity.code", "mg/dL"),
        change("entry.2.resource.valueQuantity.comparator", "<"),
        change("entry.2.resource.valueQuantity.value", -1),
        change("entry.2.resource.valueQuantity.value", 1e20),
        change("entry.2.resource.subject.reference", "urn:uuid:somebody-else"),
        change("entry.2.resource.modifierExtension", [{"url": "http://example.com/not"}]),
        change("entry.2.fullUrl", "urn:uuid:00000000-0000-4000-8000-000000000004"),
        change("entry.0.resource.identifier.0.system", "http://example.com"),
        lambda body: body["entry"].pop(),
        lambda body: body["entry"].pop(0),
    ],
)
def test_an_unclear_report_is_refused_as_a_whole(client, sign_up, spoil):
    owner = sign_up()
    body = copy.deepcopy(bundle(connect(client, owner)))
    spoil(body)

    answer = client.post(FHIR, json=body, headers=LAB)

    assert answer.status_code == 422, answer.text
    assert answer.json()["resourceType"] == "OperationOutcome"
    assert "7.3" not in answer.text
    assert client.get(REPORTS, headers=owner).json() == []


def test_the_server_says_what_it_can_do(client):
    statement = client.get(f"{FHIR}/metadata").json()

    assert statement["fhirVersion"] == "4.0.1"
    assert statement["rest"][0]["interaction"] == [{"code": "transaction"}]


def test_no_code_is_one_wrong_digit_from_another():
    code = new_code()
    assert re.fullmatch(r"\d{8}", code)

    def is_valid(text: str) -> bool:
        numbers = [int(digit) * (2 if place % 2 == 0 else 1) for place, digit in enumerate(text)]
        return sum(value // 10 + value % 10 for value in numbers) % 10 == 0

    assert is_valid(code)
    for place in range(8):
        for digit in "0123456789":
            changed = code[:place] + digit + code[place + 1 :]
            assert is_valid(changed) == (changed == code)


def test_every_test_of_the_exchange_is_known_to_the_site(client):
    source = (ROOT / "frontend" / "src" / "labs" / "tests.ts").read_text(encoding="utf-8")
    site = re.findall(r"\bid: '(\w+)'", source)

    assert sorted(test_id for test_id, _, _ in TESTS.values()) == sorted(site)
    # A unit in another spelling would be read as the first unit of the test.
    labels = set(re.findall(r"label: '([^']+)'", source))
    assert {unit for _, _, unit in TESTS.values()} <= labels


def test_the_test_laboratory_and_the_service_use_the_same_codes(client):
    source = (ROOT / "frontend" / "src" / "testLab" / "fhir.ts").read_text(encoding="utf-8")
    codes = re.findall(r"^  (\w+): \['([\d-]+)', '([^']+)'\],$", source, re.MULTILINE)

    assert codes == [(test_id, loinc, ucum) for loinc, (test_id, ucum, _) in TESTS.items()]
    assert f"'{CODE_SYSTEM}'" in source
