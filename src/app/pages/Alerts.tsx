import { useState } from "react";
import { Search, TrendingUp, Building2, Users, Shield, ChevronRight, Calendar, Clock, ChevronDown, ChevronUp } from "lucide-react";

const newsArticles = [
  {
    id: 1,
    category: "Бизнес",
    date: "09 апреля, 17:25",
    title: "Татьяна Ким ответила на сообщения об альянсе ВТБ и Wildberries",
    excerpt: "Глава компании RWB прокомментировала информацию о возможном стратегическом партнёрстве крупнейшего банка и маркетплейса",
    fullText: "Глава компании RWB Татьяна Ким дала официальный комментарий относительно появившихся в СМИ сообщений о возможном альянсе между банком ВТБ и маркетплейсом Wildberries. По её словам, стороны действительно ведут переговоры о стратегическом сотрудничестве, однако окончательное решение ещё не принято.\n\nВ рамках потенциального партнёрства рассматриваются различные направления взаимодействия, включая развитие финансовых сервисов для продавцов и покупателей на платформе Wildberries, а также интеграцию банковских продуктов в экосистему маркетплейса.\n\n«Мы изучаем возможности взаимовыгодного сотрудничества, которое может принести пользу как нашим партнёрам-продавцам, так и конечным потребителям», — отметила Татьяна Ким.\n\nАналитики рынка отмечают, что подобный альянс может значительно усилить позиции обеих компаний в условиях растущей конкуренции на российском рынке e-commerce и финтех-услуг.",
    image: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=1200&q=80",
    tag: "Главное",
  },
  {
    id: 2,
    category: "Финансы",
    date: "09 апреля, 10:35",
    title: "RWB заявила о несоответствии действительности альянса с ВТБ",
    excerpt: "Официальный представитель компании опроверг ранее появившуюся информацию о переговорах",
    fullText: "Пресс-служба компании RWB выступила с официальным заявлением, в котором опровергла некоторые детали, появившиеся в СМИ относительно переговоров с банком ВТБ.\n\nПо словам представителя компании, часть информации, опубликованной в ряде изданий, не соответствует действительности и содержит неточности. В частности, речь идёт о сроках заключения соглашения и конкретных условиях партнёрства.\n\nМы не можем подтвердить информацию о подписании соглашения в ближайшие недели, так как переговорный процесс находится на ранней стадии, уточнили в пресс-службе RWB.\n\nКомпания также подчеркнула, что будет своевременно информировать общественность и партнёров о любых значимых договорённостях.",
    image: null,
    tag: null,
  },
  {
    id: 3,
    category: "Общество",
    date: "13 апреля, 14:24",
    title: "Сбербанк и Wildberries предупредили о сложностях с доступом к приложениям",
    excerpt: "Пользователи могут столкнуться с временными трудностями при входе в мобильные приложения из-за технических работ",
    fullText: "Сбербанк и маркетплейс Wildberries одновременно предупредили своих клиентов о возможных технических сбоях в работе мобильных приложений. По информации компаний, трудности связаны с плановым обновлением систем безопасности.\n\nВ Сбербанке сообщили, что технические работы будут проводиться в ночное время и затронут лишь небольшую часть пользователей. При этом все операции, начатые до начала обслуживания, будут завершены в штатном режиме.\n\nWildberries также заявил о краткосрочных технических работах, которые могут повлиять на скорость загрузки приложения и обработку заказов. Пользователям рекомендовано планировать покупки с учётом возможных задержек.\n\nОбе компании подчеркнули, что безопасность данных клиентов остаётся главным приоритетом, и обновления направлены на усиление защиты персональной информации.",
    image: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=1200&q=80",
    tag: null,
  },
  {
    id: 4,
    category: "Маркетплейсы",
    date: "15 апреля, 09:15",
    title: "Wildberries запускает новую программу лояльности для продавцов",
    excerpt: "Маркетплейс представил обновленные условия для партнеров с повышенными комиссионными",
    fullText: "Маркетплейс Wildberries анонсировал запуск обновлённой программы лояльности для продавцов, которая вступит в силу с 1 мая 2026 года. Новая программа предусматривает дифференцированный подход к комиссионным в зависимости от объёма продаж и рейтинга продавца.\n\nСогласно новым правилам, продавцы с высоким рейтингом и стабильными продажами смогут рассчитывать на сниженные комиссии — от 3% до 8% в зависимости от категории товара. Для новых продавцов и тех, кто не достиг целевых показателей, комиссия останется на прежнем уровне или может быть увеличена до 15%.\n\nКроме того, программа включает бонусную систему для продавцов, которые обеспечивают быструю доставку и высокий уровень обслуживания клиентов. Такие партнёры получат приоритетное размещение в поисковой выдаче и дополнительные маркетинговые инструменты.\n\nПредставители маркетплейса отметили, что нововведения призваны стим��лировать качество обслуживания и повысить общую удовлетворённость покупателей.",
    image: null,
    tag: "Аналитика",
  },
  {
    id: 5,
    category: "E-commerce",
    date: "14 апреля, 16:40",
    title: "Яндекс Маркет увеличил долю на рынке онлайн-торговли",
    excerpt: "По итогам первого квартала 2026 года платформа показала рост на 23% по сравнению с аналогичным периодом прошлого года",
    fullText: "Яндекс Маркет опубликовал результаты работы за первый квартал 2026 года, продемонстрировав значительный рост основных показателей. Объём валовой торговли (GMV) на платформе увеличился на 23% по сравнению с аналогичным периодом прошлого года и достиг 127 млрд рублей.\n\nКоличество активных покупателей выросло на 18% и составило 12,4 млн человек. При этом средний чек увеличился на 8%, что свидетельствует о росте покупательной способности аудитории и расширении ассортимента товаров в премиум-сегменте.\n\nОсобенно успешными оказались категории электроники, товаров для дома и детских товаров. Доля мобильных покупок достигла 78%, что на 5 процентных пунктов выше показателя прошлого года.\n\nГендиректор Яндекс Маркета отметил: «Мы продолжаем инвестировать в улучшение пользовательского опыта, логистику и расширение ассортимента. Наши усилия приносят результаты, и мы видим устойчивый рост лояльности покупателей».\n\nАналитики прогнозируют, что при сохранении текущих темпов роста Яндекс Маркет может увеличить свою долю на рынке российского e-commerce до 15% к концу года.",
    image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&q=80",
    tag: null,
  },
  {
    id: 6,
    category: "Технологии",
    date: "12 апреля, 11:20",
    title: "AI-инструменты для автоматического ценообразования набирают популярность",
    excerpt: "Российские ритейлеры активно внедряют искусственный интеллект для оптимизации цен и увеличения маржинальности",
    fullText: "Российский рынок e-commerce переживает бум внедрения AI-инструментов для автоматизации ценообразования. По данным исследования консалтинговой компании Market Vision, более 40% крупных и средних онлайн-ритейлеров уже используют или планируют внедрить системы динамического ценообразования на базе искусственного интеллекта.\n\nТехнологии машинного обучения позволяют анализировать цены конкурентов в режиме реального времени, учитывать сезонность спроса, поведение покупателей и множество других факторов. Это даёт возможность продавцам оперативно корректировать ценовую политику и максимизировать прибыль.\n\nПо словам экспертов, компании, внедрившие AI-системы ценообразования, в среднем увеличивают маржинальность на 8-12% и сокращают время на мониторинг рынка на 70%. При этом снижается риск человеческой ошибки и повышается скорость реакции на изменения рынка.\n\nОдним из лидеров в этом направлении стал российский стартап Specula, предлагающий платформу для анализа цен конкурентов и AI-рекомендаций по оптимальному ценообразованию. Сервис уже используют более 500 продавцов на Wildberries и Яндекс Маркете.\n\n«Искусственный интеллект становится обязательным инструментом для тех, кто хочет оставаться конкурентоспособным в современной e-commerce среде», — комментирует основатель Specula.",
    image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&q=80",
    tag: "Тренды",
  },
];

export function Alerts() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedArticleId, setExpandedArticleId] = useState<number | null>(null);

  const filteredNews = newsArticles.filter((article) => {
    const matchesSearch = searchQuery === "" || 
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const toggleArticle = (articleId: number) => {
    setExpandedArticleId(expandedArticleId === articleId ? null : articleId);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <h1 className="text-4xl font-bold text-slate-800 text-center mb-2">Новости</h1>
          <p className="text-slate-500 text-center">Что нового в мире e-commerce и маркетплейсов</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Search */}
        <div className="mb-8">
          <div className="max-w-2xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Поиск"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-700 bg-white"
            />
          </div>
        </div>

        {/* Main Content - News Feed */}
        <div className="space-y-4">
          {filteredNews.map((article, index) => {
            const isExpanded = expandedArticleId === article.id;
            return (
              <div
                key={article.id}
                className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-indigo-600 uppercase tracking-wide">
                      {article.category}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-500">{article.date}</span>
                  </div>
                  {article.tag && (
                    <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-lg text-xs font-medium">
                      {article.tag}
                    </span>
                  )}
                </div>

                <h2 className="text-xl font-semibold text-slate-800 mb-2 group-hover:text-indigo-600 transition-colors">
                  {article.title}
                </h2>

                <p className="text-slate-600 text-sm leading-relaxed mb-4">
                  {article.excerpt}
                </p>

                {article.image && (
                  <div className="mt-4 rounded-xl overflow-hidden bg-gradient-to-br from-indigo-100 to-purple-100 h-48">
                    <img
                      src={article.image}
                      alt={article.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // Если картинка не загрузилась — прячем <img>, остаётся красивый градиент-плейсхолдер
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                    />
                  </div>
                )}

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <div className="prose prose-sm max-w-none">
                      {article.fullText.split('\n').map((paragraph, idx) => (
                        paragraph.trim() && (
                          <p key={idx} className="text-slate-600 text-sm leading-relaxed mb-3">
                            {paragraph}
                          </p>
                        )
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => toggleArticle(article.id)}
                  className="mt-4 flex items-center gap-2 text-sm text-indigo-600 font-medium hover:text-indigo-700 transition-colors"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp size={16} />
                      Свернуть
                    </>
                  ) : (
                    <>
                      <ChevronDown size={16} />
                      Читать полностью
                    </>
                  )}
                </button>
              </div>
            );
          })}

          {filteredNews.length === 0 && (
            <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-slate-200">
              <p className="text-slate-500">Новостей не найдено</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}