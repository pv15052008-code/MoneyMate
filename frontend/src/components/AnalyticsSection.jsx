import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  MONTH_NAMES,
  calculateCategoryBreakdown,
  calculateYearlySummary,
  formatCurrency,
  getAvailableYears,
  getDateParts,
} from "../utils/finance";

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="chart-tooltip">
      {label && <p className="chart-tooltip-title">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color || "#1e293b" }}>
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsSection({ transactions }) {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [pieMonth, setPieMonth] = useState("all");

  const availableYears = useMemo(
    () => getAvailableYears(transactions, []),
    [transactions]
  );

  const yearlySummary = useMemo(
    () => calculateYearlySummary(transactions, selectedYear),
    [transactions, selectedYear]
  );

  const periodTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const parts = getDateParts(t.date || t.createdAt);
      if (parts.year !== Number(selectedYear)) return false;
      if (pieMonth !== "all" && parts.month !== Number(pieMonth)) return false;
      return true;
    });
  }, [transactions, selectedYear, pieMonth]);

  const expenseCategories = useMemo(
    () => calculateCategoryBreakdown(periodTransactions, "expense"),
    [periodTransactions]
  );

  const topCategory = expenseCategories[0];

  const piePeriodLabel =
    pieMonth === "all"
      ? `Full Year ${selectedYear}`
      : `${MONTH_NAMES[Number(pieMonth) - 1]} ${selectedYear}`;

  return (
    <div className="section-stack">
      <div className="page-header wrap-header">
        <div>
          <h1>Analytics</h1>
          <p className="page-subtitle">
            Visual breakdown of your income, category spending, and monthly trends from MongoDB.
          </p>
        </div>

        <div className="filter-inline">
          <select
            aria-label="Analytics Year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            aria-label="Category Pie Month"
            value={pieMonth}
            onChange={(e) => setPieMonth(e.target.value)}
          >
            <option value="all">Full Year (Pie)</option>
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={String(idx + 1)}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Analytics KPIs */}
      <section className="summary-grid">
        <div className="summary-card">
          <span className="summary-label">{selectedYear} Income</span>
          <strong className="summary-value positive">
            {formatCurrency(yearlySummary.income)}
          </strong>
          <span className="summary-meta">
            Avg {formatCurrency(yearlySummary.avgMonthlyIncome)} / active month
          </span>
        </div>

        <div className="summary-card">
          <span className="summary-label">{selectedYear} Expenses</span>
          <strong className="summary-value negative">
            {formatCurrency(yearlySummary.expense)}
          </strong>
          <span className="summary-meta">
            Avg {formatCurrency(yearlySummary.avgMonthlyExpense)} / active month
          </span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Net Savings Rate</span>
          <strong
            className={`summary-value ${
              yearlySummary.savingsRate >= 0 ? "accent" : "negative"
            }`}
          >
            {yearlySummary.savingsRate.toFixed(1)}%
          </strong>
          <span className="summary-meta">
            Net: {formatCurrency(yearlySummary.savings)}
          </span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Top Expense Category</span>
          <strong className="summary-value">
            {topCategory ? topCategory.name : "—"}
          </strong>
          <span className="summary-meta">
            {topCategory
              ? `${formatCurrency(topCategory.value)} (${topCategory.percentage.toFixed(1)}%)`
              : `No expenses in ${piePeriodLabel}`}
          </span>
        </div>
      </section>

      {yearlySummary.count === 0 ? (
        <div className="panel">
          <div className="empty-state">
            <p>
              No transactions found for {selectedYear}. Add transactions to unlock
              income, category, and spending trend charts.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="two-col-grid">
            {/* Income vs Expense Bar Chart */}
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Income vs Expense ({selectedYear})</h2>
                  <p className="panel-subtitle">Monthly cashflow comparison.</p>
                </div>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={yearlySummary.months}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} />
                    <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip content={<CurrencyTooltip />} />
                    <Legend />
                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#2563eb"
                      radius={[5, 5, 0, 0]}
                    />
                    <Bar
                      dataKey="expense"
                      name="Expense"
                      fill="#ef4444"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Category-wise Expense Pie Chart */}
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Category-Wise Expenses</h2>
                  <p className="panel-subtitle">{piePeriodLabel}</p>
                </div>
              </div>

              {expenseCategories.length === 0 ? (
                <div className="empty-state">
                  <p>No expense transactions recorded for {piePeriodLabel}.</p>
                </div>
              ) : (
                <div className="pie-layout">
                  <div className="chart-box-pie">
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie
                          data={expenseCategories}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={58}
                          outerRadius={95}
                          paddingAngle={2}
                        >
                          {expenseCategories.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CurrencyTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="pie-legend-list">
                    {expenseCategories.map((cat) => (
                      <div className="pie-legend-row" key={cat.name}>
                        <div className="pie-legend-left">
                          <span
                            className="legend-swatch"
                            style={{ background: cat.color }}
                          />
                          <span>{cat.name}</span>
                        </div>
                        <div className="pie-legend-right">
                          <strong>{formatCurrency(cat.value)}</strong>
                          <span>{cat.percentage.toFixed(1)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Monthly Spending Trend */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Monthly Spending &amp; Savings Trend ({selectedYear})</h2>
                <p className="panel-subtitle">
                  Track how your monthly expenses and net savings evolve across the year.
                </p>
              </div>
            </div>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={yearlySummary.months}>
                  <defs>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16a34a" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Monthly Spending"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#expenseGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="savings"
                    name="Net Savings"
                    stroke="#16a34a"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#savingsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
