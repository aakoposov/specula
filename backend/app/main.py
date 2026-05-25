"""Точка входа FastAPI."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routers import alerts, auth, competitors, price, products, reports
from .services import monitor


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Backend для веб-платформы анализа цен Wildberries и Яндекс.Маркета",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok", "app": settings.app_name}


app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(competitors.router, prefix="/api/competitors", tags=["competitors"])
app.include_router(price.router, prefix="/api/price", tags=["price"])
app.include_router(products.router, prefix="/api/products", tags=["products"])
app.include_router(reports.router, prefix="/api/reports", tags=["reports"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["alerts"])


@app.on_event("startup")
async def _on_startup() -> None:
    """Запуск фонового монитора, если он включён настройками."""
    monitor.start_background_monitor()


@app.on_event("shutdown")
async def _on_shutdown() -> None:
    """Корректная остановка фоновой задачи мониторинга."""
    await monitor.stop_background_monitor()
