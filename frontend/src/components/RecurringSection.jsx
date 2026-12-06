import { useMemo, useState } from "react";
import { api } from "../services/api";
import {
  SUGGESTED_CATEGORIES,
  calculateNextRecurringDate,
  formatCurrency,
  formatDateDisplay,
  toInputDateValue,
  toIsoNoon,
} from "../utils/finance";

export default function RecurringSection({
  token,
  recurringTransactions,
  categories,
  onRefresh,
  onUnauthorized,
  onNotify,
}) {
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [nextDate, setNextDate] = useState(toInputDateValue(new Date()));
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [filterFrequency, setFilterFrequency] = useState("all");
  const [formError, setFormError] = useState("");

  const categorySuggestions = useMemo(() => {
    const custom = categories.filter((c) => c.type === type).map((c) => c.name);
    const defaults = SUGGESTED_CATEGORIES[type] || [];
    return Array.from(new Set([...custom, ...defaults]));
  }, [categories, type]);

  const filteredRecurring = useMemo(() => {
    return [...recurringTransactions]
      .filter((r) => filterFrequency === "all" || r.frequency === filterFrequency)
      .sort((a, b) => new Date(a.nextDate) - new Date(b.nextDate));
  }, [recurringTransactions, filterFrequency]);

  const stats = useMemo(() => {
    const normalizeMonthly = (item) => {
      const amt = Number(item.amount || 0);
      switch (item.frequency) {
        case "daily":
          return amt * 30;
        case "weekly":
          return amt * 4.33;
        case "yearly":
          return amt / 12;
        case "monthly":
        default:
          return amt;
      }
    };

    const estIncome = recurringTransactions
      .filter((r) => r.type === "income")
      .reduce((sum, r) => sum + normalizeMonthly(r), 0);

    const estExpense = recurringTransactions
      .filter((r) => r.type === "expense")
      .reduce((sum, r) => sum + normalizeMonthly(r), 0);

    return {
      total: recurringTransactions.length,
      estIncome,
      estExpense,
    };
  }, [recurringTransactions]);

  const resetForm = () => {
    setEditingId(null);
    setType("expense");
    setAmount("");
    setCategory("");
    setFrequency("monthly");
    setNextDate(toInputDateValue(new Date()));
    setDescription("");
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setFormError("Please enter a valid amount greater than 0.");
      return;
    }
    if (!category.trim()) {
      setFormError("Please enter or select a category.");
      return;
    }
    if (!nextDate) {
      setFormError("Please select the next due date.");
      return;
    }

    const payload = {
      type,
      amount: numAmount,
      category: category.trim(),
      frequency,
      nextDate: toIsoNoon(nextDate),
      description: description.trim(),
    };

    setSubmitting(true);
    try {
      if (editingId) {
        await api.updateRecurringTransaction(
          token,
          editingId,
          payload,
          onUnauthorized
        );
        onNotify("Recurring payment updated!", "success");
      } else {
        await api.addRecurringTransaction(token, payload, onUnauthorized);
        onNotify("Recurring payment added!", "success");
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setFormError(err.message || "Could not save recurring transaction");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogNow = async (item) => {
    setBusyId(item._id);
    try {
      await api.addTransaction(
        token,
        {
          type: item.type,
          amount: Number(item.amount),
          category: item.category,
          description: item.description
            ? `${item.description} (Recurring)`
            : `Recurring ${item.frequency} ${item.type}`,
          date: toIsoNoon(toInputDateValue(new Date())),
        },
        onUnauthorized
      );

      const newNextDate = calculateNextRecurringDate(item.nextDate, item.frequency);
      await api.updateRecurringTransaction(
        token,
        item._id,
        { nextDate: newNextDate },
        onUnauthorized
      );

      onNotify(
        `Logged ${item.category} (${formatCurrency(item.amount)}) and scheduled next occurrence.`,
        "success"
      );
      await onRefresh();
    } catch (err) {
      onNotify(err.message || "Could not log recurring transaction", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setType(item.type);
    setAmount(String(item.amount));
    setCategory(item.category);
    setFrequency(item.frequency || "monthly");
    setNextDate(toInputDateValue(item.nextDate));
    setDescription(item.description || "");
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this recurring payment?")) return;
    setBusyId(id);
    try {
      await api.deleteRecurringTransaction(token, id, onUnauthorized);
      if (editingId === id) resetForm();
      onNotify("Recurring payment deleted.", "success");
      await onRefresh();
    } catch (err) {
      onNotify(err.message || "Could not delete recurring transaction", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="section-stack">
      <div className="page-header">
        <div>
          <h1>Recurring Payments</h1>
          <p className="page-subtitle">
            Manage daily, weekly, monthly, and yearly scheduled income and bills.
          </p>
        </div>
      </div>

      <section className="summary-grid three-cols">
        <div className="summary-card">
          <span className="summary-label">Active Schedules</span>
          <strong className="summary-value accent">{stats.total}</strong>
          <span className="summary-meta">Recurring rules in MongoDB</span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Est. Monthly Recurring Income</span>
          <strong className="summary-value positive">
            {formatCurrency(stats.estIncome)}
          </strong>
          <span className="summary-meta">Normalized monthly rate</span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Est. Monthly Recurring Expenses</span>
          <strong className="summary-value negative">
            {formatCurrency(stats.estExpense)}
          </strong>
          <span className="summary-meta">Normalized monthly rate</span>
        </div>
      </section>

      <div className="content-grid">
        <form className="panel form-panel" onSubmit={handleSubmit} noValidate>
          <div className="panel-header">
            <h2>{editingId ? "Edit Recurring Rule" : "Add Recurring Payment"}</h2>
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

          <div className="two-input-row">
            <div className="form-group">
              <label htmlFor="rec-type">Type</label>
              <select
                id="rec-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="rec-freq">Frequency</label>
              <select
                id="rec-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="rec-amount">Amount (₹)</label>
            <input
              id="rec-amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 12000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="rec-category">Category</label>
            <input
              id="rec-category"
              list="rec-category-options"
              placeholder="e.g. Rent & Housing, Salary, Utilities"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
            <datalist id="rec-category-options">
              {categorySuggestions.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div className="form-group">
            <label htmlFor="rec-date">Next Due Date</label>
            <input
              id="rec-date"
              type="date"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="rec-desc">Description</label>
            <input
              id="rec-desc"
              type="text"
              placeholder="e.g. Apartment rent, Broadband bill"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting
              ? "Saving..."
              : editingId
              ? "Update Recurring Payment"
              : "Add Recurring Payment"}
          </button>
        </form>

        <section className="panel">
          <div className="panel-header wrap-header">
            <div>
              <h2>Scheduled Transactions</h2>
              <p className="panel-subtitle">
                Click &ldquo;Log Now&rdquo; when a payment occurs to record it and advance its next date.
              </p>
            </div>

            <select
              aria-label="Filter by frequency"
              value={filterFrequency}
              onChange={(e) => setFilterFrequency(e.target.value)}
            >
              <option value="all">All Frequencies</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          {filteredRecurring.length === 0 ? (
            <div className="empty-state">
              <p>
                {recurringTransactions.length === 0
                  ? "No recurring transactions scheduled yet."
                  : "No recurring transactions match the selected frequency."}
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Frequency</th>
                    <th>Next Date</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecurring.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <span
                          className={`badge ${
                            item.type === "income" ? "badge-green" : "badge-blue"
                          }`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td>{item.description || "—"}</td>
                      <td>
                        <span className="badge badge-neutral capitalize">
                          {item.frequency}
                        </span>
                      </td>
                      <td className="nowrap">{formatDateDisplay(item.nextDate)}</td>
                      <td className="nowrap">
                        <strong
                          className={item.type === "income" ? "positive" : "negative"}
                        >
                          {item.type === "income" ? "+" : "-"}
                          {formatCurrency(item.amount)}
                        </strong>
                      </td>
                      <td className="nowrap">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={busyId === item._id}
                            onClick={() => handleLogNow(item)}
                          >
                            Log Now
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-soft-blue"
                            onClick={() => handleEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger-soft"
                            disabled={busyId === item._id}
                            onClick={() => handleDelete(item._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
