import { useMemo, useState } from "react";
import {
  BookOpen,
  Search,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Tag,
  Lightbulb,
  ListChecks,
  GraduationCap,
} from "lucide-react";

import { ARTICLES, CHECKLIST, GLOSSARY } from "../data/knowledge";

type Tab = "glossary" | "checklist" | "articles";

export function KnowledgeBase() {
  const [tab, setTab] = useState<Tab>("glossary");
  const [search, setSearch] = useState("");
  const [expandedTerm, setExpandedTerm] = useState<string | null>(null);
  const [expandedStep, setExpandedStep] = useState<number | null>(0);
  const [expandedArticle, setExpandedArticle] = useState<string | null>(null);

  const filteredTerms = useMemo(() => {
    if (!search) return GLOSSARY;
    const q = search.toLowerCase();
    return GLOSSARY.filter(
      (t) =>
        t.term.toLowerCase().includes(q) ||
        t.short.toLowerCase().includes(q) ||
        t.full.toLowerCase().includes(q),
    );
  }, [search]);

  const filteredArticles = useMemo(() => {
    if (!search) return ARTICLES;
    const q = search.toLowerCase();
    return ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q),
    );
  }, [search]);

  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-6 max-w-5xl mx-auto">
      {/* Шапка */}
      <div
        className="rounded-2xl p-5 md:p-8 bg-gradient-to-br from-emerald-600 to-teal-600 text-white"
        style={{ boxShadow: "0 10px 40px rgba(16,185,129,0.2)" }}
      >
        <div className="flex items-start gap-3 md:gap-4">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-6 h-6 md:w-7 md:h-7" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl md:text-2xl font-bold mb-1 md:mb-2">База знаний</h2>
            <p className="text-white/85 text-sm md:text-base leading-relaxed">
              Термины, чек-листы и статьи для селлеров маркетплейсов. Собрано из публичных
              источников — школы селлера WB, официальных инструкций, профильных СМИ.
            </p>
          </div>
        </div>
      </div>

      {/* Табы + поиск */}
      <div
        className="rounded-2xl p-3 md:p-4 bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
          <div className="flex gap-2 overflow-x-auto -mx-1 px-1 no-x-overflow">
            <TabButton active={tab === "glossary"} onClick={() => setTab("glossary")}>
              <Tag className="w-4 h-4" />
              Глоссарий
              <span className="text-xs opacity-70">({GLOSSARY.length})</span>
            </TabButton>
            <TabButton active={tab === "checklist"} onClick={() => setTab("checklist")}>
              <ListChecks className="w-4 h-4" />
              Чек-лист
            </TabButton>
            <TabButton active={tab === "articles"} onClick={() => setTab("articles")}>
              <BookOpen className="w-4 h-4" />
              Статьи
              <span className="text-xs opacity-70">({ARTICLES.length})</span>
            </TabButton>
          </div>

          {(tab === "glossary" || tab === "articles") && (
            <div className="relative md:ml-auto flex-1 min-w-0 md:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск…"
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-400"
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Глоссарий ── */}
      {tab === "glossary" && (
        <div className="space-y-2">
          {filteredTerms.map((t) => {
            const isOpen = expandedTerm === t.term;
            return (
              <div
                key={t.term}
                className="rounded-2xl bg-white overflow-hidden"
                style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
              >
                <button
                  onClick={() => setExpandedTerm(isOpen ? null : t.term)}
                  className="w-full text-left px-4 md:px-5 py-4 hover:bg-slate-50 transition-colors flex items-start justify-between gap-3 md:gap-4"
                >
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-1">{t.term}</h3>
                    <p className="text-xs text-slate-500">{t.short}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 md:px-5 pb-5 pt-0 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    <p className="mt-3">{t.full}</p>
                  </div>
                )}
              </div>
            );
          })}
          {filteredTerms.length === 0 && (
            <div className="text-center py-12 text-slate-500 text-sm">
              Ничего не найдено. Попробуйте другой запрос.
            </div>
          )}
        </div>
      )}

      {/* ── Чек-лист ── */}
      {tab === "checklist" && (
        <div className="space-y-3">
          <div
            className="rounded-2xl p-4 md:p-5 bg-indigo-50 border border-indigo-200 flex items-start gap-3"
          >
            <Lightbulb className="w-5 h-5 text-indigo-600 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-indigo-900 mb-1">
                Путь от идеи до первых продаж
              </h3>
              <p className="text-xs text-indigo-700">
                8 шагов, которые проходит каждый селлер WB. Пройдите по порядку — сэкономите время
                и деньги.
              </p>
            </div>
          </div>

          {CHECKLIST.map((step, idx) => {
            const isOpen = expandedStep === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white overflow-hidden"
                style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
              >
                <button
                  onClick={() => setExpandedStep(isOpen ? null : idx)}
                  className="w-full text-left px-4 md:px-5 py-4 hover:bg-slate-50 transition-colors flex items-start gap-3 md:gap-4"
                >
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-800">{step.title.replace(/^\d+\.\s*/, "")}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{step.description}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 md:px-5 pb-5 pt-0 border-t border-slate-100">
                    <ul className="mt-3 space-y-2">
                      {step.details.map((d, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Статьи ── */}
      {tab === "articles" && (
        <div className="space-y-3">
          {filteredArticles.map((a) => {
            const isOpen = expandedArticle === a.id;
            return (
              <div
                key={a.id}
                className="rounded-2xl bg-white overflow-hidden"
                style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}
              >
                <div className="p-4 md:p-5">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-xs px-2 py-1 rounded-full bg-indigo-100 text-indigo-700 font-medium">
                      {a.category}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="w-3 h-3" />
                      {a.readTime} мин
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-800 text-base md:text-lg mb-2">{a.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{a.excerpt}</p>
                  {isOpen && (
                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                      {a.body.split("\n\n").map((p, i) => (
                        <p key={i} className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                          {p}
                        </p>
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => setExpandedArticle(isOpen ? null : a.id)}
                    className="mt-4 flex items-center gap-2 text-sm text-indigo-600 font-medium hover:text-indigo-700 transition-colors"
                  >
                    {isOpen ? (
                      <>
                        <ChevronUp className="w-4 h-4" />
                        Свернуть
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        Читать полностью
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
          {filteredArticles.length === 0 && (
            <div className="text-center py-12 text-slate-500 text-sm">
              Ничего не найдено. Попробуйте другой запрос.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        active
          ? "bg-indigo-100 text-indigo-700"
          : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}
