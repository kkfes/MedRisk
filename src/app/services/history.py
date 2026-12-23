"""Stored assessments of registered users (FR-06, NFR-08)."""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.models import Assessment, FactorRow, ModelVersion, RiskResult, User
from app.ml.bundle import ModelBundle
from app.schemas import (
    AssessmentInput,
    AssessmentResult,
    AssessmentSummary,
    FactorContribution,
    RiskEstimate,
    RiskSummary,
)
from app.services.recommendations import recommend


def model_version_row(session: Session, bundle: ModelBundle, target: str) -> ModelVersion:
    query = select(ModelVersion).where(
        ModelVersion.version == bundle.version, ModelVersion.target == target
    )
    if row := session.scalar(query):
        return row
    model = bundle.models[target]
    row = ModelVersion(
        version=bundle.version,
        target=target,
        algorithm=model.algorithm,
        training_data=model.dataset,
        metrics=model.metrics,
        trained_at=bundle.trained_at,
    )
    try:
        with session.begin_nested():
            session.add(row)
    except IntegrityError:  # another request has registered the same version meanwhile
        return session.scalars(query).one()
    return row


def save(session: Session, user: User, result: AssessmentResult, bundle: ModelBundle) -> None:
    session.add(
        Assessment(
            id=result.id,
            user_id=user.id,
            created_at=result.created_at,
            questionnaire=result.input.model_dump(exclude_none=True),
            unused_inputs=result.unused_inputs,
            imputed_inputs=result.imputed_inputs,
            disclaimer=result.disclaimer,
            results=[
                RiskResult(
                    target=risk.target,
                    probability=risk.probability,
                    category=risk.category,
                    summary=risk.summary,
                    warnings=risk.warnings,
                    model_version=model_version_row(session, bundle, risk.target),
                    factors=[
                        FactorRow(
                            name=factor.name,
                            direction=factor.direction,
                            contribution=factor.contribution,
                            detail=factor.detail,
                            rank=rank,
                        )
                        for rank, factor in enumerate(result.factors, start=1)
                        if factor.target == risk.target
                    ],
                )
                for risk in result.risks
            ],
        )
    )
    session.commit()


def find(session: Session, user: User, assessment_id: str) -> Assessment | None:
    return session.scalar(
        select(Assessment).where(Assessment.id == assessment_id, Assessment.user_id == user.id)
    )


def summaries(session: Session, user: User) -> list[AssessmentSummary]:
    rows = session.scalars(
        select(Assessment)
        .where(Assessment.user_id == user.id)
        .order_by(Assessment.created_at.desc())
    )
    return [
        AssessmentSummary(
            id=row.id,
            created_at=row.created_at,
            model_version=row.results[0].model_version.version,
            risks=[
                RiskSummary(target=r.target, probability=r.probability, category=r.category)
                for r in row.results
            ],
            input=AssessmentInput(**row.questionnaire),
        )
        for row in rows
    ]


def to_result(row: Assessment) -> AssessmentResult:
    factors = sorted(
        ((factor, result.target) for result in row.results for factor in result.factors),
        key=lambda pair: pair[0].rank,
    )
    answers = AssessmentInput(**row.questionnaire)
    risks = [
        RiskEstimate(
            target=r.target,
            probability=r.probability,
            category=r.category,
            summary=r.summary,
            horizon_years=None,
            warnings=r.warnings,
        )
        for r in row.results
    ]
    return AssessmentResult(
        id=row.id,
        created_at=row.created_at,
        model_version=row.results[0].model_version.version,
        risks=risks,
        factors=[
            FactorContribution(
                target=target,
                name=factor.name,
                direction=factor.direction,
                contribution=factor.contribution,
                detail=factor.detail,
            )
            for factor, target in factors
        ],
        # Not stored: an old record gets the advice of the current rules.
        recommendations=recommend(answers, risks),
        disclaimer=row.disclaimer,
        input=answers,
        unused_inputs=row.unused_inputs,
        imputed_inputs=row.imputed_inputs,
    )
