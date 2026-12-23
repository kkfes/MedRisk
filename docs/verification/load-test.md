# Load test (NFR-01)

**Date:** 23 December 2026 · **Code:** `a2a8d8d` · **Model:** 0.2.0 · **Result:** PASS

Criterion: 50 users, 5 minutes, 95th percentile at most 500 ms, less than 0.1 % failed requests.

## Setup

- The Docker Compose system of this repository: nginx, one server process, PostgreSQL 15.
- A cloud virtual machine with 4 cores (Intel Xeon, 2.10 GHz) and 15 GB of memory. The load
  generator ran on the same machine.
- Locust 2.48.0 with [locustfile.py](../../tests/load/locustfile.py); the command is in the file.
  A user waits 1 to 3 seconds between two requests.
- The 9 seconds in which the 50 users registered are not part of the measurement.

## Result

7287 requests, 25 per second, none failed.

| Request | Requests | Median, ms | 95 %, ms | Maximum, ms |
|---|---:|---:|---:|---:|
| Assessment of a guest | 3064 | 6 | 14 | 78 |
| Assessment with an account, stored | 1773 | 21 | 36 | 120 |
| History | 1220 | 24 | 49 | 103 |
| Saved report | 1175 | 15 | 29 | 95 |
| Deletion of the account, 50 at once | 50 | 200 | 260 | 266 |
| **All requests** | 7287 | 15 | 35 | 493 |

The remaining 5 requests are registrations that ended after the measurement had started, 337 to
493 ms each. Most of that time is the password hash, which is slow on purpose.

## What the first run found

The first run failed: with 50 deletions at once, deleting an account took 4.4 s at the median and
6.3 s at the 95th percentile, because the server loaded and deleted the records one by one. The
database now deletes them itself. The other requests were as fast as in the table.

## Limits

- The test has to be repeated on the computer that will host the system for the defence.
- It does not show the largest number of users the system can serve.
- Many people registering or signing in at the same moment were not measured.
