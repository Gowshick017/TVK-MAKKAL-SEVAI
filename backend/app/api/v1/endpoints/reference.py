from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.grievance import Category, RequestType
from app.schemas.portal import CategoryResponse, SubTypeSchema

router = APIRouter(prefix="/reference", tags=["reference"])


@router.get("/need-categories", response_model=list[CategoryResponse])
def get_need_categories(db: Session = Depends(get_db)) -> list[Category]:
    return list(
        db.scalars(
            select(Category)
            .where(Category.is_active.is_(True), Category.request_type == RequestType.NEED.value)
            .order_by(Category.id.asc())
        ).all()
    )


@router.get("/need-types", response_model=list[SubTypeSchema])
def get_need_types(
    category_id: int = Query(...),
    db: Session = Depends(get_db),
) -> list[SubTypeSchema]:
    cat = db.get(Category, category_id)
    if cat is None or not cat.is_active:
        return []
    return [SubTypeSchema(**item) for item in (cat.sub_types or [])]


@router.get("/grievances", response_model=list[CategoryResponse])
def get_grievances(db: Session = Depends(get_db)) -> list[Category]:
    return list(
        db.scalars(
            select(Category)
            .where(
                Category.is_active.is_(True),
                Category.request_type == RequestType.COMPLAINT.value,
            )
            .order_by(Category.id.asc())
        ).all()
    )


@router.get("/complaint-categories", response_model=list[SubTypeSchema])
def get_complaint_categories(
    grievance_id: int = Query(...),
    db: Session = Depends(get_db),
) -> list[SubTypeSchema]:
    cat = db.get(Category, grievance_id)
    if cat is None or not cat.is_active:
        return []
    return [SubTypeSchema(**item) for item in (cat.sub_types or [])]
