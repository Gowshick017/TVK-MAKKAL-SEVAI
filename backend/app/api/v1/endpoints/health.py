from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import get_db
from app.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)) -> HealthResponse | JSONResponse:
    """Verify API readiness and database connectivity."""
    settings = get_settings()
    try:
        db.execute(text("SELECT 1"))
        return HealthResponse(
            status="ok",
            app_name=settings.APP_NAME,
            environment=settings.APP_ENV,
            database="connected",
        )
    except Exception:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=HealthResponse(
                status="degraded",
                app_name=settings.APP_NAME,
                environment=settings.APP_ENV,
                database="disconnected",
            ).model_dump(),
        )
