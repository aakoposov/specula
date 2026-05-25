import {
  BookOpen,
  Users,
  TrendingUp,
  Sparkles,
  Target,
  ShieldCheck,
  MessageCircle,
  Mail,
  Clock,
  BarChart3,
  Lightbulb,
} from "lucide-react";

export function HelpSupport() {
  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-6 max-w-5xl mx-auto">
      {/* Шапка */}
      <div
        className="rounded-2xl p-5 md:p-8 bg-gradient-to-br from-indigo-600 to-purple-600 text-white"
        style={{ boxShadow: "0 10px 40px rgba(99,102,241,0.25)" }}
      >
        <div className="flex items-start gap-3 md:gap-4">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-6 h-6 md:w-7 md:h-7" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl md:text-2xl font-bold mb-1 md:mb-2">Помощь и поддержка</h2>
            <p className="text-white/85 text-sm md:text-base leading-relaxed">
              Specula — аналитическая платформа для продавцов маркетплейсов
              Wildberries и Яндекс Маркет. Помогает оценивать конкурентов в
              реальном времени и подбирать оптимальную цену с учётом юнит-экономики
              и машинного обучения.
            </p>
          </div>
        </div>
      </div>

      {/* Кому полезна */}
      <div
        className="rounded-2xl p-4 md:p-6 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-semibold text-slate-800">Кому и чем полезна платформа</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          <div className="p-4 rounded-xl border border-slate-200">
            <h4 className="font-semibold text-slate-800 mb-2">Начинающим селлерам</h4>
            <p className="text-sm text-slate-600 leading-relaxed">
              Помогаем понять, какая цена реалистична для выхода на рынок и в
              каком сегменте (эконом/средний/премиум) стоит стартовать. Снижает
              риск выйти с заведомо убыточным товаром.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200">
            <h4 className="font-semibold text-slate-800 mb-2">Действующим продавцам WB/ЯМ</h4>
            <p className="text-sm text-slate-600 leading-relaxed">
              Позволяет в один клик сравнить ваши цены с рынком, оценить
              плотность конкуренции по нише и найти ценовую «дыру», где спрос
              есть, а конкурентов мало.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200">
            <h4 className="font-semibold text-slate-800 mb-2">Менеджерам по ценообразованию</h4>
            <p className="text-sm text-slate-600 leading-relaxed">
              Автоматизирует ручной мониторинг конкурентов. То, что обычно
              занимает час в Excel, платформа делает за 30 секунд — с готовой
              статистикой, сегментацией и тремя сценариями.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200">
            <h4 className="font-semibold text-slate-800 mb-2">Аналитикам e-commerce</h4>
            <p className="text-sm text-slate-600 leading-relaxed">
              Даёт структурированные данные (медиана, квартили, индекс
              конкурентности, метрики ML-модели R² / MAE), которые можно
              использовать в отчётах и презентациях.
            </p>
          </div>
        </div>
      </div>

      {/* Инструкция */}
      <div
        className="rounded-2xl p-4 md:p-6 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex items-center gap-2 mb-5">
          <Sparkles className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-semibold text-slate-800">Инструкция по использованию</h3>
        </div>

        {/* Шаг 1 */}
        <div className="flex gap-3 md:gap-4 mb-6">
          <div className="flex-shrink-0 w-9 h-9 md:w-10 md:h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center">
            1
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <h4 className="font-semibold text-slate-800">Анализ конкурентов</h4>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-2">
              Откройте вкладку{" "}
              <span className="font-medium text-slate-800">«Анализ конкурентов»</span>
              , введите название товара (например, «iPhone 14 128GB»), выберите
              маркетплейс (Wildberries или Яндекс Маркет) и нажмите «Начать анализ».
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Платформа откроет сайт маркетплейса в фоновом режиме, спарсит до
              40 карточек товаров и покажет: минимальную, максимальную, среднюю
              и медианную цены; разбивку по трём сегментам (эконом / средний /
              премиум); таблицу всех конкурентов с рейтингом, отзывами и скидками;
              гистограмму распределения цен. Занимает 15–30 секунд.
            </p>
          </div>
        </div>

        {/* Шаг 2 */}
        <div className="flex gap-3 md:gap-4 mb-6">
          <div className="flex-shrink-0 w-9 h-9 md:w-10 md:h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center">
            2
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              <h4 className="font-semibold text-slate-800">Прогнозирование оптимальной цены</h4>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-2">
              Откройте вкладку{" "}
              <span className="font-medium text-slate-800">«Прогнозирование оптимальной цены»</span>
              , введите название товара и маркетплейс, нажмите «Поиск товара по
              категориям» и выберите категорию WB (от неё зависит % комиссии).
            </p>
            <p className="text-sm text-slate-600 leading-relaxed mb-2">
              Дальше заполните юнит-экономику: схему работы (FBS / FBO / DBS /
              Экспресс), склад отгрузки, себестоимость, цену, скидку продавца и
              СПП, габариты упаковки для FBO или стоимость хранения и доставки
              для других схем, расходы на рекламу и дополнительные расходы,
              систему налогообложения.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Нажмите{" "}
              <span className="font-medium text-slate-800">«Рассчитать оптимальную цену»</span>
              . Платформа спарсит конкурентов, обучит ML-модель на живых данных и
              выдаст: рекомендованную цену, диапазон Q1–Q3, три сценария (эконом
              / средний / премиум) с реальной прибылью и рентабельностью, индекс
              конкурентности 1–10 и развёрнутое объяснение.
            </p>
          </div>
        </div>

        {/* Шаг 3 */}
        <div className="flex gap-3 md:gap-4">
          <div className="flex-shrink-0 w-9 h-9 md:w-10 md:h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center">
            3
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <h4 className="font-semibold text-slate-800">Новости рынка</h4>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              На вкладке{" "}
              <span className="font-medium text-slate-800">«Уведомления и новости»</span>{" "}
              собраны свежие публикации о маркетплейсах, e-commerce и трендах
              ценообразования. Помогает держать руку на пульсе рынка, на котором
              вы продаёте.
            </p>
          </div>
        </div>
      </div>

      {/* Как это устроено под капотом */}
      <div
        className="rounded-2xl p-4 md:p-6 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="w-5 h-5 text-amber-500" />
          <h3 className="text-lg font-semibold text-slate-800">Как работает алгоритм оптимальной цены</h3>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed mb-3">
          Система объединяет три слоя, чтобы рекомендация была экономически
          обоснованной, а не просто «средней по рынку».
        </p>
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Слой 1</div>
            <div className="font-medium text-slate-800 mb-1">Калькулятор юнит-экономики</div>
            <p className="text-sm text-slate-600">
              Детерминированно считает прибыль для любой цены по актуальным
              тарифам Wildberries: комиссия по категории, логистика по габаритам
              и складу, хранение, эквайринг, налог.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Слой 2</div>
            <div className="font-medium text-slate-800 mb-1">Анализ рынка</div>
            <p className="text-sm text-slate-600">
              40 спарсенных товаров → квартили Q1/Q3 → три ценовых сегмента →
              индекс конкурентности по плотности ниши и активности конкурентов.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Слой 3</div>
            <div className="font-medium text-slate-800 mb-1">Машинное обучение (Ridge-регрессия)</div>
            <p className="text-sm text-slate-600">
              Модель обучается прямо в момент запроса на живых данных рынка.
              Признаки: рейтинг, число отзывов, наличие и размер скидки. Выдаёт
              предсказанную рыночную цену для товара с вашими характеристиками.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
            <div className="text-xs uppercase tracking-wide text-indigo-600 mb-1">Финал</div>
            <div className="font-medium text-indigo-900 mb-1">Многокритериальная оптимизация</div>
            <p className="text-sm text-indigo-800">
              Перебираем 50 цен в диапазоне Q1–Q3 и выбираем ту, где
              комбинированный score (маржа + близость к предсказанию ML −
              штраф за скученность конкурентов) максимален.
            </p>
          </div>
        </div>
      </div>

      {/* Что мы делаем с данными */}
      <div
        className="rounded-2xl p-4 md:p-6 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <h3 className="text-lg font-semibold text-slate-800">Конфиденциальность и данные</h3>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Все расчёты выполняются локально на бэкенде вашего приложения. Введённые
          цифры юнит-экономики (себестоимость, цена, габариты) не сохраняются —
          обрабатываются в момент запроса и уходят в ответ. В хранилище лежат
          только email и bcrypt-хеш пароля для авторизации.
        </p>
      </div>

      {/* Контакты / FAQ */}
      <div
        className="rounded-2xl p-4 md:p-6 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex items-center gap-2 mb-4">
          <MessageCircle className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-semibold text-slate-800">Связаться с поддержкой</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          <div className="flex items-start gap-3 p-4 rounded-xl border border-slate-200">
            <Mail className="w-5 h-5 text-indigo-600 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-slate-800 text-sm mb-1">Email</div>
              <div className="text-sm text-slate-600">support@specula.ru</div>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl border border-slate-200">
            <Clock className="w-5 h-5 text-indigo-600 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-slate-800 text-sm mb-1">Время работы</div>
              <div className="text-sm text-slate-600">
                Пн–Пт, 10:00–19:00 (МСК)
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
