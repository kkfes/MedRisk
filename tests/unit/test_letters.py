from typing import get_args

from app.config import DEFAULT_MODEL_PATH, Settings
from app.ml.bundle import load_bundle
from app.schemas import AssessmentInput, Language
from app.services.letters import CATEGORIES, FACTORS, RISKS, TEXTS, percent, result_letter
from app.services.risk import CATEGORIES as LEVELS
from app.services.risk import DISEASES, FACTOR_NAMES, assess
from tests.conftest import INPUT


def test_the_letters_name_every_risk_category_and_factor_in_every_language():
    for language in get_args(Language):
        assert TEXTS[language].keys() == TEXTS["en"].keys()
        assert DISEASES.keys() <= RISKS[language].keys()
        assert set(LEVELS) == CATEGORIES[language].keys()
        # The service names the factors in English.
        if language != "en":
            assert set(FACTOR_NAMES.values()) <= FACTORS[language].keys()


def test_a_small_estimate_is_written_in_the_language_of_the_letter():
    written = [percent(0.001, language) for language in get_args(Language)]
    assert written == ["less than 1 %", "менее 1 %", "1 %-дан аз"]


def test_the_letter_has_no_kidney_percentage_below_40_years():
    bundle = load_bundle(DEFAULT_MODEL_PATH)

    def kidney_line(age: int, language: Language) -> str:
        result = assess(AssessmentInput(**{**INPUT, "age": age}), bundle)
        text = result_letter(result, language, Settings(jwt_secret="x" * 32)).text
        return next(line for line in text.splitlines() if line.startswith(RISKS[language]["ckd"]))

    for language in get_args(Language):
        assert "%" not in kidney_line(39, language)
        assert "%" in kidney_line(40, language)
