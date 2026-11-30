# DevVisual API

## Requirements

- Python 3.14.10 for local and CI verification
- uv 0.13.10

## Setup

From the repository root, sync the locked API environment:

```powershell
uv sync --project apps/api --locked
```

Run the development server on loopback:

```powershell
uv run --project apps/api uvicorn devvisual_api.main:app --reload --host 127.0.0.1 --port 19000
```

The health endpoint is `GET http://127.0.0.1:19000/api/v1/health`. It returns only the service status. Compose publishes the same loopback host port and forwards it to the API container on port 8000. Start only one API on the selected host port.

`GET /openapi.json` publishes the health route schema. The interactive Swagger and ReDoc pages are disabled.

Run checks:

```powershell
uv run --project apps/api pytest
uv run --project apps/api ruff check .
uv run --project apps/api ruff format --check .
```
