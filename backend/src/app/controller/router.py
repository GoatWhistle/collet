from fastapi import APIRouter

from app.controller.dialog.router import router as dialog_router
from app.controller.forecast.router import router as forecast_router
from app.controller.vibration.router import router as vibration_router
from app.controller.health.router import router as health_router
from app.controller.parts.router import router as parts_router
from app.controller.reference.equipment import router as equipment_router
from app.controller.reference.router import router as reference_router
from app.controller.runs.router import router as runs_router

api_router_v1 = APIRouter(prefix="/api/v1")
api_router_v1.include_router(health_router)
api_router_v1.include_router(reference_router)
api_router_v1.include_router(equipment_router)
api_router_v1.include_router(parts_router)
api_router_v1.include_router(forecast_router)
api_router_v1.include_router(vibration_router)
api_router_v1.include_router(runs_router)
api_router_v1.include_router(dialog_router)
