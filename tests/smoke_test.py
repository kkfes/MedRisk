"""Walk through a running system: python tests/smoke_test.py http://localhost:8080"""

import json
import sys
import urllib.request
from uuid import uuid4

ANSWERS = {
    "age": 52, "sex": "female", "height_cm": 165, "weight_kg": 70, "smoking_status": "no",
    "physical_activity_150min": "yes", "diagnosed_hypertension": "no", "diagnosed_diabetes": "no",
    "family_history": "no",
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


def main(base: str) -> None:
    with urllib.request.urlopen(base, timeout=10) as page:
        assert b"MedRisk" in page.read()
    api = f"{base}/api/v1"
    account = {"email": f"smoke-{uuid4().hex}@example.com", "password": "smoke-test-password"}
    token = call("POST", f"{api}/auth/register", account)["access_token"]
    created = call("POST", f"{api}/assessments", ANSWERS, token)
    assert {risk["target"] for risk in created["risks"]} == {"cvd", "t2d", "ckd", "fld"}
    assert [row["id"] for row in call("GET", f"{api}/assessments", token=token)] == [created["id"]]
    assert call("GET", f"{api}/assessments/{created['id']}", token=token) == created
    call("DELETE", f"{api}/account", token=token)
    print("The system works")


if __name__ == "__main__":
    main(sys.argv[1].rstrip("/"))
