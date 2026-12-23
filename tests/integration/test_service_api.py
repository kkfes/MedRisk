import json

from app.config import DEFAULT_MODEL_PATH, ROOT


def test_health_reports_database_and_model(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "model_version": "0.3.0"}


def test_current_model_shows_the_measured_metrics(client):
    body = client.get("/api/v1/models/current").json()
    models = json.loads(DEFAULT_MODEL_PATH.read_text())["models"]

    assert body["version"] == "0.3.0"
    assert body["datasets"] == ["NHANES 2011 to March 2020", "NHANES 2017 to March 2020"]
    assert body["metrics"]["cvd_auc"] == models["cvd"]["metrics"]["roc_auc"]
    assert body["metrics"]["fld_auc"] == models["fld"]["metrics"]["roc_auc"]
    assert body["metrics"]["t2d_brier"] == models["t2d"]["metrics"]["brier"]


def test_frontend_origin_is_allowed(client):
    headers = {"Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"}

    response = client.options("/api/v1/assessments", headers=headers)

    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_committed_openapi_document_is_current(client):
    committed = json.loads((ROOT / "src" / "openapi.json").read_text(encoding="utf-8"))

    assert committed == client.get("/openapi.json").json(), "run: python -m app.export_openapi"
