# Diplom Backend

FastAPI бэкенд для веб-платформы анализа цен маркетплейсов (Wildberries, Яндекс.Маркет).

## Стек

- **FastAPI** — HTTP API
- **Playwright + Chromium** — headless-парсинг маркетплейсов
- **scikit-learn** (Ridge-регрессия) — ML-модель рыночной цены
- **numpy** — квартили, статистика, гистограммы
- **python-jose + passlib[bcrypt]** — JWT-авторизация

## Установка

```bash
cd backend
python3 -m venv venv
source venv/bin/activate           # macOS/Linux
pip install -r requirements.txt
python -m playwright install chromium
```

## Запуск

```bash
source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

API доступен на `http://localhost:8000`, Swagger-документация — `http://localhost:8000/docs`.

## Как поднять всё вместе (бэк + фронт)

В одном терминале:

```bash
cd backend && source venv/bin/activate && uvicorn app.main:app --reload --port 8000
```

В другом:

```bash
cd .. && pnpm dev         # фронт на :5173, проксирует /api на :8000
```

Откройте `http://localhost:5173`.

## Структура

```
app/
  main.py                — точка входа FastAPI, CORS, подключение роутеров, /api/health
  config.py              — настройки через pydantic-settings (JWT, таймауты, макс. товаров = 40)

  routers/
    auth.py              — /api/auth/register, /login, /me
    competitors.py       — /api/competitors/search (POST и GET) — возвращает 40 товаров + статистику
    price.py             — /api/price/recommend — парсинг + калькулятор + ML + оптимизация

  parsers/
    common.py            — утилиты: стелс-скрипт, ручной ввод, парсинг чисел, скролл, попапы
    base.py              — общий каркас: запуск Chromium, поиск, ожидание карточек
    wildberries.py       — селекторы WB (перенесены из исходного Selenium-кода)
    yandex_market.py     — селекторы Я.Маркета + приём cookie-баннера
    manager.py           — диспетчер по имени маркетплейса

  services/
    auth_service.py      — bcrypt-хеши, JWT HS256, хранилище в users.json
    analytics.py         — базовая статистика, квартили, сегментация, density-scoring, индекс конкурентности
    unit_economics.py    — детерминированный калькулятор прибыли по тарифам WB
    ml_model.py          — обучение Ridge-регрессии на спарсенных конкурентах (R², MAE)
    recommendation.py    — объединение трёх слоёв, оптимизация цены на [Q1,Q3]

  data/
    wb_tariffs.py        — актуальный снимок тарифов WB: комиссии по категориям, логистика по складам, хранение, налоги

  models/
    schemas.py           — все Pydantic-схемы (запросы и ответы)

tests/
  test_recommendation_smoke.py — дымовой тест рекомендации на синтетических данных
```

## Переменные окружения

Создайте `.env` в папке `backend/`:

```
JWT_SECRET=change-me-in-production
FRONTEND_ORIGIN=http://localhost:5173
```

## Как устроена рекомендация цены

Три слоя, собранные в `services/recommendation.py`:

1. **Детерминированный калькулятор юнит-экономики** (`unit_economics.py`):
   для любой цены считает полный расклад (комиссия WB, логистика, хранение,
   эквайринг, налог, реклама) и выдаёт чистую прибыль. Использует снимок
   тарифов WB (`data/wb_tariffs.py`).

2. **Дескриптивный анализ рынка** (`analytics.py`):
   40 товаров → квартили Q1/Q3 → три ценовых сегмента (эконом/средний/премиум)
   → density-scoring → индекс конкурентности 1–10.

3. **ML-регрессия** (`ml_model.py`):
   Ridge-регрессия обучается за миллисекунды на 40 конкурентах.
   Признаки: `rating`, `log(reviews+1)`, `has_discount`, `discount_pct`.
   Выдаёт предсказанную рыночную цену и метрики R²/MAE.

**Финал**: перебор 50 цен на отрезке [Q1, Q3]. Для каждой —
`score = 0.55·margin − 0.30·competition + 0.35·demand_gauss(ml_target)`.
Оптимальная цена — argmax.

## Обновление тарифов WB

Файл `app/data/wb_tariffs.py` — статический снимок на дату диплома.
При изменении тарифов WB (раз в 1–2 месяца) перезапишите словари:
`CATEGORY_COMMISSION`, `WAREHOUSE_MULTIPLIER`, `SCHEME_LOGISTICS_BASE`,
`STORAGE_RATE_PER_LITER_PER_DAY`, `TAX_RATES`.

## Тесты

```bash
cd backend
source venv/bin/activate
python tests/test_recommendation_smoke.py
```

Тест генерирует 40 фейковых конкурентов, прогоняет весь pipeline и
печатает рекомендацию, расклад, ML-метрики и три сценария.
