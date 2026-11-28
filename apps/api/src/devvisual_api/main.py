from fastapi import APIRouter, FastAPI
from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


health_router = APIRouter(prefix="/api/v1", tags=["health"])


@health_router.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    return HealthResponse(status="ok")


def create_app() -> FastAPI:
    application = FastAPI(
        title="DevVisual API",
        description="Platform services for the DevVisual learning environment.",
        version="0.1.0",
        docs_url=None,
        redoc_url=None,
    )
    application.include_router(health_router)
    return application


app = create_app()
