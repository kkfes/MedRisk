import json
import logging

import pytest

from tests.conftest import INPUT

URL = "/api/v1/assessments"


def test_guest_gets_every_risk_and_nothing_is_stored(client, sign_up):
    response = client.post(URL, json=INPUT)

    assert response.status_code == 201
    body = response.json()
    assert [item["target"] for item in body["risks"]] == ["cvd", "t2d", "ckd", "fld"]
    assert all(0 < item["probability"] < 1 for item in body["risks"])
    assert "not a diagnosis" in body["disclaimer"]
    assert {"id": "move_more", "group": "change"} in body["recommendations"]
    assert body["input"] == INPUT
    assert client.get(f"{URL}/{body['id']}", headers=sign_up()).status_code == 404


def test_skipped_answers_are_absent_from_the_echo(client):
    required = {key: value for key, value in INPUT.items() if key != "systolic_bp"}

    assert client.post(URL, json=required).json()["input"] == required


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("age", 17), ("age", 91), ("age", 40.5), ("age", "old"), ("age", None),
        ("sex", "other"),
        ("height_cm", 119), ("height_cm", 231),
        ("weight_kg", 29.5), ("weight_kg", 250.5),
        ("systolic_bp", 79), ("systolic_bp", 251),
        ("total_cholesterol", 1.9), ("total_cholesterol", 15.1),
        ("hdl_cholesterol", 0.4), ("hdl_cholesterol", 4.1),
        ("fasting_glucose", 1.9), ("fasting_glucose", 30.1),
        ("smoking_status", "sometimes"),
        ("physical_activity_150min", "maybe"),
        ("unknown_field", 1),
    ],
)  # fmt: skip
def test_invalid_value_is_rejected_with_its_field(client, field, value):
    response = client.post(URL, json={**INPUT, field: value})

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", field]


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("age", 18), ("age", 90), ("height_cm", 120), ("height_cm", 230),
        ("weight_kg", 30), ("weight_kg", 250), ("systolic_bp", 80), ("systolic_bp", 250),
        ("total_cholesterol", 2), ("total_cholesterol", 15), ("fasting_glucose", 30),
    ],
)  # fmt: skip
def test_boundary_value_is_accepted(client, field, value):
    assert client.post(URL, json={**INPUT, field: value}).status_code == 201


def test_answers_without_the_diabetes_question_are_still_accepted(client):
    old = {key: value for key, value in INPUT.items() if key != "diagnosed_diabetes"}

    body = client.post(URL, json=old).json()

    assert body["input"] == old
    assert body["imputed_inputs"] == ["diagnosed_diabetes"]


@pytest.mark.parametrize("field", ["age", "sex", "height_cm", "weight_kg", "family_history"])
def test_missing_required_answer_is_rejected(client, field):
    answers = {key: value for key, value in INPUT.items() if key != field}

    assert client.post(URL, json=answers).status_code == 422


def test_not_a_number_is_a_validation_error(client):
    content = json.dumps({**INPUT, "weight_kg": float("nan")})
    headers = {"Content-Type": "application/json"}

    assert client.post(URL, content=content, headers=headers).status_code == 422


def test_history_is_newest_first_and_delete_removes_one_record(client, sign_up):
    headers = sign_up()
    ids = [
        client.post(URL, json={**INPUT, "age": age}, headers=headers).json()["id"]
        for age in (50, 51, 52)
    ]

    assert [item["id"] for item in client.get(URL, headers=headers).json()] == ids[::-1]
    assert client.delete(f"{URL}/{ids[1]}", headers=headers).status_code == 204
    assert [item["id"] for item in client.get(URL, headers=headers).json()] == [ids[2], ids[0]]


def test_history_carries_the_answers_for_the_charts_of_the_account(client, sign_up):
    headers = sign_up()
    old = {k: v for k, v in INPUT.items() if k not in ("systolic_bp", "diagnosed_diabetes")}
    for answers in (old, INPUT):
        client.post(URL, json=answers, headers=headers)

    assert [item["input"] for item in client.get(URL, headers=headers).json()] == [INPUT, old]


def test_saved_result_is_returned_unchanged(client, sign_up):
    headers = sign_up()
    created = client.post(URL, json=INPUT, headers=headers).json()

    assert client.get(f"{URL}/{created['id']}", headers=headers).json() == created


def test_record_of_another_user_looks_like_a_missing_one(client, sign_up):
    owner, stranger = sign_up("owner@example.com"), sign_up("stranger@example.com")
    record = client.post(URL, json=INPUT, headers=owner).json()["id"]

    assert client.get(URL, headers=stranger).json() == []
    assert client.get(f"{URL}/{record}", headers=stranger).status_code == 404
    assert client.delete(f"{URL}/{record}", headers=stranger).status_code == 404
    assert client.get(f"{URL}/{record}", headers=owner).status_code == 200


@pytest.mark.parametrize(("method", "path"), [("GET", ""), ("GET", "/x"), ("DELETE", "/x")])
def test_history_requires_a_token(client, method, path):
    assert client.request(method, URL + path).status_code == 401


def test_invalid_token_is_not_treated_as_a_guest(client):
    headers = {"Authorization": "Bearer invalid"}

    assert client.post(URL, json=INPUT, headers=headers).status_code == 401


def test_log_names_the_model_but_no_answers(client, caplog):
    with caplog.at_level(logging.INFO, logger="app.assessment"):
        client.post(URL, json={**INPUT, "weight_kg": 71.5})

    (record,) = caplog.records
    assert "model=0.3.0" in record.getMessage()
    assert "71.5" not in record.getMessage()


def test_what_if_is_open_to_guests_and_stores_and_logs_nothing(client, sign_up, caplog):
    caplog.set_level(logging.INFO, logger="app.assessment")
    headers = sign_up()
    body = {"answers": INPUT, "change": {"weight_kg": 60}}

    response = client.post(f"{URL}/what-if", json=body)

    assert response.status_code == 200
    assert client.post(f"{URL}/what-if", json=body, headers=headers).json() == response.json()
    assert [item["target"] for item in response.json()["risks"]] == ["cvd", "t2d", "ckd", "fld"]
    assert client.get(URL, headers=headers).json() == []
    assert not [record for record in caplog.records if record.name == "app.assessment"]


@pytest.mark.parametrize(
    "change", [{"weight_kg": 29}, {"systolic_bp": 251}, {"smoking_status": "maybe"}, {"age": 30}]
)
def test_what_if_refuses_values_out_of_range_and_answers_nobody_can_change(client, change):
    response = client.post(f"{URL}/what-if", json={"answers": INPUT, "change": change})

    assert response.status_code == 422
