# MedRisk backend

```
src/app/api/          # FastAPI routers and dependencies
src/app/services/     # risk calculation and explanation, history, accounts
src/app/ml/           # model bundle contract and loading
src/app/db/           # SQLAlchemy models, Alembic migrations
src/openapi.json      # committed API contract (FR-13)
```

## Run locally

From the repository root, Python 3.11 or newer:

```bash
python -m venv .venv
.venv\Scripts\activate          # Linux and macOS: source .venv/bin/activate
pip install -r requirements-dev.txt
cd src
alembic upgrade head            # creates medrisk.db (SQLite) in the repository root
uvicorn app.main:create_app --factory --reload
```

API: http://127.0.0.1:8000 · interactive documentation: http://127.0.0.1:8000/docs

Configuration comes from `.env` in the repository root, see `.env.example`. Without a file the
server uses SQLite and a temporary JWT secret.

## Endpoints

| Endpoint | Access |
|---|---|
| `GET /health` | public |
| `GET /api/v1/models/current` | public |
| `POST /api/v1/auth/register`, `POST /api/v1/auth/login` | public |
| `GET /api/v1/auth/me`, `DELETE /api/v1/account` | token |
| `POST /api/v1/assessments` | guest or token; stored only with a token |
| `GET /api/v1/assessments`, `GET` and `DELETE /api/v1/assessments/{id}` | token |

After changing a schema or a route, run `python -m app.export_openapi` in `src/` and commit the
result. After changing a table, run `alembic revision --autogenerate -m "..."`.

## Not implemented yet

Administration endpoints (FR-08, DIP-33) and rate limiting of the sign-in.
