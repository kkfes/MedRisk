# Tests

```
tests/unit/          # data, metrics, risk calculation, configuration
tests/integration/   # REST API with a temporary SQLite database, migrations
tests/smoke_test.py  # walks through a running Docker system
tests/load/          # load test of a running Docker system (NFR-01)
```

From the repository root: `pip install -r requirements-dev.txt`, then `pytest`. GitHub Actions runs
these tests, the frontend checks, the Docker system with PostgreSQL and a search for secrets on
every push (`.github/workflows/ci.yml`).

The load test is started by hand, its command is in `tests/load/locustfile.py`. Results:
[load-test.md](../docs/verification/load-test.md).

Still planned: browser tests of the whole flow.
