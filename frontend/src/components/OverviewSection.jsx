import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  MONTH_NAMES,
  calculateBudgetUsage,
  calculatePreviousMonthComparison,
  calculateYearlySummary,
  formatCurrency,
  formatDateDisplay,
  getAvailableYears,
} from "../utils/finance";
import { IconAlert } from "./Icons";

function MonthlyTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-title">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function OverviewSection({
  summary,
  transactions,
  budgets,
  savingsGoals,
  onNavigate,
}) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const availableYears = useMemo(
    () => getAvailableYears(transactions, budgets),
    [transactions, budgets]
  );

  const comparison = useMemo(
    () => calculatePreviousMonthComparison(transactions, selectedMonth, selectedYear),
    [transactions, selectedMonth, selectedYear]
  );

  const yearlySummary = useMemo(
    () => calculateYearlySummary(transactions, selectedYear),
    [transactions, selectedYear]
  );

  const monthlyBudgets = useMemo(
    () => calculateBudgetUsage(budgets, transactions, selectedMonth, selectedYear),
    [budgets, transactions, selectedMonth, selectedYear]
  );

  const budgetAlerts = useMemo(
    () => monthlyBudgets.filter((b) => b.isOver || b.isWarning),
    [monthlyBudgets]
  );

  const totalGoalSaved = useMemo(
    () => savingsGoals.reduce((sum, g) => sum + Number(g.savedAmount || 0), 0),
    [savingsGoals]
  );

  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
      .slice(0, 6);
  }, [transactions]);

  const monthTransactions = useMemo(() => {
    return [...comparison.selected.transactions].sort(
      (a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt)
    );
  }, [comparison.selected.transactions]);

  const totalBalance = Number(summary?.balance ?? 0);
  const totalIncome = Number(summary?.totalIncome ?? 0);
  const totalExpense = Number(summary?.totalExpense ?? 0);
  const netSavings = totalIncome - totalExpense;

  const prevMonthName =
    MONTH_NAMES[(selectedMonth === 1 ? 12 : selectedMonth - 1) - 1];

  const handleResetToCurrentMonth = () => {
    const today = new Date();
    setSelectedMonth(today.getMonth() + 1);
    setSelectedYear(today.getFullYear());
  };

  return (
    <div className="section-stack">
      <div className="page-header">
        <div>
          <h1>Financial Overview</h1>
          <p className="page-subtitle">
            Real-time snapshot of your balances, monthly history, and yearly performance.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate("transactions")}
          >
            + Add Transaction
          </button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <section className="summary-grid" aria-label="Financial Summary">
        <div className="summary-card card-balance">
          <span className="summary-label">Total Balance</span>
          <strong className="summary-value">{formatCurrency(totalBalance)}</strong>
          <span className="summary-meta">
            Across {summary?.totalTransactions ?? transactions.length} total transactions
          </span>
        </div>

        <div className="summary-card card-income">
          <span className="summary-label">Income</span>
          <strong className="summary-value positive">
            {formatCurrency(totalIncome)}
          </strong>
          <span className="summary-meta">
            {MONTH_NAMES[selectedMonth - 1]}: {formatCurrency(comparison.selected.income)}
          </span>
        </div>

        <div className="summary-card card-expense">
          <span className="summary-label">Expenses</span>
          <strong className="summary-value negative">
            {formatCurrency(totalExpense)}
          </strong>
          <span className="summary-meta">
            {MONTH_NAMES[selectedMonth - 1]}: {formatCurrency(comparison.selected.expense)}
          </span>
        </div>

        <div className="summary-card card-savings">
          <span className="summary-label">Savings</span>
          <strong className={`summary-value ${netSavings >= 0 ? "accent" : "negative"}`}>
            {formatCurrency(netSavings)}
          </strong>
          <span className="summary-meta">
            {savingsGoals.length > 0
              ? `${formatCurrency(totalGoalSaved)} in ${savingsGoals.length} goal(s)`
              : `${MONTH_NAMES[selectedMonth - 1]}: ${formatCurrency(comparison.selected.savings)}`}
          </span>
        </div>
      </section>

      {/* Budget Alert Banner if any */}
      {budgetAlerts.length > 0 && (
        <div className="alert alert-warning alert-row">
          <div className="alert-row-left">
            <IconAlert size={18} />
            <span>
              <strong>Budget Notice ({MONTH_NAMES[selectedMonth - 1]} {selectedYear}):</strong>{" "}
              {budgetAlerts.filter((b) => b.isOver).length > 0
                ? `${budgetAlerts.filter((b) => b.isOver).length} category budget(s) exceeded.`
                : `${budgetAlerts.length} category budget(s) above 80% usage.`}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => onNavigate("budgets")}
          >
            Review Budgets
          </button>
        </div>
      )}

      {/* Monthly Financial History */}
      <section className="panel">
        <div className="panel-header wrap-header">
          <div>
            <h2>Monthly Financial History</h2>
            <p className="panel-subtitle">
              Inspect past and current months calculated directly from your MongoDB transaction dates.
            </p>
          </div>
          <div className="filter-inline">
            <select
              aria-label="Select Month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="Select Year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleResetToCurrentMonth}
            >
              Current Month
            </button>
          </div>
        </div>

        {/* Selected Month Stats + Comparison vs Previous Month */}
        <div className="month-kpi-grid">
          <div className="mini-stat">
            <span className="mini-stat-label">
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear} Income
            </span>
            <strong className="mini-stat-value positive">
              {formatCurrency(comparison.selected.income)}
            </strong>
            <span className="mini-stat-delta">
              {comparison.incomeDiff >= 0 ? "+" : ""}
              {formatCurrency(comparison.incomeDiff)} vs {prevMonthName}
            </span>
          </div>

          <div className="mini-stat">
            <span className="mini-stat-label">
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear} Expenses
            </span>
            <strong className="mini-stat-value negative">
              {formatCurrency(comparison.selected.expense)}
            </strong>
            <span className="mini-stat-delta">
              {comparison.expenseDiff >= 0 ? "+" : ""}
              {formatCurrency(comparison.expenseDiff)} vs {prevMonthName}
            </span>
          </div>

          <div className="mini-stat">
            <span className="mini-stat-label">Monthly Net Savings</span>
            <strong
              className={`mini-stat-value ${
                comparison.selected.savings >= 0 ? "accent" : "negative"
              }`}
            >
              {formatCurrency(comparison.selected.savings)}
            </strong>
            <span className="mini-stat-delta">
              Savings rate: {comparison.selected.savingsRate.toFixed(1)}%
            </span>
          </div>

          <div className="mini-stat">
            <span className="mini-stat-label">Month Transactions</span>
            <strong className="mini-stat-value">{comparison.selected.count}</strong>
            <span className="mini-stat-delta">
              Prev month ({prevMonthName}): {comparison.previous.count}
            </span>
          </div>
        </div>

        {/* Selected Month Transactions vs Yearly Chart */}
        <div className="two-col-grid">
          <div className="subpanel">
            <div className="subpanel-header">
              <h3>
                {MONTH_NAMES[selectedMonth - 1]} {selectedYear} Transactions
              </h3>
              <span className="badge badge-blue">{monthTransactions.length} items</span>
            </div>

            {monthTransactions.length === 0 ? (
              <div className="empty-state compact">
                <p>
                  No transactions recorded in {MONTH_NAMES[selectedMonth - 1]} {selectedYear}.
                </p>
              </div>
            ) : (
              <div className="compact-tx-list">
                {monthTransactions.map((tx) => (
                  <div className="compact-tx-item" key={tx._id}>
                    <div>
                      <strong>{tx.category}</strong>
                      <p>
                        {formatDateDisplay(tx.date || tx.createdAt)}
                        {tx.description ? ` · ${tx.description}` : ""}
                      </p>
                    </div>
                    <strong className={tx.type === "income" ? "positive" : "negative"}>
                      {tx.type === "income" ? "+" : "-"}
                      {formatCurrency(tx.amount)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="subpanel">
            <div className="subpanel-header">
              <h3>{selectedYear} Monthly Income vs Expense</h3>
              <span className="badge badge-neutral">
                Yearly Net: {formatCurrency(yearlySummary.savings)}
              </span>
            </div>
            <div className="chart-box-sm">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={yearlySummary.months}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip content={<MonthlyTooltip />} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Yearly Financial Summary + Recent Transactions */}
      <div className="two-col-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>{selectedYear} Yearly Financial Summary</h2>
              <p className="panel-subtitle">
                Click any month row to inspect its detailed breakdown above.
              </p>
            </div>
          </div>

          <div className="yearly-totals-row">
            <div>
              <span>Yearly Income</span>
              <strong className="positive">{formatCurrency(yearlySummary.income)}</strong>
            </div>
            <div>
              <span>Yearly Expenses</span>
              <strong className="negative">{formatCurrency(yearlySummary.expense)}</strong>
            </div>
            <div>
              <span>Yearly Savings</span>
              <strong className={yearlySummary.savings >= 0 ? "accent" : "negative"}>
                {formatCurrency(yearlySummary.savings)}
              </strong>
            </div>
            <div>
              <span>Avg Monthly Spend</span>
              <strong>{formatCurrency(yearlySummary.avgMonthlyExpense)}</strong>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Income</th>
                  <th>Expenses</th>
                  <th>Savings</th>
                  <th>Txns</th>
                </tr>
              </thead>
              <tbody>
                {yearlySummary.months.map((m) => {
                  const isSelected = m.month === selectedMonth;
                  return (
                    <tr
                      key={m.month}
                      className={`clickable-row ${isSelected ? "selected-row" : ""}`}
                      onClick={() => setSelectedMonth(m.month)}
                    >
                      <td>
                        <strong>{m.fullName}</strong>
                      </td>
                      <td className="positive">{formatCurrency(m.income)}</td>
                      <td className="negative">{formatCurrency(m.expense)}</td>
                      <td className={m.savings >= 0 ? "accent" : "negative"}>
                        {formatCurrency(m.savings)}
                      </td>
                      <td>{m.count}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Recent Transactions</h2>
              <p className="panel-subtitle">Latest activity across all months.</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate("transactions")}
            >
              View All
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="empty-state">
              <p>No transactions yet. Add your first income or expense to get started!</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onNavigate("transactions")}
              >
                Add First Transaction
              </button>
            </div>
          ) : (
            <div className="recent-list">
              {recentTransactions.map((tx) => (
                <div className="recent-item" key={tx._id}>
                  <div className="recent-item-left">
                    <span className={`type-pill ${tx.type}`}>
                      {tx.type === "income" ? "IN" : "OUT"}
                    </span>
                    <div>
                      <strong>{tx.category}</strong>
                      <p>
                        {formatDateDisplay(tx.date || tx.createdAt)}
                        {tx.description ? ` · ${tx.description}` : ""}
                      </p>
                    </div>
                  </div>
                  <strong className={tx.type === "income" ? "positive" : "negative"}>
                    {tx.type === "income" ? "+" : "-"}
                    {formatCurrency(tx.amount)}
                  </strong>
                </div>
              ))}
            </div>
          )}

          {savingsGoals.length > 0 && (
            <div className="mini-goals-box">
              <div className="subpanel-header">
                <h3>Savings Goals Snapshot</h3>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => onNavigate("savings")}
                >
                  Manage
                </button>
              </div>
              {savingsGoals.slice(0, 3).map((goal) => {
                const pct = Math.min(
                  100,
                  Math.round(
                    (Number(goal.savedAmount || 0) / Number(goal.targetAmount || 1)) * 100
                  )
                );
                return (
                  <div className="mini-goal-row" key={goal._id}>
                    <div className="mini-goal-top">
                      <span>{goal.title}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
