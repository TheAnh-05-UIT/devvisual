from fastapi.testclient import TestClient

from devvisual_api.main import app


def test_health_reports_service_status() -> None:
    response = TestClient(app).get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_api_surface_matches_the_documented_contract() -> None:
    with TestClient(app) as client:
        schema = client.get("/openapi.json")

        assert schema.status_code == 200
        assert set(schema.json()["paths"]) == {
            "/api/v1/health",
            "/api/v1/health/ready",
            "/api/v1/shared-scenarios",
            "/api/v1/shared-scenarios/{scenario_id}",
        }
        assert client.post("/api/v1/health").status_code == 405
        assert client.get("/api/v1/missing").status_code == 404
        assert client.get("/docs").status_code == 404
        assert client.get("/redoc").status_code == 404
