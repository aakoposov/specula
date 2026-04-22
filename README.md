# Specula

**Веб-платформа для прогнозирования оптимальной цены и анализа цен конкурентов на российских маркетплейсах.**

Выпускная квалификационная работа (проектная ВКР) по направлению «Бизнес-информатика», НИУ ВШЭ — Нижний Новгород, 2026 г.

Платформа помогает селлеру Wildberries и Яндекс.Маркета за 15 секунд собрать актуальные цены конкурентов, рассчитать юнит-экономику с учётом действующих тарифов маркетплейса и получить рекомендацию оптимальной цены на основе трёх взаимодополняющих сигналов: маржи, рыночного спроса и конкуренции.

## Ключевые возможности

Автоматизированный парсинг маркетплейсов через headless Chromium (Playwright) со стелс-техниками и корректной обработкой антибот-защиты. Расчёт полной юнит-экономики: комиссия по категории, логистика по схеме работы (FBO / FBS / DBS / Экспресс), хранение, эквайринг, налог (УСН 1 / 6 / 7 / 15 %, ОСНО 20 %). Дескриптивная аналитика рынка: квартильные сегменты, плотность предложения, индекс конкурентоспособности 1–10. Ridge-регрессия для оценки рыночной цены с метриками R², MAE, RMSE. Интегральная рекомендация с тремя сценариями (Эконом / Средний / Премиум) и экспортом отчёта в PDF. JWT-авторизация, личный кабинет, сохранение товаров, уведомления об изменении цены у конкурентов.

## Архитектура

Трёхслойная модель рекомендации: `ParserManager → AnalyticsService + UnitEconomicsService + MLService → RecommendationService`.

Интегральная функция оценки цены:

```
score(p) = 0.55 · margin_score(p)
         + 0.35 · demand_score(p, p_ml)
         − 0.30 · competition_penalty(p)
```

Подробные UML-диаграммы (Use Case, Class, Sequence, Component, Deployment, State, Activity, ER) лежат в [`diagrams/`](./diagrams) в исходном формате PlantUML — открываются онлайн одним кликом через `diagrams/LINKS.md`.

## Стек технологий

**Backend:** Python 3.11, FastAPI, Playwright + Chromium, scikit-learn (Ridge), numpy, pydantic v2, python-jose (JWT), bcrypt, reportlab (PDF).

**Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 4, shadcn/ui, Radix UI, Recharts, react-router 7, react-hook-form.

## Быстрый старт

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate           # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m playwright install chromium

cp .env.example .env               # при необходимости отредактировать JWT_SECRET
cp users.example.json users.json   # пустое хранилище пользователей

uvicorn app.main:app --reload --port 8000
```

REST API доступен на `http://localhost:8000`, интерактивный Swagger — `http://localhost:8000/docs`.

### Frontend

```bash
pnpm install     # или npm install
pnpm dev         # или npm run dev
```

Фронтенд поднимается на `http://localhost:5173` и проксирует запросы к бэкенду на `:8000`.

## Структура репозитория

```
diplom/
├── backend/                # FastAPI + Playwright + ML
│   ├── app/
│   │   ├── routers/        # /auth, /competitors, /price, /products, /reports
│   │   ├── services/       # analytics, ml_model, recommendation, unit_economics, auth
│   │   ├── parsers/        # base + wildberries + yandex_market (Template Method)
│   │   ├── data/           # wb_tariffs.py — снимок тарифов WB на апрель 2026
│   │   ├── models/         # Pydantic-схемы
│   │   ├── config.py
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
├── src/                    # React SPA
│   ├── app/                # routes, layout
│   ├── pages/              # Landing, Auth, PricePrediction, MyProducts, …
│   ├── components/         # shadcn/ui + доменные компоненты
│   └── lib/                # api-клиент, утилиты
├── diagrams/               # PlantUML-исходники (UML + BPMN)
├── index.html
├── package.json
└── README.md
```

## REST API (основное)

| Метод | Путь | Назначение |
|-------|------|------------|
| `POST` | `/auth/register` | Регистрация пользователя |
| `POST` | `/auth/login` | JWT-токен по логину/паролю |
| `POST` | `/auth/change-password` | Смена пароля |
| `GET`  | `/competitors/search` | Парсинг + агрегированная аналитика |
| `POST` | `/price/recommend` | Интегральная рекомендация цены |
| `POST` | `/price/unit-economics` | Расчёт юнит-экономики без парсинга |
| `GET`  | `/products/` | Список сохранённых товаров |
| `POST` | `/products/save` | Сохранить товар в личный кабинет |
| `POST` | `/reports/pdf` | Генерация PDF-отчёта |

Полная спецификация доступна на `/docs` (Swagger UI) и `/redoc`.

## Замечания по безопасности и этике

Платформа собирает только публично доступные цены и карточки товаров без персональных данных, с низким темпом запросов (имитация поведения пользователя через Playwright). При срабатывании антибот-защиты маркетплейса система корректно прекращает парсинг и возвращает демо-данные, сохраняя скриншот и HTML в `backend/debug/` для последующего анализа. В production-режиме рекомендуется ротация IP-адресов и прокси, а также соблюдение `robots.txt`.

## Лицензия

Код распространяется под лицензией MIT. Тарифы Wildberries и логотипы торговых площадок являются собственностью их правообладателей и используются в проекте исключительно в учебных и демонстрационных целях.

---

<sub>Работа выполнена в НИУ ВШЭ — Нижний Новгород, образовательная программа «Бизнес-информатика», 2026.</sub>
