"""The site translates the English sentences of the service (frontend/src/i18n/serverText.ts).

The site tests translate every sentence of the fixture. When this test fails, the service has a
new or changed sentence: write the fixture again with

    UPDATE_SITE_TEXTS=1 pytest tests/unit/test_site_texts.py

and add the translation until the tests of the site pass.
"""

import json
import os
import re

from app.config import DEFAULT_MODEL_PATH, ROOT
from app.ml.bundle import load_bundle
from app.schemas import AssessmentInput
from app.services.risk import (
    DISCLAIMER,
    DISEASES,
    FACTOR_NAMES,
    POSITION,
    SUMMARY,
    assess,
    percent_text,
)
from tests.conftest import INPUT

FIXTURE = ROOT / "frontend" / "src" / "test" / "fixtures" / "server-texts.json"
HEALTHY = {
    "age": 25, "smoking_status": "no", "physical_activity_150min": "yes",
    "diagnosed_hypertension": "no", "family_diabetes": "no",
    "family_heart": "no", "fasting_glucose": 5.0, "pulse": 60, "alt": 20, "ggt": 20,
    "triglycerides": 1.0,
}  # fmt: skip
EXTREME = {
    "age": 18, "height_cm": 120, "weight_kg": 250, "systolic_bp": 250,
    "total_cholesterol": 15, "hdl_cholesterol": 4, "fasting_glucose": 9,
    "diagnosed_diabetes": "yes", "pulse": 220, "alt": 20000, "ggt": 20000, "triglycerides": 60,
}  # fmt: skip


def service_texts() -> list[str]:
    bundle = load_bundle(DEFAULT_MODEL_PATH)
    texts = {DISCLAIMER, *FACTOR_NAMES.values()}
    texts.update(model.dataset for model in bundle.models.values())
    for disease in DISEASES.values():
        for position in POSITION:
            for probability in (0.001, 0.12):
                texts.add(
                    SUMMARY.format(
                        percent=percent_text(probability), disease=disease, position=position
                    )
                )
    for changes in ({}, HEALTHY, EXTREME):
        result = assess(AssessmentInput(**{**INPUT, **changes}), bundle)
        texts.update(factor.detail for factor in result.factors)
        texts.update(text for risk in result.risks for text in (risk.summary, *risk.warnings))
    return sorted(texts)


def sentences(texts: list[str]) -> set[str]:
    """The numbers change with every training, the sentences do not."""
    return {re.sub(r"\d+(\.\d+)?", "#", text) for text in texts}


def test_the_site_knows_every_sentence_of_the_service():
    texts = service_texts()
    if os.environ.get("UPDATE_SITE_TEXTS"):
        content = json.dumps(texts, ensure_ascii=False, indent=2) + "\n"
        FIXTURE.write_text(content, encoding="utf-8")

    assert sentences(texts) == sentences(json.loads(FIXTURE.read_text(encoding="utf-8")))
