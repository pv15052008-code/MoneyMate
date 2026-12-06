import { useMemo, useState } from "react";
import { api } from "../services/api";
import {
  MONTH_NAMES,
  SUGGESTED_CATEGORIES,
  calculateBudgetUsage,
  formatCurrency,
  getAvailableYears,
} from "../utils/finance";
import { IconAlert } from "./Icons";

export default function BudgetsSection({
  token,
  budgets,
  transactions,
  categories,
  onRefresh,
  onUnauthorized,
  onNotify,
}) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [formMonth, setFormMonth] = useState(now.getMonth() + 1);
  const [formYear, setFormYear] = useState(now.getFullYear());
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formError, setFormError] = useState("");

  const availableYears = useMemo(
    () => getAvailableYears(transactions, budgets),
    [transactions, budgets]
  );

  const expenseCategories = useMemo(() => {
    const custom = categories
      .filter((c) => c.type === "expense")
      .map((c) => c.name);
    return Array.from(new Set([...custom, ...SUGGESTED_CATEGORIES.expense]));
  }, [categories]);

  const budgetUsage = useMemo(
    () => calculateBudgetUsage(budgets, transactions, selectedMonth, selectedYear),
    [budgets, transactions, selectedMonth, selectedYear]
  );

  const totals = useMemo(() => {
    const budgeted = budgetUsage.reduce((sum, b) => sum + Number(b.amount || 0), 0);
    const spent = budgetUsage.reduce((sum, b) => sum + b.spent, 0);
    const overCount = budgetUsage.filter((b) => b.isOver).length;
    return {
      budgeted,
      spent,
      remaining: budgeted - spent,
      overCount,
    };
  }, [budgetUsage]);

  const resetForm = () => {
    setEditingId(null);
    setCategory("");
    setAmount("");
    setFormMonth(selectedMonth);
    setFormYear(selectedYear);
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const numAmount = Number(amount);
    if (!category.trim()) {
      setFormError("Please enter a category for the budget.");
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setFormError("Budget limit must be greater than 0.");
      return;
    }

    const payload = {
      category: category.trim(),
      amount: numAmount,
      month: Number(formMonth),
      year: Number(formYear),
    };

    setSubmitting(true);
    try {
      if (editingId) {
        await api.updateBudget(token, editingId, payload, onUnauthorized);
        onNotify("Budget updated successfully!", "success");
      } else {
        await api.addBudget(token, payload, onUnauthorized);
        onNotify("Budget created successfully!", "success");
      }
      setSelectedMonth(Number(formMonth));
      setSelectedYear(Number(formYear));
      resetForm();
      await onRefresh();
    } catch (err) {
      setFormError(err.message || "Could not save budget");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setCategory(item.category);
    setAmount(String(item.amount));
    setFormMonth(Number(item.month));
    setFormYear(Number(item.year));
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this category budget?")) return;
    setDeletingId(id);
    try {
      await api.deleteBudget(token, id, onUnauthorized);
      if (editingId === id) resetForm();
      onNotify("Budget deleted successfully!", "success");
      await onRefresh();
    } catch (err) {
      onNotify(err.message || "Could not delete budget", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="section-stack">
      <div className="page-header wrap-header">
        <div>
          <h1>Budgets</h1>
          <p className="page-subtitle">
            Set monthly category limits and monitor real-time spending against your transactions.
          </p>
        </div>

        <div className="filter-inline">
          <select
            aria-label="Budget Month"
            value={selectedMonth}
            onChange={(e) => {
              const m = Number(e.target.value);
              setSelectedMonth(m);
              if (!editingId) setFormMonth(m);
            }}
          >
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>
          <select
            aria-label="Budget Year"
            value={selectedYear}
            onChange={(e) => {
              const y = Number(e.target.value);
              setSelectedYear(y);
              if (!editingId) setFormYear(y);
            }}
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Budget Summary KPIs */}
      <section className="summary-grid">
        <div className="summary-card">
          <span className="summary-label">Total Budgeted</span>
          <strong className="summary-value accent">
            {formatCurrency(totals.budgeted)}
          </strong>
          <span className="summary-meta">
            {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
          </span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Spent in Budgeted Categories</span>
          <strong className="summary-value negative">
            {formatCurrency(totals.spent)}
          </strong>
          <span className="summary-meta">
            {budgetUsage.length} active budget(s)
          </span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Remaining Budget</span>
          <strong
            className={`summary-value ${totals.remaining >= 0 ? "positive" : "negative"}`}
          >
            {formatCurrency(totals.remaining)}
          </strong>
          <span className="summary-meta">
            {totals.remaining < 0 ? "Over overall budget" : "Available to spend"}
          </span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Overspending Alerts</span>
          <strong className={`summary-value ${totals.overCount > 0 ? "negative" : "positive"}`}>
            {totals.overCount}
          </strong>
          <span className="summary-meta">
            {totals.overCount > 0 ? "Categories exceeded limit" : "All categories on track"}
          </span>
        </div>
      </section>

      <div className="content-grid">
        {/* Create / Edit Budget Form */}
        <form className="panel form-panel" onSubmit={handleSubmit} noValidate>
          <div className="panel-header">
            <h2>{editingId ? "Edit Budget" : "Set Monthly Budget"}</h2>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>

          {formError && <div className="alert alert-error">{formError}</div>}

          <div className="form-group">
            <label htmlFor="budget-category">Category</label>
            <input
              id="budget-category"
              list="budget-category-options"
              placeholder="e.g. Food & Dining, Groceries, Shopping"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
            <datalist id="budget-category-options">
              {expenseCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div className="form-group">
            <label htmlFor="budget-amount">Monthly Limit (₹)</label>
            <input
              id="budget-amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="two-input-row">
            <div className="form-group">
              <label htmlFor="budget-month">Month</label>
              <select
                id="budget-month"
                value={formMonth}
                onChange={(e) => setFormMonth(Number(e.target.value))}
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="budget-year">Year</label>
              <input
                id="budget-year"
                type="number"
                min="2000"
                max="2100"
                value={formYear}
                onChange={(e) => setFormYear(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? "Saving..." : editingId ? "Update Budget" : "Save Budget"}
          </button>
        </form>

        {/* Budget Progress Cards */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>
                {MONTH_NAMES[selectedMonth - 1]} {selectedYear} Category Budgets
              </h2>
              <p className="panel-subtitle">
                Spent amounts automatically match expense transactions in each category.
              </p>
            </div>
          </div>

          {budgetUsage.length === 0 ? (
            <div className="empty-state">
              <p>
                No budgets set for {MONTH_NAMES[selectedMonth - 1]} {selectedYear}. Create
                one to track category spending limits.
              </p>
            </div>
          ) : (
            <div className="cards-list">
              {budgetUsage.map((b) => {
                const fillWidth = Math.min(100, b.percentage);
                const statusClass = b.isOver
                  ? "danger"
                  : b.isWarning
                  ? "warning"
                  : "healthy";

                return (
                  <div className={`budget-card status-${statusClass}`} key={b._id}>
                    <div className="budget-card-top">
                      <div>
                        <h3>{b.category}</h3>
                        <p className="budget-amounts">
                          Spent <strong>{formatCurrency(b.spent)}</strong> of{" "}
                          <strong>{formatCurrency(b.amount)}</strong>
                        </p>
                      </div>
                      <div className="row-actions">
                        <span className={`badge badge-${statusClass}`}>
                          {b.percentage.toFixed(0)}%
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-soft-blue"
                          onClick={() => handleEdit(b)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger-soft"
                          disabled={deletingId === b._id}
                          onClick={() => handleDelete(b._id)}
                        >
                          {deletingId === b._id ? "..." : "Delete"}
                        </button>
                      </div>
                    </div>

                    <div className="progress-track lg">
                      <div
                        className={`progress-fill ${statusClass}`}
                        style={{ width: `${fillWidth}%` }}
                      />
                    </div>

                    <div className="budget-card-footer">
                      {b.isOver ? (
                        <span className="overspend-warning">
                          <IconAlert size={15} />
                          Overspent by {formatCurrency(Math.abs(b.remaining))}!
                        </span>
                      ) : b.isWarning ? (
                        <span className="near-limit-warning">
                          <IconAlert size={15} />
                          Approaching limit · {formatCurrency(b.remaining)} remaining
                        </span>
                      ) : (
                        <span className="remaining-ok">
                          {formatCurrency(b.remaining)} remaining
                        </span>
                      )}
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
