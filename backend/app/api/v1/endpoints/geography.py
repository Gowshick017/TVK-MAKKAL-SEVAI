from datetime import datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import Integer, cast, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.geography import DataSource, LocalBody, Street, Village, Ward
from app.schemas.portal import LocalBodyResponse, StreetResponse, VillageResponse, WardResponse

router = APIRouter(prefix="/geography", tags=["geography"])


class DataSourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    source_url: str
    license_name: str
    license_url: str | None = None
    attribution_text: str | None = None
    last_verified_at: datetime | None = None


@router.get("/local-bodies", response_model=list[LocalBodyResponse])
def get_local_bodies(db: Session = Depends(get_db)) -> list[LocalBody]:
    return list(db.scalars(select(LocalBody).order_by(LocalBody.id.asc())).all())


@router.get("/wards", response_model=list[WardResponse])
def get_wards(
    local_body_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Ward]:
    stmt = select(Ward)
    if local_body_id is not None:
        stmt = stmt.where(Ward.local_body_id == local_body_id)
    stmt = stmt.order_by(cast(Ward.ward_number, Integer).asc(), Ward.ward_number.asc())
    return list(db.scalars(stmt).all())


@router.get("/villages", response_model=list[VillageResponse])
def get_villages(
    local_body_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Village]:
    stmt = select(Village)
    if local_body_id is not None:
        stmt = stmt.where(Village.local_body_id == local_body_id)
    stmt = stmt.order_by(Village.name_en.asc())
    return list(db.scalars(stmt).all())


@router.get("/streets", response_model=list[StreetResponse])
def get_streets(
    ward_id: int | None = Query(default=None),
    village_id: int | None = Query(default=None),
    q: str | None = Query(default=None, max_length=100),
    include_unverified: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> list[Street]:
    stmt = select(Street)
    if ward_id is not None:
        stmt = stmt.where(Street.ward_id == ward_id)
    elif village_id is not None:
        stmt = stmt.where(Street.village_id == village_id)
    elif not include_unverified:
        stmt = stmt.where(Street.is_verified.is_(True))

    if q:
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            Street.name_en.ilike(pattern) | Street.name_ta.ilike(pattern)
        )
    stmt = stmt.order_by(Street.name_en.asc()).limit(250)
    return list(db.scalars(stmt).all())


@router.get("/sources", response_model=list[DataSourceResponse])
def get_data_sources(db: Session = Depends(get_db)) -> list[DataSource]:
    return list(db.scalars(select(DataSource).order_by(DataSource.id.asc())).all())
