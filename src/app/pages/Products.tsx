import { useState } from "react";
import { Search, Filter, ArrowUpRight, ArrowDownRight, Minus, Package, TrendingUp, TrendingDown, ChevronUp, ChevronDown, Grid, List } from "lucide-react";
import { products } from "../data/mockData";

type SortKey = "name" | "ourPrice" | "optimalPrice" | "margin" | "avgCompetitorPrice";

const categories = ["All", "Electronics", "Home Appliances", "Footwear", "Kitchen", "Clothing", "Wearables"];

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "up") return <TrendingUp size={13} className="text-emerald-500" />;
  if (trend === "down") return <TrendingDown size={13} className="text-red-500" />;
  return <Minus size={13} className="text-slate-400" />;
}

function PricePositionBar({ ourPrice, minPrice, maxPrice, optimalPrice }: { ourPrice: number; minPrice: number; maxPrice: number; optimalPrice: number }) {
  const range = maxPrice - minPrice;
  const ourPos = ((ourPrice - minPrice) / range) * 100;
  const optPos = ((optimalPrice - minPrice) / range) * 100;
  return (
    <div className="relative h-2 bg-slate-100 rounded-full w-full">
      <div className="absolute h-full rounded-full" style={{ left: "0%", right: `${100 - ourPos}%`, background: "linear-gradient(90deg, #e0e7ff, #6366f1)" }} />
      {/* Optimal marker */}
      <div className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-white" style={{ left: `${optPos}%`, transform: "translate(-50%, -50%)", background: "#f59e0b" }} />
    </div>
  );
}

export function Products() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [view, setView] = useState<"table" | "grid">("table");

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  const filtered = products
    .filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase());
      const matchCat = category === "All" || p.category === category;
      return matchSearch && matchCat;
    })
    .sort((a, b) => {
      const av = a[sortKey] as number | string;
      const bv = b[sortKey] as number | string;
      if (typeof av === "string" && typeof bv === "string") return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      if (typeof av === "number" && typeof bv === "number") return sortAsc ? av - bv : bv - av;
      return 0;
    });

  const SortBtn = ({ k, label }: { k: SortKey; label: string }) => (
    <button onClick={() => handleSort(k)} className="flex items-center gap-1 text-xs text-slate-500 font-medium hover:text-slate-700 transition-colors">
      {label}
      {sortKey === k ? (sortAsc ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : <div className="w-3" />}
    </button>
  );

  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-5">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {[
          { label: "Total Products", value: products.length, icon: Package, color: "#6366f1" },
          { label: "Underpriced", value: products.filter(p => p.ourPrice < p.optimalPrice).length, icon: TrendingUp, color: "#22c55e" },
          { label: "Overpriced", value: products.filter(p => p.ourPrice > p.optimalPrice).length, icon: TrendingDown, color: "#ef4444" },
          { label: "Avg Margin", value: `${(products.reduce((s, p) => s + p.margin, 0) / products.length).toFixed(1)}%`, icon: ArrowUpRight, color: "#f59e0b" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl p-3 md:p-4 flex items-center gap-2 md:gap-3" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${item.color}15` }}>
              <item.icon size={18} style={{ color: item.color }} />
            </div>
            <div className="min-w-0">
              <div className="text-base md:text-xl font-semibold text-slate-800 truncate">{item.value}</div>
              <div className="text-[11px] md:text-xs text-slate-500 truncate">{item.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-2xl p-3 md:p-4" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
        <div className="flex flex-col md:flex-row md:flex-wrap gap-3 md:items-center">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 flex-1 md:min-w-48">
            <Search size={14} className="text-slate-400 flex-shrink-0" />
            <input
              placeholder="Search products or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-sm text-slate-700 outline-none w-full placeholder:text-slate-400"
            />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <Filter size={14} className="text-slate-400 flex-shrink-0" />
            <div className="flex gap-1.5 overflow-x-auto no-x-overflow -mx-1 px-1 md:flex-wrap md:overflow-visible md:mx-0 md:px-0">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className="px-3 py-1.5 rounded-lg text-xs transition-all whitespace-nowrap flex-shrink-0 tap-target"
                  style={{
                    background: category === c ? "#6366f1" : "#f1f5f9",
                    color: category === c ? "#fff" : "#64748b",
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1 md:ml-auto border border-slate-200 rounded-lg overflow-hidden self-start md:self-auto">
            <button onClick={() => setView("table")} className="p-2 transition-all tap-target" style={{ background: view === "table" ? "#6366f1" : "#fff", color: view === "table" ? "#fff" : "#64748b" }}>
              <List size={15} />
            </button>
            <button onClick={() => setView("grid")} className="p-2 transition-all tap-target" style={{ background: view === "grid" ? "#6366f1" : "#fff", color: view === "grid" ? "#fff" : "#64748b" }}>
              <Grid size={15} />
            </button>
          </div>
        </div>
      </div>

      {view === "table" ? (
        <div className="rounded-2xl overflow-hidden" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ background: "#f8fafc" }}>
                  <th className="text-left px-5 py-3"><SortBtn k="name" label="Product" /></th>
                  <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Category</th>
                  <th className="text-right px-4 py-3"><SortBtn k="ourPrice" label="Our Price" /></th>
                  <th className="text-right px-4 py-3"><SortBtn k="avgCompetitorPrice" label="Avg Competitor" /></th>
                  <th className="text-right px-4 py-3"><SortBtn k="optimalPrice" label="Optimal Price" /></th>
                  <th className="text-right px-4 py-3"><SortBtn k="margin" label="Margin" /></th>
                  <th className="text-center px-4 py-3 text-xs text-slate-500 font-medium">Price Range</th>
                  <th className="text-center px-4 py-3 text-xs text-slate-500 font-medium">Trend</th>
                  <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium">Stock</th>
                  <th className="text-center px-4 py-3 text-xs text-slate-500 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => {
                  const diff = product.optimalPrice - product.ourPrice;
                  const diffPct = (diff / product.ourPrice * 100);
                  return (
                    <tr key={product.id} className="border-t border-slate-50 hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="text-sm font-medium text-slate-800 truncate max-w-48">{product.name}</div>
                        <div className="text-xs text-slate-400">{product.sku}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">{product.category}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm font-medium text-slate-800">${product.ourPrice.toFixed(2)}</td>
                      <td className="px-4 py-3.5 text-right text-sm text-slate-600">${product.avgCompetitorPrice.toFixed(2)}</td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="text-sm font-medium text-indigo-600">${product.optimalPrice.toFixed(2)}</div>
                        <div className={`text-xs ${diffPct >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                          {diffPct >= 0 ? "+" : ""}{diffPct.toFixed(1)}%
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${product.margin}%`, background: product.margin > 50 ? "#22c55e" : product.margin > 35 ? "#6366f1" : "#f59e0b" }} />
                          </div>
                          <span className="text-sm text-slate-700">{product.margin}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="w-32 mx-auto">
                          <PricePositionBar ourPrice={product.ourPrice} minPrice={product.minCompetitorPrice} maxPrice={product.maxCompetitorPrice} optimalPrice={product.optimalPrice} />
                          <div className="flex justify-between text-xs text-slate-400 mt-1">
                            <span>${product.minCompetitorPrice}</span>
                            <span>${product.maxCompetitorPrice}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <TrendIcon trend={product.trend} />
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm text-slate-600">{product.stock}</td>
                      <td className="px-4 py-3.5 text-center">
                        <button
                          className="text-xs px-2.5 py-1 rounded-lg transition-all"
                          style={{ background: Math.abs(diffPct) > 2 ? "#6366f1" : "#f1f5f9", color: Math.abs(diffPct) > 2 ? "#fff" : "#64748b" }}
                        >
                          {Math.abs(diffPct) > 2 ? "Update" : "Optimal"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((product) => {
            const diff = product.optimalPrice - product.ourPrice;
            const diffPct = (diff / product.ourPrice * 100);
            return (
              <div key={product.id} className="rounded-2xl p-4" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">{product.category}</span>
                  <TrendIcon trend={product.trend} />
                </div>
                <h4 className="text-sm font-medium text-slate-800 mb-0.5 leading-snug">{product.name}</h4>
                <p className="text-xs text-slate-400 mb-3">{product.sku}</p>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Our Price</span>
                    <span className="font-semibold text-slate-800">${product.ourPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Optimal</span>
                    <span className="font-semibold text-indigo-600">${product.optimalPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Margin</span>
                    <span className="font-medium text-slate-700">{product.margin}%</span>
                  </div>
                </div>
                <div className="mt-3">
                  <PricePositionBar ourPrice={product.ourPrice} minPrice={product.minCompetitorPrice} maxPrice={product.maxCompetitorPrice} optimalPrice={product.optimalPrice} />
                </div>
                <button
                  className="w-full mt-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                  style={{ background: Math.abs(diffPct) > 2 ? "rgba(99,102,241,0.1)" : "#f8fafc", color: Math.abs(diffPct) > 2 ? "#6366f1" : "#64748b" }}
                >
                  {Math.abs(diffPct) > 2 ? `Adjust to $${product.optimalPrice.toFixed(2)}` : "Price Optimal"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
