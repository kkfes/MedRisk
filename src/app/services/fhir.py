"""Laboratory reports in HL7 FHIR R4 (FR-31).

A laboratory sends one transaction Bundle: a Patient with the code from the account, a
DiagnosticReport and its Observations. Only what MedRisk understands completely is accepted: a
result that was left out silently could be the important one.
"""

from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, Field, ValidationError, WithJsonSchema

from app.schemas import LabEntry, LabRange, LabReportInput
from app.services.lab_reports import IncomingReport

LOINC = "http://loinc.org"
CODE_SYSTEM = "https://medrisk.example/fhir/connection-code"

# LOINC code: (test on the site, UCUM unit, the same unit as the site writes it).
TESTS = {
    "14749-6": ("glucose", "mmol/L", "mmol/L"),
    "4548-4": ("hba1c", "%", "%"),
    "14647-2": ("total_cholesterol", "mmol/L", "mmol/L"),
    "22748-8": ("ldl", "mmol/L", "mmol/L"),
    "14646-4": ("hdl", "mmol/L", "mmol/L"),
    "14927-8": ("triglycerides", "mmol/L", "mmol/L"),
    "718-7": ("hemoglobin", "g/L", "g/L"),
    "4544-3": ("hematocrit", "%", "%"),
    "789-8": ("erythrocytes", "10*12/L", "10¹²/L"),
    "787-2": ("mcv", "fL", "fL"),
    "785-6": ("mch", "pg", "pg"),
    "786-4": ("mchc", "g/L", "g/L"),
    "788-0": ("rdw", "%", "%"),
    "6690-2": ("leukocytes", "10*9/L", "10⁹/L"),
    "777-3": ("platelets", "10*9/L", "10⁹/L"),
    "4537-7": ("esr", "mm/h", "mm/h"),
    "1988-5": ("crp", "mg/L", "mg/L"),
    "1742-6": ("alt", "U/L", "U/L"),
    "1920-8": ("ast", "U/L", "U/L"),
    "14631-6": ("bilirubin", "umol/L", "µmol/L"),
    "2885-2": ("total_protein", "g/L", "g/L"),
    "14682-9": ("creatinine", "umol/L", "µmol/L"),
    "22664-7": ("urea", "mmol/L", "mmol/L"),
    "14933-6": ("uric_acid", "umol/L", "µmol/L"),
    "2823-3": ("potassium", "mmol/L", "mmol/L"),
    "14798-3": ("iron", "umol/L", "µmol/L"),
    "2276-4": ("ferritin", "ng/mL", "ng/mL"),
    "62292-8": ("vitamin_d", "ng/mL", "ng/mL"),
    "3016-3": ("tsh", "m[IU]/L", "mIU/L"),
}


# FHIR writes a decimal as a JSON number. The schema is given here, because the one that
# pydantic makes for Decimal differs between its versions.
FhirDecimal = Annotated[
    Decimal,
    Field(ge=0, allow_inf_nan=False),
    WithJsonSchema({"type": "number", "minimum": 0}),
]


class UnclearReportError(Exception):
    """The report is valid FHIR, but MedRisk cannot take it over as a whole."""


class Element(BaseModel):
    """Unknown fields are ignored, except those that may change the meaning of the others."""

    modifierExtension: None = None


class Identifier(Element):
    system: str | None = None
    value: str = Field(min_length=1, max_length=100)


class Reference(Element):
    reference: str


class Coding(Element):
    system: str | None = None
    code: str | None = None


class CodeableConcept(Element):
    coding: list[Coding] = []


class Quantity(Element):
    value: FhirDecimal
    # "<" or ">" in front of the number: not supported.
    comparator: None = None
    system: Literal["http://unitsofmeasure.org"]
    code: str


class RangeLimit(Element):
    value: FhirDecimal


class ReferenceRange(Element):
    low: RangeLimit | None = None
    high: RangeLimit | None = None


class Resource(Element):
    implicitRules: None = None


class Patient(Resource):
    resourceType: Literal["Patient"]
    identifier: list[Identifier] = Field(min_length=1)
    gender: Literal["male", "female", "other", "unknown"] | None = None


class Observation(Resource):
    resourceType: Literal["Observation"]
    status: Literal["final"]
    code: CodeableConcept
    subject: Reference
    valueQuantity: Quantity
    referenceRange: list[ReferenceRange] = Field(default=[], max_length=1)


class DiagnosticReport(Resource):
    resourceType: Literal["DiagnosticReport"]
    identifier: list[Identifier] = Field(min_length=1)
    status: Literal["final"]
    subject: Reference
    effectiveDateTime: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}(T.+)?$")
    result: list[Reference] = Field(min_length=1)


class BundleEntry(Element):
    fullUrl: str
    resource: Annotated[
        Patient | Observation | DiagnosticReport, Field(discriminator="resourceType")
    ]


class LabBundle(Resource):
    resourceType: Literal["Bundle"]
    type: Literal["transaction"]
    entry: list[BundleEntry] = Field(min_length=3, max_length=50)


class ResponseStatus(BaseModel):
    status: str


class ResponseEntry(BaseModel):
    response: ResponseStatus


class ResponseBundle(BaseModel):
    resourceType: Literal["Bundle"] = "Bundle"
    type: Literal["transaction-response"] = "transaction-response"
    entry: list[ResponseEntry]


class Issue(BaseModel):
    severity: Literal["error"] = "error"
    code: str
    diagnostics: str


class OperationOutcome(BaseModel):
    resourceType: Literal["OperationOutcome"] = "OperationOutcome"
    issue: list[Issue]


def read_bundle(bundle: LabBundle, source: str) -> IncomingReport:
    patient_url, patient = the_only(bundle, Patient)
    _, report = the_only(bundle, DiagnosticReport)
    observations = {
        entry.fullUrl: entry.resource
        for entry in bundle.entry
        if isinstance(entry.resource, Observation)
    }
    if len(observations) != len(bundle.entry) - 2:
        raise UnclearReportError("Two entries have the same fullUrl")
    if sorted(result.reference for result in report.result) != sorted(observations):
        raise UnclearReportError("DiagnosticReport.result must name every Observation once")
    if {item.subject.reference for item in (report, *observations.values())} != {patient_url}:
        raise UnclearReportError("Every subject must be the Patient of the Bundle")
    codes = [item.value for item in patient.identifier if item.system == CODE_SYSTEM]
    if len(codes) != 1:
        raise UnclearReportError(f"The Patient needs one identifier of the system {CODE_SYSTEM}")
    try:
        content = LabReportInput(
            taken_on=report.effectiveDateTime[:10],
            sex=patient.gender if patient.gender in ("male", "female") else None,
            entries=[read_observation(item) for item in observations.values()],
            others=[],
        )
    except ValidationError as error:
        # Without the submitted values, like every other answer.
        raise UnclearReportError("; ".join(item["msg"] for item in error.errors())) from None
    return IncomingReport(source, codes[0], report.identifier[0].value, content)


def the_only(bundle: LabBundle, kind: type[Resource]) -> tuple[str, Resource]:
    found = [
        (entry.fullUrl, entry.resource)
        for entry in bundle.entry
        if isinstance(entry.resource, kind)
    ]
    if len(found) != 1:
        raise UnclearReportError(f"The Bundle needs exactly one {kind.__name__}")
    return found[0]


def read_observation(observation: Observation) -> LabEntry:
    codes = [coding.code for coding in observation.code.coding if coding.system == LOINC]
    known = [code for code in codes if code in TESTS]
    if len(known) != 1:
        raise UnclearReportError(f"Not a supported LOINC code: {', '.join(map(str, codes))}")
    test_id, ucum, unit = TESTS[known[0]]
    quantity = observation.valueQuantity
    if quantity.code != ucum:
        raise UnclearReportError(f"The unit of {known[0]} must be {ucum}")
    printed = observation.referenceRange[0] if observation.referenceRange else None
    return LabEntry(
        test_id=test_id,
        value=f"{quantity.value:f}",
        unit=unit,
        printed_range=printed
        and LabRange(
            low=printed.low and float(printed.low.value),
            high=printed.high and float(printed.high.value),
        ),
    )
