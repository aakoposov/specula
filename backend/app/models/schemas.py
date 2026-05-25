"""Pydantic-схемы для запросов и ответов API."""
from typing import List, Literal, Optional, Tuple
from pydantic import BaseModel, Field


Marketplace = Literal["wildberries", "yandex_market"]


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
    name: str
    min_price: float
    max_price: float
    count: int
    share_percent: float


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
    is_demo: bool = False
    demo_reason: Optional[str] = None


class CompetitorsRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=200)
    marketplace: Marketplace


WorkScheme = Literal["FBS", "FBO", "DBS", "Экспресс"]


class UnitEconomics(BaseModel):
    # Общие поля
    cost_self_cost: float = 0
    price_per_unit: float = 0
    discount_percent: float = 0
    spp_percent: float = 0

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
    category: Optional[str] = None
    economics: UnitEconomics
    competitors: Optional[CompetitorsResponse] = None


class Scenario(BaseModel):
    name: str
    price: float
    profit_per_unit: float
    margin_percent: float
    break_even_price: float
    competitors_in_segment: int
    expected_demand: str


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
    market_prediction: float


class PriceRecommendResponse(BaseModel):
    recommended_price: float
    competitive_range: Tuple[float, float]
    scenarios: List[Scenario]
    competitiveness_index: float
    reasoning: str
    breakdown: EconomicsBreakdownOut
    ml: Optional[MLMetrics] = None
    competitors: CompetitorsResponse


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


AlertSeverity = Literal["info", "warning", "critical"]
AlertType = Literal[
    "price_drop",          #
    "price_rise",
    "our_below_q1",
    "our_above_q3",
    "new_competitor",
    "monitor_error",
    "test",
]


class AlertItem(BaseModel):
    """Одно событие в ленте алертов."""
    id: str
    type: AlertType
    severity: AlertSeverity = "info"
    title: str
    body: str
    created_at: str
    product_id: Optional[str] = None
    product_name: Optional[str] = None
    payload: Optional[dict] = None
    is_read: bool = False
    email_sent: bool = False


class AlertFeedResponse(BaseModel):
    items: List[AlertItem]
    total: int
    unread: int


class AlertRules(BaseModel):
    """Пользовательские правила формирования алертов."""
    email_enabled: bool = True
    in_app_enabled: bool = True

    price_change_pct: float = Field(5.0, ge=0.5, le=50.0)


    cooldown_minutes: int = Field(120, ge=5, le=24 * 60)

    enabled_types: List[AlertType] = Field(
        default_factory=lambda: [
            "price_drop", "price_rise", "our_below_q1",
            "our_above_q3", "new_competitor", "monitor_error",
        ]
    )


class FireEventRequest(BaseModel):
    type: AlertType
    severity: AlertSeverity = "info"
    title: str = Field(..., min_length=1, max_length=200)
    body: str = Field(..., min_length=1, max_length=2000)
    product_id: Optional[str] = None
    payload: Optional[dict] = None


class TestEmailRequest(BaseModel):
    subject: Optional[str] = Field(None, max_length=200)
    body: Optional[str] = Field(None, max_length=2000)
