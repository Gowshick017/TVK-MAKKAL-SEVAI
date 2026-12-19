from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    auth,
    geography,
    health,
    locations,
    reference,
    staff,
    tickets,
    voice,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(locations.router)
api_router.include_router(geography.router)
api_router.include_router(reference.router)
api_router.include_router(tickets.router)
api_router.include_router(voice.router)
api_router.include_router(staff.router)
api_router.include_router(admin.router)
