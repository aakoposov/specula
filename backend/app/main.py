"""Точка входа FastAPI."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routers import auth, competitors, price, products, reports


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
