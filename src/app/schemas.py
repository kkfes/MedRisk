"""Request and response bodies of the REST API."""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_serializer,
)

# Heart and vessels, diabetes, chronic kidney disease, fatty liver disease.
Target = Literal["cvd", "t2d", "ckd", "fld"]
Category = Literal["low", "moderate", "high", "very_high"]
YesNo = Literal["yes", "no"]
Language = Literal["en", "ru"]
RecommendationId = Literal[
    "pressure_urgent",
    "glucose_urgent",
    "glucose_very_low",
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
    "pressure_high",
    "pressure_low",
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
    """The questionnaire (FR-01). The four laboratory and pressure values are optional."""

    model_config = ConfigDict(extra="forbid")

    age: Annotated[int, Field(ge=18, le=90)]
    sex: Literal["female", "male"]
    height_cm: Annotated[float, measurement(120, 230)]
    weight_kg: Annotated[float, measurement(30, 250)]
    systolic_bp: Annotated[int, Field(ge=80, le=250)] | None = None
    total_cholesterol: Annotated[float, measurement(2, 15)] | None = None
    hdl_cholesterol: Annotated[float, measurement(0.5, 4)] | None = None
    fasting_glucose: Annotated[float, measurement(2, 30)] | None = None
    smoking_status: Literal["no", "yes", "former"]
    physical_activity_150min: YesNo
    diagnosed_hypertension: YesNo
    # Optional, because the records made before version 0.3.0 do not have it.
    diagnosed_diabetes: YesNo | None = None
    family_history: YesNo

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
    imputed_inputs: list[str] = Field(description="Skipped answers replaced by a typical value.")


class AssessmentSummary(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    id: str
    created_at: datetime
    model_version: str
    risks: list[RiskSummary]
    input: AssessmentInput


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
