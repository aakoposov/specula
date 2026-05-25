import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from "recharts";
import {
  TrendingUp, TrendingDown, AlertTriangle, DollarSign, BarChart2, Target, ArrowUpRight, ArrowDownRight, ShieldCheck,
} from "lucide-react";
import { dashboardKPIs, weeklyRevenue, categoryBreakdown, priceAlerts, competitors } from "../data/mockData";

const COLORS = ["#6366f1", "#8b5cf6", "#a78bfa", "#c4b5fd", "#ddd6fe", "#ede9fe"];

function KPICard({ title, value, subtitle, icon: Icon, trend, trendValue, color }: {
  title: string; value: string; subtitle: string; icon: React.ElementType; trend?: "up" | "down" | "neutral"; trendValue?: string; color: string;
}) {
  return (
    <div className="rounded-2xl p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
          <Icon size={20} style={{ color }} />
        </div>
        {trend && trendValue && (
          <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-lg ${trend === "up" ? "text-emerald-600 bg-emerald-50" : trend === "down" ? "text-red-500 bg-red-50" : "text-slate-500 bg-slate-100"}`}>
            {trend === "up" ? <ArrowUpRight size={12} /> : trend === "down" ? <ArrowDownRight size={12} /> : null}
            {trendValue}
          </div>
        )}
      </div>
      <div className="text-2xl font-semibold text-slate-800">{value}</div>
      <div className="text-sm text-slate-500 mt-0.5">{title}</div>
      <div className="text-xs text-slate-400 mt-1">{subtitle}</div>
    </div>
  );
}

export function Dashboard() {
  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <KPICard
          title="Tracked Products"
          value={`${dashboardKPIs.totalProducts}`}
          subtitle="Across 6 categories"
          icon={BarChart2}
          color="#6366f1"
          trend="up"
          trendValue="+2 this week"
        />
        <KPICard
          title="Avg Price Advantage"
          value={`+${dashboardKPIs.avgPriceDiff}%`}
          subtitle="vs. market average"
          icon={TrendingUp}
          color="#22c55e"
          trend="up"
          trendValue="+0.8% vs last wk"
        />
        <KPICard
          title="Revenue Potential"
          value={`$${dashboardKPIs.potentialRevenue.toLocaleString()}`}
          subtitle="From price optimization"
          icon={DollarSign}
          color="#f59e0b"
          trend="up"
          trendValue="+12.4% MoM"
        />
        <KPICard
          title="Active Alerts"
          value={`${dashboardKPIs.alertsToday}`}
          subtitle="Require attention"
          icon={AlertTriangle}
          color="#ef4444"
          trend="down"
          trendValue="-3 from yesterday"
        />
      </div>

      {/* Win/Loss Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl p-4 md:p-5 lg:col-span-2" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3 mb-3 md:mb-4">
            <div>
              <h3 className="text-slate-800">Revenue vs. Prediction</h3>
              <p className="text-xs text-slate-400 mt-0.5">Weekly comparison over last 8 weeks</p>
            </div>
            <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs">
              <span className="flex items-center gap-1.5 text-slate-500"><span className="w-3 h-0.5 rounded-full inline-block" style={{ background: "#6366f1" }} />Actual</span>
              <span className="flex items-center gap-1.5 text-slate-500"><span className="w-3 h-0.5 rounded-full inline-block" style={{ background: "#22c55e" }} />Predicted</span>
              <span className="flex items-center gap-1.5 text-slate-500"><span className="w-3 h-0.5 rounded-full border-t border-dashed border-slate-400 inline-block" />Target</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={weeklyRevenue} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ background: "#1e293b", border: "none", borderRadius: 10, fontSize: 12, color: "#e2e8f0" }}
                formatter={(v: number) => [`$${v.toLocaleString()}`, ""]}
              />
              <Area type="monotone" dataKey="actual" stroke="#6366f1" strokeWidth={2} fill="url(#actualGrad)" name="Actual" />
              <Area type="monotone" dataKey="predicted" stroke="#22c55e" strokeWidth={2} fill="url(#predGrad)" name="Predicted" strokeDasharray="5 3" />
              <Area type="monotone" dataKey="target" stroke="#94a3b8" strokeWidth={1.5} fill="none" name="Target" strokeDasharray="3 3" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Price Position */}
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <h3 className="text-slate-800 mb-1">Market Position</h3>
          <p className="text-xs text-slate-400 mb-3 md:mb-4">Price competitiveness by category</p>
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4 mb-4">
            <PieChart width={150} height={150}>
              <Pie data={categoryBreakdown} cx={70} cy={70} innerRadius={46} outerRadius={68} dataKey="competitiveness" stroke="none">
                {categoryBreakdown.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 8, fontSize: 11, color: "#e2e8f0" }} />
            </PieChart>
            <div className="space-y-1.5">
              {categoryBreakdown.map((cat, i) => (
                <div key={cat.name} className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-xs text-slate-500 truncate">{cat.name}</span>
                  <span className="text-xs font-medium text-slate-700 ml-auto">{cat.competitiveness}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
        {/* Competitor summary */}
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-800">Competitors Overview</h3>
            <span className="text-xs text-indigo-500 font-medium cursor-pointer hover:underline">View All</span>
          </div>
          <div className="space-y-3">
            {competitors.map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: c.color }}>
                  {c.logo}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-700 font-medium">{c.name}</span>
                    <span className={`text-xs font-medium ${c.avgPriceDiff > 0 ? "text-emerald-500" : "text-red-500"}`}>
                      {c.avgPriceDiff > 0 ? "+" : ""}{c.avgPriceDiff}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${c.marketShare}%`, background: c.color + "99" }} />
                    </div>
                    <span className="text-xs text-slate-400">{c.marketShare}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Margins */}
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <h3 className="text-slate-800 mb-1">Category Margins</h3>
          <p className="text-xs text-slate-400 mb-4">Avg margin % by category</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={categoryBreakdown} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 8, fontSize: 11, color: "#e2e8f0" }} formatter={(v: number) => [`${v}%`, "Avg Margin"]} />
              <Bar dataKey="avgMargin" radius={[4, 4, 0, 0]} name="Avg Margin">
                {categoryBreakdown.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Alerts */}
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)" }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-800">Recent Alerts</h3>
            <span className="text-xs text-indigo-500 font-medium cursor-pointer hover:underline">View All</span>
          </div>
          <div className="space-y-3">
            {priceAlerts.slice(0, 4).map((alert) => (
              <div key={alert.id} className="flex items-start gap-3">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${alert.type === "undercut" ? "bg-red-50" : "bg-emerald-50"}`}>
                  {alert.type === "undercut" ? <TrendingDown size={13} className="text-red-500" /> : <TrendingUp size={13} className="text-emerald-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-700 leading-snug truncate">{alert.product}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{alert.competitor} • {alert.time}</p>
                </div>
                <span className={`text-xs font-medium flex-shrink-0 ${alert.diff < 0 ? "text-red-500" : "text-emerald-500"}`}>
                  {alert.diff > 0 ? "+" : ""}{alert.diff.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={14} className="text-indigo-400" />
              <span>3 more alerts require immediate action</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
