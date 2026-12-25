# DevVisual API

Stores the scenarios that learners choose to share. The web app works without it.

| Route                               | Purpose                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `POST /api/v1/shared-scenarios`     | Store `lab`, `source` (64 KiB), up to 20 `commands` and `expires_in_days` (1, 7 or 30). Returns a random 128-bit ID |
| `GET /api/v1/shared-scenarios/{id}` | Read a scenario. Missing and expired links both answer 404                                                          |
| `GET /api/v1/health`                | The process answers                                                                                                 |
| `GET /api/v1/health/ready`          | The database answers and the migration ran. 503 otherwise                                                           |

Limits per client address: 20 links per hour and 120 reads per minute. All clients together: 1,000 links per hour. Expired rows are deleted when someone creates a link.

## Configuration

| Variable                    | Meaning                                                                                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEVVISUAL_DATABASE_URL`    | `postgresql+psycopg://user:password@host/name`, or `memory://` for development. Without it, sharing answers 503                               |
| `DEVVISUAL_ALLOWED_ORIGINS` | Web origins allowed by CORS, separated by commas                                                                                              |
| `DEVVISUAL_CLIENT_KEY`      | Secret that hides client addresses in the counter table. Set it when more than one process runs, so that they share limits                    |
| `FORWARDED_ALLOW_IPS`       | Read by uvicorn. Proxies whose `X-Forwarded-For` is trusted. A wrong value lets clients avoid the limits, or puts all of them under one limit |

## Commands

From the repository root:

```bash
uv sync --project apps/api --locked
uv run --project apps/api python -m devvisual_api.migrate
uv run --project apps/api uvicorn --factory devvisual_api.main:run_app --no-access-log --port 19000
```

Keep `--no-access-log`. The uvicorn access log contains share IDs. The application writes its own log with route templates.

The storage tests also run against PostgreSQL when `DEVVISUAL_TEST_DATABASE_URL` points to a disposable database. They create a schema for the run and drop only that schema.

To change the schema, add a file in `src/devvisual_api/migrations/versions` and update the tables in `store.py`.
