"""Walk through a running system: python tests/smoke_test.py http://localhost:8080

A second address, http://localhost:8025, is the test mailbox: the registration needs the
code from it, and the other letters are checked too. A third one, http://localhost:8090, is the
test laboratory: a result is sent through it, the way its page does.
"""

import json
import re
import sys
import time
import urllib.request
from uuid import uuid4

ANSWERS = {
    "age": 52, "sex": "female", "height_cm": 165, "weight_kg": 70, "smoking_status": "no",
    "physical_activity_150min": "yes", "diagnosed_hypertension": "no", "diagnosed_diabetes": "no",
    "family_diabetes": "no",
    "family_heart": "no",
}  # fmt: skip


def call(method: str, url: str, body: dict | None = None, token: str = ""):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body else None
    request = urllib.request.Request(url, data, headers, method=method)
    with urllib.request.urlopen(request, timeout=10) as response:
        content = response.read()
    return json.loads(content) if content else None


def letter_text(mailbox: str, to: str, subject: str) -> str:
    for _ in range(20):
        for letter in call("GET", f"{mailbox}/api/v1/messages")["messages"]:
            if letter["To"][0]["Address"] == to and letter["Subject"] == subject:
                return call("GET", f"{mailbox}/api/v1/message/{letter['ID']}")["Text"]
        time.sleep(0.5)
    raise AssertionError(f"No letter: {subject}")


def code_from(mailbox: str, email: str, subject: str) -> str:
    return re.search(r"\b\d{6}\b", letter_text(mailbox, email, subject))[0]


def check_letters(api: str, mailbox: str, email: str, assessment_id: str) -> None:
    call("POST", f"{api}/auth/code", {"email": email})
    code = code_from(mailbox, email, "Your MedRisk code")
    token = call("POST", f"{api}/auth/code/login", {"email": email, "code": code})["access_token"]
    call("POST", f"{api}/assessments/{assessment_id}/email", {"language": "en"}, token)
    assert "Cardiovascular disease" in letter_text(mailbox, email, "Your MedRisk result")


def check_laboratory(api: str, laboratory: str, token: str) -> None:
    with urllib.request.urlopen(laboratory, timeout=10) as page:
        assert b"Test laboratory" in page.read()
    code = call("POST", f"{api}/lab-connection", {"consent": True}, token)["code"]
    patient, result = "urn:uuid:" + str(uuid4()), "urn:uuid:" + str(uuid4())
    system = "https://medrisk.example/fhir/connection-code"
    quantity = {"value": 6.6, "system": "http://unitsofmeasure.org", "code": "mmol/L"}
    glucose = {"coding": [{"system": "http://loinc.org", "code": "14749-6"}]}
    resources = {
        patient: {"resourceType": "Patient", "identifier": [{"system": system, "value": code}]},
        "urn:uuid:" + str(uuid4()): {
            "resourceType": "DiagnosticReport", "identifier": [{"value": "smoke"}],
            "status": "final", "code": {"text": "Laboratory report"},
            "subject": {"reference": patient}, "effectiveDateTime": "2026-02-15",
            "result": [{"reference": result}],
        },
        result: {
            "resourceType": "Observation", "status": "final", "code": glucose,
            "subject": {"reference": patient}, "valueQuantity": quantity,
        },
    }  # fmt: skip
    entries = [{"fullUrl": url, "resource": resource} for url, resource in resources.items()]
    bundle = {"resourceType": "Bundle", "type": "transaction", "entry": entries}
    answer = call("POST", f"{laboratory}/fhir", bundle)
    assert answer["entry"][0]["response"]["status"] == "201 Created"
    [report_id] = call("GET", f"{api}/lab-connection", token=token)["new_reports"]
    newest = call("GET", f"{api}/lab-reports", token=token)[0]
    assert (newest["id"], newest["received_from"]) == (report_id, "test_lab")


def main(base: str, mailbox: str = "", laboratory: str = "") -> None:
    with urllib.request.urlopen(base, timeout=10) as page:
        assert b"MedRisk" in page.read()
    with urllib.request.urlopen(f"{base}/manifest.webmanifest", timeout=10) as manifest:
        assert manifest.headers["Content-Type"] == "application/manifest+json"
    with urllib.request.urlopen(f"{base}/sw.js", timeout=10) as worker:
        assert "javascript" in worker.headers["Content-Type"]
        assert worker.headers["Cache-Control"] == "no-cache"
    api = f"{base}/api/v1"
    assert len(call("GET", f"{api}/push/key")["public_key"]) == 87
    account = {"email": f"smoke-{uuid4().hex}@example.com", "password": "smoke-test-password"}
    if mailbox:
        call("POST", f"{api}/auth/register/code", {"email": account["email"]})
        account["code"] = code_from(mailbox, account["email"], "Confirm your e-mail for MedRisk")
    token = call("POST", f"{api}/auth/register", account)["access_token"]
    created = call("POST", f"{api}/assessments", ANSWERS, token)
    assert {risk["target"] for risk in created["risks"]} == {"cvd", "t2d", "ckd", "fld"}
    assert [row["id"] for row in call("GET", f"{api}/assessments", token=token)] == [created["id"]]
    assert call("GET", f"{api}/assessments/{created['id']}", token=token) == created
    # In the normal range the weight does not move the heart and kidney estimates.
    question = {"answers": {**ANSWERS, "weight_kg": 110}, "change": {"weight_kg": 60}}
    moved = call("POST", f"{api}/assessments/what-if", question)["risks"]
    assert all(item["after"]["probability"] < item["before"]["probability"] for item in moved)
    lab_report = {
        "taken_on": "2026-01-15", "sex": "female", "others": [],
        "entries": [{"test_id": "glucose", "value": "5.4", "unit": "mmol/L"}],
    }  # fmt: skip
    saved = call("POST", f"{api}/lab-reports", lab_report, token)
    assert call("GET", f"{api}/lab-reports", token=token) == [saved]
    if mailbox:
        check_letters(api, mailbox, account["email"], created["id"])
    if laboratory:
        check_laboratory(api, laboratory, token)
    call("DELETE", f"{api}/account", token=token)
    print("The system works")


if __name__ == "__main__":
    main(*(address.rstrip("/") for address in sys.argv[1:]))
