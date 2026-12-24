from typing import get_args

from app.schemas import Language
from app.services.letters import CATEGORIES, FACTORS, RISKS, TEXTS, percent
from app.services.risk import CATEGORIES as LEVELS
from app.services.risk import DISEASES, FACTOR_NAMES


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
