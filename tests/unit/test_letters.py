from app.services.letters import CATEGORIES, FACTORS_RU, RISKS, TEXTS
from app.services.risk import CATEGORIES as LEVELS
from app.services.risk import DISEASES, FACTOR_NAMES


def test_the_letters_name_every_risk_category_and_factor_in_both_languages():
    assert TEXTS["en"].keys() == TEXTS["ru"].keys()
    for language in ("en", "ru"):
        assert DISEASES.keys() <= RISKS[language].keys()
        assert set(LEVELS) == CATEGORIES[language].keys()
    assert set(FACTOR_NAMES.values()) <= FACTORS_RU.keys()
