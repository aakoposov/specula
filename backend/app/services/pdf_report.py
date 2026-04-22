"""
Генератор PDF-отчёта по рекомендации оптимальной цены.

Использует reportlab (pure Python, без внешних бинарников).
Шрифт — DejaVu Sans, он идёт в комплекте reportlab и поддерживает кириллицу.
"""
from __future__ import annotations

import io
import logging
import urllib.request
from datetime import datetime
from pathlib import Path
from typing import Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from ..models.schemas import PriceRecommendResponse


logger = logging.getLogger(__name__)


# ── Регистрация кириллического шрифта ──────────────────────────────────
#
# Порядок поиска:
#   1) backend/fonts/DejaVuSans(-Bold).ttf — если уже скачан
#   2) стандартные системные пути macOS/Linux/Windows
#   3) автоматическое скачивание с GitHub в backend/fonts/ (один раз)

FONTS_DIR = Path(__file__).resolve().parent.parent.parent / "fonts"

_SEARCH_PATHS = [
    # macOS
    "/Library/Fonts/DejaVuSans.ttf",
    "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    # Linux
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans.ttf",
    # Windows
    "C:\\Windows\\Fonts\\DejaVuSans.ttf",
    "C:\\Windows\\Fonts\\arialuni.ttf",
]

_SEARCH_PATHS_BOLD = [
    "/Library/Fonts/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
    "C:\\Windows\\Fonts\\DejaVuSans-Bold.ttf",
]

_DEJAVU_URL = (
    "https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf"
)
_DEJAVU_BOLD_URL = (
    "https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans-Bold.ttf"
)


def _download_font(url: str, dest: Path) -> bool:
    try:
        FONTS_DIR.mkdir(exist_ok=True, parents=True)
        logger.info("Downloading font %s -> %s", url, dest)
        urllib.request.urlretrieve(url, str(dest))
        return dest.exists() and dest.stat().st_size > 10000
    except Exception as exc:
        logger.warning("Failed to download font: %s", exc)
        return False


def _find_or_fetch_font(bundle: Path, search_paths: list, fallback_url: str) -> Optional[str]:
    # 1) bundled
    if bundle.exists():
        return str(bundle)
    # 2) system
    for p in search_paths:
        if Path(p).exists():
            return p
    # 3) download
    if _download_font(fallback_url, bundle):
        return str(bundle)
    return None


def _register_fonts() -> str:
    regular_path = _find_or_fetch_font(
        FONTS_DIR / "DejaVuSans.ttf", _SEARCH_PATHS, _DEJAVU_URL,
    )
    bold_path = _find_or_fetch_font(
        FONTS_DIR / "DejaVuSans-Bold.ttf", _SEARCH_PATHS_BOLD, _DEJAVU_BOLD_URL,
    )

    if regular_path:
        try:
            pdfmetrics.registerFont(TTFont("DejaVu", regular_path))
            if bold_path:
                pdfmetrics.registerFont(TTFont("DejaVu-Bold", bold_path))
            else:
                # Нет bold — используем обычный
                pdfmetrics.registerFont(TTFont("DejaVu-Bold", regular_path))
            logger.info("Registered DejaVu font: %s", regular_path)
            return "DejaVu"
        except Exception as exc:
            logger.warning("Failed to register TTF: %s", exc)

    # Совсем fallback — CID-шрифт (кириллица не будет отображаться,
    # но хотя бы PDF соберётся)
    try:
        from reportlab.pdfbase.cidfonts import UnicodeCIDFont
        pdfmetrics.registerFont(UnicodeCIDFont("STSong-Light"))
        logger.warning("Using CID fallback font — Cyrillic may be broken")
        return "STSong-Light"
    except Exception:
        return "Helvetica"


FONT = _register_fonts()
FONT_BOLD = "DejaVu-Bold" if FONT == "DejaVu" else FONT


# ── Стили параграфов ────────────────────────────────────────────────────

def _styles():
    styles = getSampleStyleSheet()
    base = ParagraphStyle(
        "RuBase",
        parent=styles["Normal"],
        fontName=FONT,
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#1e293b"),
    )
    title = ParagraphStyle(
        "RuTitle",
        parent=base,
        fontName=FONT_BOLD,
        fontSize=20,
        leading=26,
        textColor=colors.HexColor("#4f46e5"),
        spaceAfter=6,
    )
    subtitle = ParagraphStyle(
        "RuSubtitle",
        parent=base,
        fontSize=11,
        textColor=colors.HexColor("#64748b"),
        spaceAfter=12,
    )
    h2 = ParagraphStyle(
        "RuH2",
        parent=base,
        fontName=FONT_BOLD,
        fontSize=13,
        leading=18,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=14,
        spaceAfter=6,
    )
    small = ParagraphStyle(
        "RuSmall",
        parent=base,
        fontSize=9,
        textColor=colors.HexColor("#64748b"),
    )
    return {"base": base, "title": title, "subtitle": subtitle, "h2": h2, "small": small}


# ── Построитель отчёта ─────────────────────────────────────────────────

def generate_pdf(
    payload: PriceRecommendResponse,
    query: str,
    category: Optional[str] = None,
) -> bytes:
    """Собирает PDF-отчёт и возвращает байты."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title="Specula — отчёт по оптимальной цене",
    )
    s = _styles()
    story = []

    # ── Заголовок ──
    story.append(Paragraph("Specula — отчёт по оптимальной цене", s["title"]))
    now = datetime.now().strftime("%d.%m.%Y %H:%M")
    meta = f"Товар: <b>{query}</b>"
    if category:
        meta += f" &nbsp;&nbsp;|&nbsp;&nbsp; Категория: <b>{category}</b>"
    meta += f" &nbsp;&nbsp;|&nbsp;&nbsp; Маркетплейс: <b>{payload.competitors.marketplace}</b>"
    meta += f" &nbsp;&nbsp;|&nbsp;&nbsp; Дата отчёта: {now}"
    story.append(Paragraph(meta, s["subtitle"]))

    if payload.competitors.is_demo:
        story.append(Paragraph(
            "⚠ Отчёт построен на демонстрационных данных "
            "(маркетплейс временно заблокировал автоматический парсинг).",
            ParagraphStyle("Demo", parent=s["base"], textColor=colors.HexColor("#b45309"),
                           backColor=colors.HexColor("#fef3c7"), borderPadding=6)
        ))
        story.append(Spacer(1, 8))

    # ── Блок 1: Главная рекомендация ──
    story.append(Paragraph("Рекомендованная оптимальная цена", s["h2"]))
    q1, q3 = payload.competitive_range
    rec_text = (
        f"<b><font size=18>{payload.recommended_price:,.0f} р.</font></b><br/><br/>"
        f"Конкурентный диапазон Q1–Q3: <b>{q1:,.0f} – {q3:,.0f} р.</b><br/>"
        f"Индекс конкурентности: <b>{payload.competitiveness_index}/10</b>"
    ).replace(",", " ")
    story.append(Paragraph(rec_text, s["base"]))
    story.append(Spacer(1, 6))
    story.append(Paragraph(payload.reasoning, s["base"]))

    # ── Блок 2: Статистика рынка ──
    story.append(Paragraph("Статистика рынка", s["h2"]))
    st = payload.competitors.stats
    stats_data = [
        ["Минимум", "Q1", "Медиана", "Среднее", "Q3", "Максимум", "Товаров"],
        [
            f"{st.min:,.0f} р.".replace(",", " "),
            f"{st.q1:,.0f} р.".replace(",", " "),
            f"{st.median:,.0f} р.".replace(",", " "),
            f"{st.avg:,.0f} р.".replace(",", " "),
            f"{st.q3:,.0f} р.".replace(",", " "),
            f"{st.max:,.0f} р.".replace(",", " "),
            str(st.count),
        ],
    ]
    stats_tbl = Table(stats_data, colWidths=[25 * mm] * 7)
    stats_tbl.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), FONT),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#475569")),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e2e8f0")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(stats_tbl)

    # ── Блок 3: Три сценария ──
    story.append(Paragraph("Три ценовых сценария", s["h2"]))
    scen_data = [["Сценарий", "Цена, р.", "Прибыль, р.", "Рентаб., %", "Безубыт., р.", "Конкур.", "Спрос"]]
    for sc in payload.scenarios:
        scen_data.append([
            sc.name,
            f"{sc.price:,.0f}".replace(",", " "),
            f"{sc.profit_per_unit:,.0f}".replace(",", " "),
            f"{sc.margin_percent:.1f}",
            f"{sc.break_even_price:,.0f}".replace(",", " "),
            str(sc.competitors_in_segment),
            sc.expected_demand,
        ])
    scen_tbl = Table(scen_data, colWidths=[26 * mm, 22 * mm, 24 * mm, 22 * mm, 26 * mm, 22 * mm, 22 * mm])
    scen_tbl.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), FONT),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), FONT_BOLD),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e2e8f0")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(scen_tbl)

    # ── Блок 4: Расклад юнит-экономики ──
    bd = payload.breakdown
    story.append(Paragraph("Расклад юнит-экономики для рекомендуемой цены", s["h2"]))
    econ_data = [
        ["Показатель", "Значение"],
        ["Цена продажи (до скидок)", f"{bd.price:,.0f} р.".replace(",", " ")],
        ["Цена для покупателя (после СПП и скидки)", f"{bd.price_final:,.0f} р.".replace(",", " ")],
        ["Себестоимость", f"{bd.cost_self_cost:,.0f} р.".replace(",", " ")],
        [f"Комиссия WB ({bd.commission_pct}%)", f"{bd.commission_amount:,.0f} р.".replace(",", " ")],
        ["Логистика", f"{bd.logistics_cost:,.0f} р.".replace(",", " ")],
        ["Хранение", f"{bd.storage_cost:,.0f} р.".replace(",", " ")],
        [f"Эквайринг ({bd.acquiring_cost / bd.price_final * 100 if bd.price_final else 1.5:.1f}%)",
         f"{bd.acquiring_cost:,.0f} р.".replace(",", " ")],
        ["Реклама", f"{bd.ad_cost:,.0f} р.".replace(",", " ")],
        ["Доп. расходы", f"{bd.additional_cost:,.0f} р.".replace(",", " ")],
        [f"Налог ({bd.tax_pct}%)", f"{bd.tax_amount:,.0f} р.".replace(",", " ")],
        ["Прибыль до налога", f"{bd.profit_before_tax:,.0f} р.".replace(",", " ")],
        ["Чистая прибыль", f"{bd.profit_after_tax:,.0f} р.".replace(",", " ")],
        [f"Рентабельность", f"{bd.margin_percent:.1f} %"],
        ["Точка безубыточности (по цене)", f"{bd.break_even_price:,.0f} р.".replace(",", " ")],
    ]
    econ_tbl = Table(econ_data, colWidths=[100 * mm, 60 * mm])
    econ_tbl.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), FONT),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
        ("FONTNAME", (0, 0), (-1, 0), FONT_BOLD),
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e2e8f0")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        # Выделим итоговую прибыль
        ("BACKGROUND", (0, 12), (-1, 12), colors.HexColor("#dcfce7")),
        ("FONTNAME", (0, 12), (-1, 12), FONT_BOLD),
    ]))
    story.append(econ_tbl)

    # ── Блок 5: ML-модель ──
    if payload.ml:
        story.append(Paragraph("Метрики ML-модели рыночной цены", s["h2"]))
        ml_data = [
            ["Алгоритм", payload.ml.algorithm],
            ["Обучающая выборка", f"{payload.ml.n_train} товаров"],
            ["R² (коэфф. детерминации)", str(payload.ml.r2)],
            ["MAE (средняя ошибка)", f"{payload.ml.mae:,.0f} р.".replace(",", " ")],
            ["Признаки", ", ".join(payload.ml.features)],
            ["Предсказание рыночной цены", f"{payload.ml.market_prediction:,.0f} р.".replace(",", " ")],
        ]
        ml_tbl = Table(ml_data, colWidths=[60 * mm, 100 * mm])
        ml_tbl.setStyle(TableStyle([
            ("FONTNAME", (0, 0), (-1, -1), FONT),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e2e8f0")),
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
            ("FONTNAME", (0, 0), (0, -1), FONT_BOLD),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(ml_tbl)

    # ── Футер ──
    story.append(Spacer(1, 20))
    story.append(Paragraph(
        "Отчёт сгенерирован платформой Specula — Intelligence Platform для селлеров маркетплейсов. "
        "Рекомендации носят справочный характер и основаны на актуальных рыночных данных.",
        s["small"]
    ))

    doc.build(story)
    buf.seek(0)
    return buf.getvalue()
