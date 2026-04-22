"""CRUD сохранённых товаров — хранение в products.json по пользователю."""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional


PRODUCTS_FILE = Path(__file__).resolve().parent.parent.parent / "products.json"


def _load() -> dict:
    if not PRODUCTS_FILE.exists():
        return {}
    try:
        return json.loads(PRODUCTS_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}


def _save(data: dict) -> None:
    PRODUCTS_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def list_products(email: str) -> List[dict]:
    return _load().get(email, [])


def get_product(email: str, pid: str) -> Optional[dict]:
    for p in list_products(email):
        if p["id"] == pid:
            return p
    return None


def create_product(email: str, data: dict) -> dict:
    all_data = _load()
    items = all_data.setdefault(email, [])
    p = dict(data)
    p["id"] = str(uuid.uuid4())
    p["created_at"] = datetime.now(timezone.utc).isoformat()
    items.append(p)
    _save(all_data)
    return p


def update_product(email: str, pid: str, data: dict) -> Optional[dict]:
    all_data = _load()
    items = all_data.get(email, [])
    for i, p in enumerate(items):
        if p["id"] == pid:
            updated = dict(p)
            updated.update(data)
            updated["id"] = pid  # id менять нельзя
            items[i] = updated
            all_data[email] = items
            _save(all_data)
            return updated
    return None


def delete_product(email: str, pid: str) -> bool:
    all_data = _load()
    items = all_data.get(email, [])
    new_items = [p for p in items if p["id"] != pid]
    if len(new_items) == len(items):
        return False
    all_data[email] = new_items
    _save(all_data)
    return True
