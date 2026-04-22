"""Роут экспорта отчётов — генерирует PDF из результата рекомендации."""
from __future__ import annotations

import logging
import traceback
from typing import Optional
from urllib.parse import quote

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

from ..models.schemas import PriceRecommendResponse
from ..services.pdf_report import generate_pdf


logger = logging.getLogger(__name__)
router = APIRouter()


class PdfReportRequest(BaseModel):
    payload: PriceRecommendResponse
    query: str
    category: Optional[str] = None


@router.post("/pdf")
async def report_pdf(body: PdfReportRequest) -> Response:
    """
    Принимает результат рекомендации + исходные параметры,
    возвращает PDF-отчёт готовый к скачиванию.
    """
    try:
        pdf_bytes = generate_pdf(body.payload, body.query, body.category)
    except Exception as exc:
        logger.exception("PDF generation failed: %s", exc)
        tb = traceback.format_exc(limit=5)
        raise HTTPException(
            status_code=500,
            detail=f"Ошибка генерации PDF: {type(exc).__name__}: {exc}\n{tb}",
        )

    # RFC 5987: ASCII-safe имя для старых клиентов + filename*=UTF-8 для современных.
    # HTTP-заголовки должны быть latin-1, поэтому кириллицу в filename= нельзя.
    full_name = f"specula_report_{body.query[:40]}.pdf".replace(" ", "_")
    ascii_fallback = "specula_report.pdf"
    utf8_encoded = quote(full_name, safe="")
    disposition = (
        f'attachment; filename="{ascii_fallback}"; '
        f"filename*=UTF-8''{utf8_encoded}"
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": disposition},
    )
