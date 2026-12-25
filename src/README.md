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
| `POST /api/v1/auth/register/code`, `POST /api/v1/auth/register`, `POST /api/v1/auth/login` | public |
| `POST /api/v1/auth/code`, `POST /api/v1/auth/code/login` | public |
| `GET /api/v1/auth/me`, `DELETE /api/v1/account` | token |
| `GET` and `PUT /api/v1/account/profile` | token |
| `POST /api/v1/assessments` | guest or token; stored only with a token |
| `POST /api/v1/assessments/what-if` | public; stores and logs nothing |
| `GET /api/v1/admin/users`, `POST /api/v1/admin/users/{id}/deactivate` and `/activate` | administrator |
| `GET /api/v1/admin/models` | administrator |
| `GET /api/v1/assessments`, `GET` and `DELETE /api/v1/assessments/{id}` | token |
| `POST /api/v1/assessments/{id}/email` | token, confirmed address |
| `GET` and `POST /api/v1/lab-reports`, `PUT` and `DELETE /api/v1/lab-reports/{id}` | token |
| `POST /api/v1/lab-reports/{id}/opened` | token |
| `GET`, `POST` and `DELETE /api/v1/lab-connection` | token |
| `POST /api/v1/fhir` | key of the laboratory |
| `GET /api/v1/fhir/metadata` | public |
| `GET /api/v1/push/key` | public |
| `GET` and `POST /api/v1/push/subscriptions`, `DELETE /api/v1/push/subscriptions/{id}`, `POST /api/v1/push/subscriptions/{id}/test` | token |

After changing a schema or a route, run `python -m app.export_openapi` in `src/` and commit the
result. After changing a table, run `alembic revision --autogenerate -m "..."`.

## Administration

Register an account on the site, then give it the rights on the server and sign in again:

```bash
docker compose exec api python -m app.set_role name@example.com admin   # in Docker
python -m app.set_role name@example.com admin                           # locally, in src/
```

`user` instead of `admin` takes the rights back. An administrator sees the accounts and the number
of their assessments, never the health data.

## Letters

The server sends one-time codes and results of assessments, in English, Russian or Kazakh.

- **Registration.** An account is created only with the code sent to its address. Before that the
  database holds a keyed hash of the address and of the code, not the address or the password.
  Accounts from before this rule keep working.
- **Sign-in code.** Six digits, valid for 10 minutes, for one use and five tries. It is a second way to sign
  in next to the password, and it confirms that the address belongs to the person. The answer to a
  request is the same for an unknown address. The database holds a keyed hash of the code.
- **Result.** Health data, so it goes only to the address of the account, only when the user asks for
  it, and only after the address was confirmed with a code. The subject names no result.
- At most 5 letters of a kind for one account and 20 from one address of the internet in 15 minutes,
  then the answer is 429.

`docker compose up` starts a test mailbox (Mailpit): every letter appears at http://localhost:8025 and
nothing leaves the computer. For real letters fill in the `SMTP_*` lines of `.env`, see
`.env.example`, and start again. Without Docker and without `SMTP_HOST` the server answers 503,
and a registration needs no code. In Docker an empty `SMTP_HOST=` does the same.

Gmail: turn on 2-step verification, create an app password at
https://myaccount.google.com/apppasswords and use it as `SMTP_PASSWORD`. The normal password of the
mailbox does not work.

Known limit: an account from before the code at the registration can carry somebody else's address.

## Reminders

A user turns on a notification for a device on the page `/app` of the site. Every hour, and at the
start, the server looks for devices whose interval is over and sends the reminder through the push
service of the browser (Google, Mozilla, Microsoft or Apple). The computer with the server needs the
internet for that. `REMINDER_CHECK_MINUTES` changes the hour, 0 turns the reminders off.

- The text names no result, and only the device can decrypt it.
- The server identifies itself with a key derived from `JWT_SECRET`. After a change of the secret
  the reminders have to be turned on again.
- Browsers allow notifications only at an https address or at `localhost`. An iPhone needs the site
  on its Home Screen (iOS 16.4 or later), so there it works only after the site has an https address.
  Set `SITE_URL` to that address: Apple requires a valid contact in every request.

## Test laboratory

It shows how results would come from a real laboratory (FR-31). In Docker it is a site of its own at
http://localhost:8090. It works after `LAB_API_KEY` is set in `.env`, for example with

```bash
python -c "import secrets; print('LAB_API_KEY=' + secrets.token_urlsafe(48))" >> .env
docker compose up -d --build
```

1. In MedRisk: account, "Laboratory", "Agree and connect". The site shows a code. Notifications are
   turned on at `/app`; without them the news still appears on every open page within seconds.
2. In the laboratory: enter the code, choose the sex and an example, send. "Half a year ago" and then
   "Today, worse" also fill the comparison.

Without Docker: start the server with `LAB_API_KEY` set, then `npm run dev:lab` in `frontend/` with
the same variable.

The exchange:

- `POST /api/v1/fhir` takes one HL7 FHIR R4 transaction Bundle: a Patient with the code, a final
  DiagnosticReport with the number of the laboratory, and its Observations with LOINC codes and UCUM
  units. The answer is a transaction-response or an OperationOutcome.
- The 29 tests with their codes and the one accepted unit of each stand in `app/services/fhir.py`. A
  report with another test, another unit or a result such as "< 0.5" is refused as a whole, because
  a result that is left out silently could be the important one.
- A report with a known number or with the same values of the same day is not stored again. A later
  correction by the laboratory is therefore **not** taken over yet.
- A code differs from every other one in at least two digits, so one wrong digit never reaches
  another person.

**A real laboratory or Damumed** needs a contract, a key and a name of its own in `get_laboratory`,
and, for another format, a reader next to `services/fhir.py` that returns an `IncomingReport`.
Storing, notifications and explanations stay as they are. Never ask a user for the password of
another system.

## Protection of the sign-in

Within 15 minutes these numbers of failed sign-ins are allowed, then the answer is 429 with
`Retry-After`: 5 for one account from one address, 50 from one address, 100 for one account from
all addresses. The limits are in `app/services/login_guard.py`. The table `login_attempts` holds
keyed hashes instead of e-mails and addresses.

Behind a proxy the server needs `FORWARDED_ALLOW_IPS`, otherwise all visitors share the address of
the proxy. `docker-compose.yml` sets it, and nginx replaces a forged `X-Forwarded-For`.
