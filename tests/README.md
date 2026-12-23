# Tests

```
tests/unit/          # data, metrics, risk calculation, configuration
tests/integration/   # REST API with a temporary SQLite database, migrations
tests/smoke_test.py  # walks through a running Docker system
```

From the repository root: `pip install -r requirements-dev.txt`, then `pytest`. GitHub Actions runs
these tests, the frontend checks, the Docker system with PostgreSQL and a search for secrets on
every push (`.github/workflows/ci.yml`).

Still planned: browser tests of the whole flow and the load test (NFR-01).
