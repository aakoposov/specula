"""Pydantic-схемы для запросов и ответов API."""
from typing import List, Literal, Optional, Tuple
from pydantic import BaseModel, Field


Marketplace = Literal["wildberries", "yandex_market"]


# ---------- Competitors ----------

class CompetitorProduct(BaseModel):
    position: int
    marketplace: str
    name: str
    seller: Optional[str] = None
    price: float
    old_price: Optional[float] = None
    discount_percent: Optional[float] = None
    rating: Optional[float] = None
    reviews: Optional[int] = None
    url: Optional[str] = None


class PriceSegment(BaseModel):
    name: str           # "Эконом" / "Средний" / "Премиум"
    min_price: float
    max_price: float
    count: int
    share_percent: float  # % товаров в сегменте


class BasicStats(BaseModel):
    min: float
    max: float
    avg: float
    median: float
    q1: float
    q3: float
    count: int


class CompetitorsResponse(BaseModel):
    query: str
    marketplace: str
    products: List[CompetitorProduct]
    stats: BasicStats
    segments: List[PriceSegment]
    is_demo: bool = False                         # True, если это сгенерированные демо-данные
    demo_reason: Optional[str] = None              # почему отдали демо: "antibot", "parse_error" и т.п.


class CompetitorsRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=200)
    marketplace: Marketplace


# ---------- Price Recommendation ----------

WorkScheme = Literal["FBS", "FBO", "DBS", "Экспресс"]


class UnitEconomics(BaseModel):
    # Общие поля
    cost_self_cost: float = 0          # себестоимость
    price_per_unit: float = 0          # цена без скидки
    discount_percent: float = 0        # скидка продавца %
    spp_percent: float = 0              # СПП %

    # Специфичные по схеме
    warehouse: Optional[str] = None
    width: Optional[float] = None
    height: Optional[float] = None
    length: Optional[float] = None
    monthly_storage_cost: Optional[float] = None
    delivery_cost: Optional[float] = None

    # Общие доп. расходы
    ad_cost: float = 0
    additional_cost: float = 0

    # Налоги
    tax_system: str = "УСН 1%"
    scheme: WorkScheme = "FBO"


class PriceRecommendRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=200)
    marketplace: Marketplace
    category: Optional[str] = None          # категория WB для расчёта комиссии
    economics: UnitEconomics
    # Если передан — используем готовые данные с первого этапа, не парсим заново
    competitors: Optional[CompetitorsResponse] = None


class Scenario(BaseModel):
    name: str                       # "Эконом" / "Средний" / "Премиум"
    price: float
    profit_per_unit: float          # чистая прибыль с единицы
    margin_percent: float           # рентабельность
    break_even_price: float         # точка безубыточности в ₽
    competitors_in_segment: int
    expected_demand: str            # "высокий"/"средний"/"низкий"


class EconomicsBreakdownOut(BaseModel):
    price: float
    price_final: float
    commission_pct: float
    commission_amount: float
    logistics_cost: float
    storage_cost: float
    acquiring_cost: float
    ad_cost: float
    additional_cost: float
    cost_self_cost: float
    profit_before_tax: float
    tax_pct: float
    tax_amount: float
    profit_after_tax: float
    margin_percent: float
    break_even_price: float


class MLMetrics(BaseModel):
    """Метрики качества ML-модели рынка."""
    algorithm: str
    r2: float
    mae: float
    n_train: int
    features: List[str]
    market_prediction: float       # предсказание модели для товара пользователя


class PriceRecommendResponse(BaseModel):
    recommended_price: float
    competitive_range: Tuple[float, float]   # Q1–Q3
    scenarios: List[Scenario]
    competitiveness_index: float              # 1–10
    reasoning: str                             # текстовое объяснение
    breakdown: EconomicsBreakdownOut           # расклад для recommended_price
    ml: Optional[MLMetrics] = None             # если модель обучилась
    competitors: CompetitorsResponse


# ---------- Auth ----------

class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=6, max_length=100)


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    email: str
