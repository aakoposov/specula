import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, AreaChart, Area, Cell,
} from "recharts";
import { TrendingUp, Globe, Activity, Award, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { marketTrends, categoryBreakdown } from "../data/mockData";

const priceIndexData = [
  { month: "Aug", index: 98.2 },
  { month: "Sep", index: 99.1 },
  { month: "Oct", index: 100.5 },
  { month: "Nov", index: 103.8 },
  { month: "Dec", index: 108.2 },
  { month: "Jan", index: 102.1 },
  { month: "Feb", index: 103.7 },
  { month: "Mar", index: 105.2 },
];

const demandElasticityData = [
  { category: "Electronics", elasticity: -1.8, sensitivity: "High" },
  { category: "Clothing", elasticity: -2.3, sensitivity: "Very High" },
  { category: "Footwear", elasticity: -1.4, sensitivity: "Moderate" },
  { category: "Kitchen", elasticity: -0.9, sensitivity: "Low" },
  { category: "Appliances", elasticity: -1.2, sensitivity: "Moderate" },
  { category: "Wearables", elasticity: -1.6, sensitivity: "High" },
];

const opportunityData = [
  { name: "Raise Price", products: 4, revenue: 8420, color: "#22c55e" },
  { name: "Lower Price", products: 3, revenue: -2100, color: "#ef4444" },
  { name: "Hold Price", products: 3, revenue: 0, color: "#94a3b8" },
];

const marketShareData = [
  { month: "Oct", us: 18.2, amazon: 38.1, walmart: 21.5, others: 22.2 },
  { month: "Nov", us: 19.1, amazon: 38.7, walmart: 21.3, others: 20.9 },
  { month: "Dec", us: 20.8, amazon: 37.9, walmart: 20.8, others: 20.5 },
  { month: "Jan", us: 19.5, amazon: 38.2, walmart: 21.1, others: 21.2 },
  { month: "Feb", us: 20.3, amazon: 38.0, walmart: 21.4, others: 20.3 },
  { month: "Mar", us: 21.2, amazon: 37.6, walmart: 21.0, others: 20.2 },
];

const insightCards = [
  { title: "Q2 Electronics Surge", desc: "Electronics demand projected to rise 18% with new product launches. Consider raising prices by 5-8% before peak.", impact: "+$12,400", type: "opportunity", category: "Electronics" },
  { title: "Clothing Competition Spike", desc: "3 new competitors entered the clothing market. Lower margins expected. Monitor weekly.", impact: "-$2,100", type: "warning", category: "Clothing" },
  { title: "Holiday Pre-Season Signal", desc: "Kitchen appliances show early demand signal 6 weeks before holiday. Ideal time to build inventory.", impact: "+$8,750", type: "opportunity", category: "Kitchen" },
  { title: "Footwear Price Gap", desc: "Your footwear prices are 16% lower than the market average. Revenue uplift possible.", impact: "+$5,280", type: "opportunity", category: "Footwear" },
];

export function MarketInsights() {
  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-6">
      {/* Stat row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {[
          { label: "Market Price Index", value: "105.2", change: "+1.5 pts", icon: Activity, color: "#6366f1", up: true },
          { label: "Avg Demand Change", value: "+3.8%", change: "vs last month", icon: TrendingUp, color: "#22c55e", up: true },
          { label: "New Competitor SKUs", value: "47", change: "+12 this week", icon: Globe, color: "#f59e0b", up: false },
          { label: "Price Opportunities", value: "4", change: "Actionable insights", icon: Award, color: "#8b5cf6", up: true },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${item.color}15` }}>
                <item.icon size={18} style={{ color: item.color }} />
              </div>
              <span className={`flex items-center gap-0.5 text-xs px-1.5 py-0.5 rounded-lg ${item.up ? "text-emerald-600 bg-emerald-50" : "text-amber-600 bg-amber-50"}`}>
                {item.up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                {item.up ? "Up" : "Watch"}
              </span>
            </div>
            <div className="text-lg md:text-2xl font-semibold text-slate-800">{item.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{item.label}</div>
            <div className="text-xs text-slate-400 mt-1">{item.change}</div>
          </div>
        ))}
      </div>

      {/* AI Insights */}
      <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
        <h3 className="text-slate-800 mb-4">AI-Generated Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {insightCards.map((insight, i) => (
            <div
              key={i}
              className="p-4 rounded-xl border-l-4"
              style={{
                background: insight.type === "opportunity" ? "rgba(34,197,94,0.04)" : "rgba(245,158,11,0.04)",
                borderLeftColor: insight.type === "opportunity" ? "#22c55e" : "#f59e0b",
              }}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="text-xs px-2 py-0.5 rounded-full mr-2" style={{ background: "rgba(99,102,241,0.1)", color: "#6366f1" }}>{insight.category}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: insight.type === "opportunity" ? "rgba(34,197,94,0.1)" : "rgba(245,158,11,0.1)", color: insight.type === "opportunity" ? "#22c55e" : "#f59e0b" }}>
                    {insight.type === "opportunity" ? "Opportunity" : "Warning"}
                  </span>
                </div>
                <span className={`text-sm font-semibold ${insight.impact.startsWith("+") ? "text-emerald-600" : "text-red-500"}`}>{insight.impact}</span>
              </div>
              <h4 className="text-sm font-medium text-slate-800 mb-1">{insight.title}</h4>
              <p className="text-xs text-slate-500 leading-relaxed">{insight.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Market Trends */}
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <h3 className="text-slate-800 mb-1">Category Price Trends (%)</h3>
          <p className="text-xs text-slate-400 mb-4">Month-over-month price change by category</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={marketTrends} margin={{ top: 4, right: 16, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 10, fontSize: 11, color: "#e2e8f0" }} formatter={(v: number) => [`${v}%`, ""]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="electronics" stroke="#6366f1" strokeWidth={2} dot={false} name="Electronics" />
              <Line type="monotone" dataKey="appliances" stroke="#22c55e" strokeWidth={2} dot={false} name="Appliances" />
              <Line type="monotone" dataKey="clothing" stroke="#f59e0b" strokeWidth={2} dot={false} name="Clothing" />
              <Line type="monotone" dataKey="footwear" stroke="#8b5cf6" strokeWidth={2} dot={false} name="Footwear" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Market Share */}
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <h3 className="text-slate-800 mb-1">Market Share Evolution</h3>
          <p className="text-xs text-slate-400 mb-4">Our vs. top competitors share over time</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={marketShareData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="usGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 10, fontSize: 11, color: "#e2e8f0" }} formatter={(v: number) => [`${v}%`, ""]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="us" stroke="#6366f1" strokeWidth={2.5} fill="url(#usGrad)" name="Us" />
              <Line type="monotone" dataKey="amazon" stroke="#FF9900" strokeWidth={1.5} dot={false} name="Amazon" />
              <Line type="monotone" dataKey="walmart" stroke="#0071CE" strokeWidth={1.5} dot={false} name="Walmart" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Price Index + Demand Elasticity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <h3 className="text-slate-800 mb-1">Market Price Index</h3>
          <p className="text-xs text-slate-400 mb-4">Overall market price level (base = 100)</p>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={priceIndexData} margin={{ top: 4, right: 16, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="indexGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} domain={[95, 115]} />
              <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 10, fontSize: 11, color: "#e2e8f0" }} />
              <Area type="monotone" dataKey="index" stroke="#f59e0b" strokeWidth={2} fill="url(#indexGrad)" name="Price Index" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Demand Elasticity */}
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <h3 className="text-slate-800 mb-1">Demand Elasticity by Category</h3>
          <p className="text-xs text-slate-400 mb-4">Price sensitivity — lower = more elastic</p>
          <div className="space-y-3">
            {demandElasticityData.map((item, i) => (
              <div key={item.category} className="flex items-center gap-3">
                <span className="text-xs text-slate-600 w-24 flex-shrink-0">{item.category}</span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(Math.abs(item.elasticity) / 2.5) * 100}%`,
                      background: Math.abs(item.elasticity) > 1.8 ? "#ef4444" : Math.abs(item.elasticity) > 1.3 ? "#f59e0b" : "#22c55e",
                    }}
                  />
                </div>
                <span className="text-xs font-medium text-slate-700 w-8 text-right">{item.elasticity}</span>
                <span
                  className="text-xs px-2 py-0.5 rounded-full w-20 text-center flex-shrink-0"
                  style={{
                    background: item.sensitivity === "Very High" ? "#fee2e2" : item.sensitivity === "High" ? "#fef3c7" : item.sensitivity === "Low" ? "#dcfce7" : "#eff6ff",
                    color: item.sensitivity === "Very High" ? "#dc2626" : item.sensitivity === "High" ? "#d97706" : item.sensitivity === "Low" ? "#16a34a" : "#3b82f6",
                  }}
                >
                  {item.sensitivity}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
