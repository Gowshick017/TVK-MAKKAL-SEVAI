from fastapi import APIRouter, Depends, Query
from sqlalchemy import Integer, cast, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.geography import LocalBody, Street, Village, Ward
from app.models.grievance import Category
from app.schemas.portal import (
    CategoryResponse,
    LocalBodyResponse,
    StreetResponse,
    VillageResponse,
    WardResponse,
)

router = APIRouter(prefix="/locations", tags=["locations"])


@router.get("/local-bodies", response_model=list[LocalBodyResponse])
def list_local_bodies(db: Session = Depends(get_db)) -> list[LocalBody]:
    return list(db.scalars(select(LocalBody).order_by(LocalBody.id.asc())).all())


@router.get("/wards", response_model=list[WardResponse])
def list_wards(
    local_body_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Ward]:
    stmt = select(Ward)
    if local_body_id is not None:
        stmt = stmt.where(Ward.local_body_id == local_body_id)
    stmt = stmt.order_by(cast(Ward.ward_number, Integer).asc(), Ward.ward_number.asc())
    return list(db.scalars(stmt).all())


@router.get("/villages", response_model=list[VillageResponse])
def list_villages(
    local_body_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Village]:
    stmt = select(Village)
    if local_body_id is not None:
        stmt = stmt.where(Village.local_body_id == local_body_id)
    stmt = stmt.order_by(Village.name_en.asc())
    return list(db.scalars(stmt).all())


@router.get("/streets", response_model=list[StreetResponse])
def list_streets(
    ward_id: int | None = Query(default=None),
    village_id: int | None = Query(default=None),
    q: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
) -> list[Street]:
    stmt = select(Street)
    if ward_id is not None:
        stmt = stmt.where(Street.ward_id == ward_id)
    if village_id is not None:
        stmt = stmt.where(Street.village_id == village_id)
    if q:
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            Street.name_en.ilike(pattern) | Street.name_ta.ilike(pattern)
        )
    stmt = stmt.order_by(Street.name_en.asc()).limit(100)
    return list(db.scalars(stmt).all())


@router.get("/categories", response_model=list[CategoryResponse])
def list_categories(
    request_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Category]:
    stmt = select(Category).where(Category.is_active.is_(True))
    if request_type in ("need", "complaint"):
        stmt = stmt.where(Category.request_type == request_type)
    stmt = stmt.order_by(Category.id.asc())
    return list(db.scalars(stmt).all())
