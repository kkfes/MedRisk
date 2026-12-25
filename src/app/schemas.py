"""Request and response bodies of the REST API."""

from base64 import urlsafe_b64decode
from datetime import UTC, date, datetime, timedelta
from typing import Annotated, Literal

from cryptography.hazmat.primitives.asymmetric.ec import SECP256R1, EllipticCurvePublicKey
from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_serializer,
    model_validator,
)

# Heart and vessels, diabetes, chronic kidney disease, fatty liver disease.
Target = Literal["cvd", "t2d", "ckd", "fld"]
Category = Literal["low", "moderate", "high", "very_high"]
YesNo = Literal["yes", "no"]
Language = Literal["en", "ru", "kk"]
RecommendationId = Literal[
    "pressure_urgent",
    "glucose_urgent",
    "glucose_very_low",
    "liver_urgent",
    "quit_smoking",
    "move_more",
    "lose_weight",
    "less_salt",
    "eat_well",
    "measure_pressure",
    "diabetes_checks",
    "check_glucose",
    "glucose_raised",
    "lipids_outside",
    "check_lipids",
    "check_kidneys",
    "check_liver",
    "liver_outside",
    "pressure_high",
    "pressure_low",
    "pulse_outside",
    "glucose_high",
    "glucose_low",
    "underweight",
    "raised_estimates",
    "routine_visit",
]
Code = Annotated[str, Field(pattern=r"^[0-9]{6}$")]
Email = Annotated[EmailStr, AfterValidator(str.lower)]


def measurement(low: float, high: float):
    return Field(ge=low, le=high, allow_inf_nan=False)


class AssessmentInput(BaseModel):
    """The questionnaire (FR-01). The laboratory values, the pressure and the pulse are optional."""

    model_config = ConfigDict(extra="forbid")

    age: Annotated[int, Field(ge=18, le=90)]
    sex: Literal["female", "male"]
    height_cm: Annotated[float, measurement(120, 230)]
    weight_kg: Annotated[float, measurement(30, 250)]
    systolic_bp: Annotated[int, Field(ge=80, le=250)] | None = None
    pulse: Annotated[int, Field(ge=30, le=220)] | None = None
    total_cholesterol: Annotated[float, measurement(2, 15)] | None = None
    hdl_cholesterol: Annotated[float, measurement(0.5, 4)] | None = None
    fasting_glucose: Annotated[float, measurement(2, 30)] | None = None
    alt: Annotated[float, measurement(1, 20000)] | None = None
    ggt: Annotated[float, measurement(1, 20000)] | None = None
    triglycerides: Annotated[float, measurement(0.1, 60)] | None = None
    smoking_status: Literal["no", "yes", "former"]
    physical_activity_150min: YesNo
    diagnosed_hypertension: YesNo
    # Optional, because the records made before version 0.3.0 do not have it.
    diagnosed_diabetes: YesNo | None = None
    # Only women are asked.
    gestational_diabetes: YesNo | None = None
    family_diabetes: YesNo | None = None
    # A heart attack or angina of a parent, a brother or a sister before the age of 50.
    family_heart: YesNo | None = None
    # The one question about heart disease or diabetes before version 0.5.0 of the models.
    family_history: YesNo | None = None

    @model_validator(mode="after")
    def check_answers(self):
        if self.family_history is None and None in (self.family_diabetes, self.family_heart):
            raise ValueError("family_diabetes and family_heart are required")
        if self.sex == "male" and self.gestational_diabetes is not None:
            raise ValueError("gestational_diabetes is a question for women")
        return self

    @model_serializer(mode="wrap")
    def omit_skipped_answers(self, handler):
        return {key: value for key, value in handler(self).items() if value is not None}


class RiskSummary(BaseModel):
    target: Target
    probability: float = Field(ge=0, le=1)
    category: Category


class RiskEstimate(RiskSummary):
    summary: str
    horizon_years: int | None = Field(
        description="Always null: the training data support no time horizon."
    )
    warnings: list[str] = Field(description="Reasons to trust this estimate less.")


class FactorContribution(BaseModel):
    target: Target
    name: str
    direction: Literal["increases", "decreases"]
    contribution: float = Field(ge=0, description="Absolute SHAP value in log-odds.")
    detail: str = Field(description="Why the factor counts, compared with the study average.")


class Recommendation(BaseModel):
    id: RecommendationId
    group: Literal["today", "change", "tests", "doctor"] = Field(
        description="Contact a doctor today, what to change, which tests, which doctor."
    )


class AssessmentResult(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    id: str
    created_at: datetime
    model_version: str
    risks: list[RiskEstimate]
    factors: list[FactorContribution]
    recommendations: list[Recommendation] = Field(
        description="General advice that follows from the answers, not from the factors."
    )
    disclaimer: str
    input: AssessmentInput
    unused_inputs: list[str] = Field(description="Answers that did not influence the estimates.")
    imputed_inputs: list[str] = Field(
        description="Skipped answers: the estimates were made without them."
    )


class WhatIfChange(BaseModel):
    """The answers a person can change; an absent one stays as it was."""

    model_config = ConfigDict(extra="forbid")

    weight_kg: Annotated[float, measurement(30, 250)] | None = None
    systolic_bp: Annotated[int, Field(ge=80, le=250)] | None = None
    smoking_status: Literal["no", "yes", "former"] | None = None
    physical_activity_150min: YesNo | None = None


class WhatIfRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answers: AssessmentInput
    change: WhatIfChange


class WhatIfRisk(BaseModel):
    target: Target
    before: RiskSummary = Field(description="With the answers as they are.")
    after: RiskSummary = Field(description="With the changed answers.")
    uses: list[str] = Field(description="The changeable answers that this model uses.")


class WhatIfResult(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    model_version: str = Field(description="The current model computes both sides.")
    risks: list[WhatIfRisk]


class AssessmentSummary(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    id: str
    created_at: datetime
    model_version: str
    risks: list[RiskSummary]
    input: AssessmentInput


# The tests that the site explains, the same as in frontend/src/labs/tests.ts.
LabTestId = Literal[
    "glucose", "hba1c", "total_cholesterol", "ldl", "hdl", "triglycerides", "hemoglobin",
    "hematocrit", "erythrocytes", "mcv", "mch", "mchc", "rdw", "leukocytes", "platelets", "esr",
    "crp", "alt", "ast", "bilirubin", "total_protein", "creatinine", "urea", "uric_acid",
    "potassium", "iron", "ferritin", "vitamin_d", "tsh",
]  # fmt: skip
LabLimit = Annotated[float, Field(ge=0, allow_inf_nan=False)]


class LabRange(BaseModel):
    """The normal range printed in the report; a side without a limit is null."""

    model_config = ConfigDict(extra="forbid")

    low: LabLimit | None
    high: LabLimit | None


class LabEntry(BaseModel):
    """A test with its own rules on the site."""

    model_config = ConfigDict(extra="forbid")

    test_id: LabTestId
    value: str = Field(pattern=r"^[0-9]{1,9}(\.[0-9]{1,9})?$", description="As printed.")
    unit: str = Field(max_length=30)
    printed_range: LabRange | None = None


class LabOther(BaseModel):
    """A result of any other test, the way the report prints it."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=200)
    value: str = Field(
        pattern=r"^([<>≤≥]=?)?[0-9]{1,9}(\.[0-9]{1,9})?$", description='May start with "<" or ">".'
    )
    unit: str = Field(max_length=30)
    printed_range: LabRange | None = None
    sample: Literal["blood", "urine", "stool"]


# The medicines that the site asks about, the same as in frontend/src/labs/conditions.ts.
LabMedicine = Literal[
    "steroids", "diuretics", "ace_arb", "statins", "glucose_lowering", "iron", "biotin",
]  # fmt: skip
LabAnswer = Literal["yes", "no", "unknown"]


class LabConditions(BaseModel):
    """How the test was taken (FR-23). A question without an answer is null."""

    model_config = ConfigDict(extra="forbid")

    fasting: LabAnswer | None = Field(
        default=None, description="Nothing but water for at least 8 hours before the test."
    )
    ill: LabAnswer | None = Field(
        default=None, description="An infection at the test or in the two weeks before it."
    )
    medicines: list[LabMedicine] = Field(default=[], max_length=7)
    pregnancy: Literal["no", "first", "second", "third"] | None = Field(
        default=None, description="The trimester on the day of the sample (FR-29)."
    )


class LabReportInput(BaseModel):
    """The values of one laboratory report. The PDF itself is never sent (NFR-04)."""

    model_config = ConfigDict(extra="forbid")

    taken_on: date = Field(description="The day the sample was taken.")
    sex: Literal["female", "male"] | None = None
    entries: list[LabEntry] = Field(max_length=50)
    others: list[LabOther] = Field(max_length=300)
    conditions: LabConditions | None = None

    @field_validator("taken_on")
    @classmethod
    def is_past(cls, value: date) -> date:
        # Up to 14 hours ahead of UTC it is already tomorrow.
        if not date(1950, 1, 1) <= value <= datetime.now(UTC).date() + timedelta(days=1):
            raise ValueError("The date must be in the past, from 1950 on")
        return value

    @model_validator(mode="after")
    def has_clear_results(self):
        if not self.entries and not self.others:
            raise ValueError("A report needs at least one result")
        if len({entry.test_id for entry in self.entries}) < len(self.entries):
            raise ValueError("A test can stand in a report only once")
        return self


class LabReportOut(LabReportInput):
    id: str
    created_at: datetime
    received_from: Literal["test_lab"] | None = Field(
        description="The laboratory that sent the values; null when the user entered them."
    )
    is_new: bool = Field(description="It came from a laboratory and was not opened yet.")


class LabConsent(BaseModel):
    model_config = ConfigDict(extra="forbid")

    consent: Literal[True] = Field(
        description="The user agrees that the laboratory sends results to the account."
    )


class LabConnectionOut(BaseModel):
    available: bool = Field(description="False when this server works with no laboratory.")
    code: str | None = Field(
        description="The user tells it the laboratory; null while nothing is connected."
    )
    consented_at: datetime | None
    new_reports: list[str] = Field(
        description="Ids of the received reports that were not opened, the last received first."
    )


class ModelInfo(BaseModel):
    version: str
    trained_at: datetime
    datasets: list[str]
    metrics: dict[str, float]


class Login(BaseModel):
    email: Email
    password: str = Field(min_length=1, max_length=72)


class Registration(Login):
    password: str = Field(min_length=8, max_length=72)
    code: Code | None = Field(
        default=None, description="From the letter; needed when the server sends e-mail."
    )

    @field_validator("password")
    @classmethod
    def fits_bcrypt(cls, value: str) -> str:
        if len(value.encode()) > 72:
            raise ValueError("The password must be at most 72 bytes long")
        return value


class CodeRequest(BaseModel):
    email: Email
    language: Language = "en"


class CodeSent(BaseModel):
    expires_in: int = Field(description="Lifetime of the code in seconds.")


class CodeLogin(BaseModel):
    email: Email
    code: Code


class LetterRequest(BaseModel):
    language: Language = "en"


class RegistrationCodeSent(BaseModel):
    code_required: bool = Field(description="False when the server is not set up to send e-mail.")
    expires_in: int = Field(description="Lifetime of the code in seconds.")


class UserOut(BaseModel):
    id: str
    email: str
    role: Literal["user", "admin"]
    email_confirmed: bool = Field(description="Whether a code sent to the address was entered.")
    created_at: datetime


def age_on(birth_date: date, day: date) -> int:
    had_birthday = (day.month, day.day) >= (birth_date.month, birth_date.day)
    return day.year - birth_date.year - (0 if had_birthday else 1)


class Profile(BaseModel):
    """What the questionnaire can fill in by itself. Only the owner of the account sees it."""

    model_config = ConfigDict(extra="forbid")

    birth_date: date | None = Field(description="Null removes the stored date.")

    @field_validator("birth_date")
    @classmethod
    def fits_the_questionnaire(cls, value: date | None) -> date | None:
        # A day of tolerance: where the person lives it can be tomorrow or still yesterday.
        today, day = datetime.now(UTC).date(), timedelta(days=1)
        if value and not (age_on(value, today + day) >= 18 and age_on(value, today - day) <= 90):
            raise ValueError("The age must be from 18 to 90 years")
        return value


class Token(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int = Field(description="Lifetime in seconds.")
    user: UserOut


class Health(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    status: Literal["ok"]
    model_version: str


class AdminUser(UserOut):
    is_active: bool
    assessments: int = Field(description="Number of stored assessments.")


class AdminUserPage(BaseModel):
    total: int = Field(description="Accounts that match the search, over all pages.")
    items: list[AdminUser]


class AdminModel(BaseModel):
    version: str
    target: Target
    algorithm: str
    training_data: str
    trained_at: datetime
    metrics: dict[str, float | tuple[float, float]]
    is_current: bool = Field(description="Whether the server uses this model now.")
    results: int = Field(description="Number of stored results of this model.")


# The server sends requests to the address of a device, so it accepts only known push services:
# Chrome and Android, Firefox, Windows, Apple. The host is letters, digits, dots and hyphens:
# addresses that two programs could read differently are refused.
PUSH_ENDPOINT = (
    r"^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com"
    r"|[a-z0-9.-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)/[!-\[\]-~]*$"
)


class PushKeys(BaseModel):
    """The keys of the browser in base64url: only the device can read the notification."""

    model_config = ConfigDict(extra="forbid")

    p256dh: str = Field(pattern=r"^[A-Za-z0-9_-]{87}$")
    auth: str = Field(pattern=r"^[A-Za-z0-9_-]{22}$")

    @field_validator("p256dh")
    @classmethod
    def is_point(cls, value: str) -> str:
        EllipticCurvePublicKey.from_encoded_point(SECP256R1(), urlsafe_b64decode(value + "="))
        return value


class PushSubscriptionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    endpoint: str = Field(
        max_length=1000, pattern=PUSH_ENDPOINT, description="The address the browser gave."
    )
    keys: PushKeys
    interval_months: Literal[1, 3, 6] = 3
    language: Language = "en"


class PushSubscriptionOut(BaseModel):
    id: str
    endpoint: str
    interval_months: int
    language: Language
    next_reminder_at: datetime


class PushKey(BaseModel):
    public_key: str = Field(description="VAPID key in base64url.")
