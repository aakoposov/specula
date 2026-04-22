"""Роуты CRUD для сохранённых товаров пользователя."""
from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..services import products_service
from .auth import get_current_email


router = APIRouter()


class ProductIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    marketplace: str = "wildberries"
    category: Optional[str] = None
    cost_self_cost: float = 0
    price_per_unit: float = 0
    discount_percent: float = 0
    spp_percent: float = 0
    warehouse: Optional[str] = None
    width: Optional[float] = None
    height: Optional[float] = None
    length: Optional[float] = None
    monthly_storage_cost: Optional[float] = None
    delivery_cost: Optional[float] = None
    ad_cost: float = 0
    additional_cost: float = 0
    tax_system: str = "УСН 1%"
    scheme: str = "FBO"


class ProductOut(ProductIn):
    id: str
    created_at: str


@router.get("", response_model=List[ProductOut])
async def list_all(email: str = Depends(get_current_email)):
    return products_service.list_products(email)


@router.post("", response_model=ProductOut)
async def create(body: ProductIn, email: str = Depends(get_current_email)):
    return products_service.create_product(email, body.model_dump())


@router.get("/{pid}", response_model=ProductOut)
async def get_one(pid: str, email: str = Depends(get_current_email)):
    p = products_service.get_product(email, pid)
    if not p:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return p


@router.put("/{pid}", response_model=ProductOut)
async def update(pid: str, body: ProductIn, email: str = Depends(get_current_email)):
    result = products_service.update_product(email, pid, body.model_dump())
    if not result:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return result


@router.delete("/{pid}")
async def delete(pid: str, email: str = Depends(get_current_email)):
    if not products_service.delete_product(email, pid):
        raise HTTPException(status_code=404, detail="Товар не найден")
    return {"ok": True}
