# Architecture Description — MedRisk

**Version:** 0.1 (draft) · **Stage:** pre-defense 0 · **Date:** 19 October 2026
**Alignment:** every component below traces to a requirement (FR-xx/NFR-xx) — see §5.

The diagrams follow a C4-like progressive decomposition. **Editable sources** (Mermaid):
`docs/architecture/diagrams/*.mmd` — they render inline in this document and in GitHub.
Readable exports (SVG) are generated into `docs/architecture/diagrams/export/` by
`scripts/render-diagrams.sh`.

---

## 1. System context (level 1)

![System context diagram](diagrams/export/system-context.svg)

*Source: [system-context.mmd](diagrams/system-context.mmd)*

The system has one primary actor (the adult user), a secondary human actor (healthcare
professional / administrator, later stages) and interacts with: a PostgreSQL database,
an offline data source (public medical datasets, ingested by the training pipeline), and
(optionally, future work) an external LLM API for free-text explanations.

## 2. Use-case diagram (functional scope)

![Use-case diagram](diagrams/export/use-case.svg)

*Source: [use-case.mmd](diagrams/use-case.mmd)*

Actors: **Guest** (fill questionnaire, calculate risk, register), **Registered user**
(all guest rights + view report, get explanations, view history, manage profile),
**Admin** (manage users, manage model metadata, review data/model quality).
Note the `«include»`-style dependency: *view risk report* always follows *calculate risk*.

## 3. Component diagram (level 2, draft)

![Component diagram](diagrams/export/component.svg)

*Source: [component.mmd](diagrams/component.mmd)*

| Component | Responsibility | Requirements |
|---|---|---|
| Web UI (React SPA) | Questionnaire, report, history, admin views | FR-01…FR-08, NFR-05 |
| API layer (FastAPI) | Routing, validation (Pydantic), auth middleware, OpenAPI | FR-01, FR-05, FR-13, NFR-03 |
| Risk service | Orchestrates inference + explanation for one assessment; compares the estimates before and after a change of the answers ("What if"), without storing them | FR-02, FR-04, FR-19 |
| Explanation service | SHAP attribution → ranked factors + text templates | FR-04, NFR-06 |
| Recommendation service | Chooses general advice by the answers and published limits; the texts are in the site and the letters | FR-16 |
| History service | Persist/read assessments and saved lab reports, trends, deletion | FR-06, FR-07, FR-14, NFR-04 |
| Auth service | Registration, login, JWT, password hashing, limit of failed sign-ins | FR-05, NFR-03 |
| Mail service | One-time codes and results by e-mail over SMTP; a test mailbox (Mailpit) in Docker | FR-15 |
| Push service | Devices with a reminder; a check inside the server every hour sends the due ones through the push service of the browser (Web Push, VAPID) | FR-17 |
| Laboratory exchange | Reads a report in HL7 FHIR R4 (`services/fhir.py`), stores it for the owner of the connection code and announces it (`services/lab_reports.py`). Another laboratory or system such as Damumed needs only its own reader and key; the rest stays | FR-31, NFR-04 |
| Test laboratory | A site of its own (`frontend/src/testLab`, port 8090) that sends made-up results; its nginx adds the key, so the key never reaches a browser | FR-31 |
| Admin service | List, deactivate and activate accounts, view model versions; no health data | FR-08 |
| Inference service | Loads the versioned model bundle, predicts probabilities | FR-02, FR-09, NFR-08 |
| Data pipeline (pandas) | Download, clean, impute, encode, split | FR-10, NFR-12 |
| Training pipeline (sklearn/LightGBM) | Train, tune, evaluate, write model bundle + metrics | FR-10, NFR-07, NFR-09 |
| PostgreSQL | Users, assessments, results, factor contributions, model registry | NFR-04, NFR-08 |

## 4. Data model (ER diagram)

![ER diagram](diagrams/export/er-diagram.svg)

*Source: [er-diagram.mmd](diagrams/er-diagram.mmd)*

Key decisions: `assessments` stores the questionnaire snapshot (auditability), `risk_results`
stores probability, category and the model version that produced it (NFR-08), and
`factor_contributions` stores per-factor SHAP values (FR-04).

Changes against the draft of pre-defense 0: guest assessments are not stored at all, which is the
simplest way to meet NFR-04, so there is no `session_id`. The account and the user are one table.
The separate `answer` table was dropped because the snapshot already holds every answer.
`login_attempts` has no link to `users`: failed sign-ins for unknown e-mails count as well.
`lab_reports` keeps the values of a laboratory report in two JSON columns: they are read and
replaced only as a whole. The PDF or photo is never sent to the server.
A connected laboratory (FR-31) adds reports by itself: `external_id` keeps its number of the report, so
that one report is not stored twice, and `opened_at` is empty until the user has seen it.
`lab_connections` exists only while the consent lasts; its code opens nothing without the key of the
laboratory.
`users.birth_date` is optional and exists only to fill in the age of the questionnaire; an
assessment still stores the age, not the date.
`push_subscriptions` has one row for each device, so a phone and a computer can have different
intervals. The reminder is counted from the later of `counted_from` and the last assessment.
`email_codes` keeps one keyed hash per account, so a new code replaces the old one.
`registration_codes` holds keyed hashes of people without an account yet; the account is created only
with the right code.

## 5. Key interaction sequence (assessment flow)

![Sequence diagram](diagrams/export/sequence-assessment.svg)

*Source: [sequence-assessment.mmd](diagrams/sequence-assessment.mmd)*

## 6. Architectural style and quality attributes

- **Style:** modular monolith (single FastAPI application with strictly separated service
  modules), because a 3-person team deploying on one host must minimize operational
  complexity (tech comparison D5). Boundaries are kept service-like so the inference
  component can be extracted into a separate process later.
- **Data flow:** batch (offline) for training; synchronous request/response for inference.
- **Security:** stateless JWT auth; password hashing; no secrets in the repo (NFR-03).
- **Reproducibility:** model bundles are versioned artifacts; training is seeded (NFR-12).
- **Explainability:** SHAP computed inside the inference path but cached per model version
  (background dataset) to stay within the p95 latency budget (NFR-01).

## 7. Draft status and open questions

> **This is an approximate variant, not the final architecture.** The component boundaries,
> the technology stack and even the deployment model may change during milestones M1–M4 as
> real data, models and integration constraints become known. Every such change will be
> recorded as an ADR in `docs/adr/` and reflected in an updated version of this document
> and its diagrams.

Component diagram is a **draft** for pre-defense 0. Open questions to confirm with the
supervisor: (1) separate microservice for inference vs. in-process loading;
(2) whether the trend chart (FR-07) needs server-side aggregation in v1;
(3) hosting for the diploma period (university server vs. cloud).
