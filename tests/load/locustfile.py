"""Load test of a running system (NFR-01): 50 users for 5 minutes.

pip install -r tests/load/requirements.txt
locust -f tests/load/locustfile.py --headless --users 50 --spawn-rate 5 --run-time 5m \
    --reset-stats --host http://localhost:8080

The exit code is 1 when the 95th percentile of any request is above 500 ms or when 0.1 % of
the requests or more fail. Every user registers an account and deletes it at the end.

A registration needs a code from a letter, so start the system for this test without letters:

SMTP_HOST= docker compose up --build
"""

import random
from uuid import uuid4

from locust import HttpUser, between, events, task

MAX_P95_MS = 500
MAX_FAILURES = 0.001


def answers() -> dict:
    return {
        "age": random.randint(18, 90),
        "sex": random.choice(["female", "male"]),
        "height_cm": random.randint(150, 200),
        "weight_kg": random.randint(45, 130),
        "systolic_bp": random.randint(95, 190),
        "smoking_status": random.choice(["no", "yes", "former"]),
        "physical_activity_150min": random.choice(["yes", "no"]),
        "diagnosed_hypertension": random.choice(["yes", "no"]),
        "family_diabetes": random.choice(["yes", "no"]),
        "family_heart": random.choice(["yes", "no"]),
    }


class Visitor(HttpUser):
    """Works like a person, but reads a page for only 1 to 3 seconds."""

    wait_time = between(1, 3)

    def on_start(self) -> None:
        account = {"email": f"load-{uuid4().hex}@example.com", "password": uuid4().hex}
        response = self.client.post("/api/v1/auth/register", json=account)
        self.signed_in = {"Authorization": f"Bearer {response.json()['access_token']}"}
        self.saved = self.assess(self.signed_in, "POST /assessments (account)")

    def on_stop(self) -> None:
        self.client.delete("/api/v1/account", headers=self.signed_in)

    def assess(self, headers: dict, name: str) -> str:
        response = self.client.post(
            "/api/v1/assessments", json=answers(), headers=headers, name=name
        )
        return response.json()["id"]

    @task(5)
    def guest_assessment(self) -> None:
        self.assess({}, "POST /assessments (guest)")

    @task(3)
    def saved_assessment(self) -> None:
        self.saved = self.assess(self.signed_in, "POST /assessments (account)")

    @task(2)
    def history(self) -> None:
        self.client.get("/api/v1/assessments", headers=self.signed_in, name="GET /assessments")

    @task(2)
    def report(self) -> None:
        self.client.get(
            f"/api/v1/assessments/{self.saved}",
            headers=self.signed_in,
            name="GET /assessments/{id}",
        )


@events.quitting.add_listener
def check_the_requirement(environment, **_) -> None:
    stats = environment.stats
    slow = [
        entry.name
        for entry in stats.entries.values()
        if entry.get_response_time_percentile(0.95) > MAX_P95_MS
    ]
    failures = stats.total.fail_ratio
    passed = stats.total.num_requests > 0 and not slow and failures < MAX_FAILURES
    print(f"NFR-01: {'PASS' if passed else 'FAIL'}, failed {failures:.3%}, too slow: {slow}")
    environment.process_exit_code = 0 if passed else 1
