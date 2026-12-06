import { useMemo, useState } from "react";
import { api } from "../services/api";
import {
  MONTH_NAMES,
  SUGGESTED_CATEGORIES,
  formatCurrency,
  formatDateDisplay,
  getAvailableYears,
  getDateParts,
  toInputDateValue,
  toIsoNoon,
} from "../utils/finance";
import { IconSearch } from "./Icons";

export default function TransactionsSection({
  token,
  transactions,
  categories,
  onRefresh,
  onUnauthorized,
  onNotify,
}) {
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(toInputDateValue(new Date()));
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formError, setFormError] = useState("");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterMonth, setFilterMonth] = useState("all");
  const [filterYear, setFilterYear] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");

  const availableYears = useMemo(
    () => getAvailableYears(transactions, []),
    [transactions]
  );

  const categorySuggestions = useMemo(() => {
    const custom = categories
      .filter((c) => c.type === type)
      .map((c) => c.name);
    const defaults = SUGGESTED_CATEGORIES[type] || [];
    return Array.from(new Set([...custom, ...defaults]));
  }, [categories, type]);

  const allFilterCategories = useMemo(() => {
    const set = new Set();
    transactions.forEach((t) => {
      if (t.category) set.add(t.category.trim());
    });
    categories.forEach((c) => {
      if (c.name) set.add(c.name.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [transactions, categories]);

  const filteredTransactions = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return [...transactions]
      .filter((t) => {
        if (filterType !== "all" && t.type !== filterType) return false;

        const parts = getDateParts(t.date || t.createdAt);
        if (filterMonth !== "all" && parts.month !== Number(filterMonth)) return false;
        if (filterYear !== "all" && parts.year !== Number(filterYear)) return false;

        if (
          filterCategory !== "all" &&
          (t.category || "").trim().toLowerCase() !== filterCategory.toLowerCase()
        ) {
          return false;
        }

        if (query) {
          const catMatch = (t.category || "").toLowerCase().includes(query);
          const descMatch = (t.description || "").toLowerCase().includes(query);
          if (!catMatch && !descMatch) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
  }, [transactions, filterType, filterMonth, filterYear, filterCategory, searchTerm]);

  const filteredTotals = useMemo(() => {
    const income = filteredTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const expense = filteredTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    return { income, expense, net: income - expense };
  }, [filteredTransactions]);

  const resetForm = () => {
    setEditingId(null);
    setType("expense");
    setAmount("");
    setCategory("");
    setDescription("");
    setDate(toInputDateValue(new Date()));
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

    if (!date) {
      setFormError("Please select a transaction date.");
      return;
    }

    const payload = {
      type,
      amount: numAmount,
      category: category.trim(),
      description: description.trim(),
      date: toIsoNoon(date),
    };

    setSubmitting(true);
    try {
      if (editingId) {
        await api.updateTransaction(token, editingId, payload, onUnauthorized);
        onNotify("Transaction updated successfully!", "success");
      } else {
        await api.addTransaction(token, payload, onUnauthorized);
        onNotify("Transaction added successfully!", "success");
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setFormError(err.message || "Could not save transaction");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setType(item.type);
    setAmount(String(item.amount));
    setCategory(item.category || "");
    setDescription(item.description || "");
    setDate(toInputDateValue(item.date || item.createdAt));
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this transaction?")) return;
    setDeletingId(id);
    try {
      await api.deleteTransaction(token, id, onUnauthorized);
      if (editingId === id) resetForm();
      onNotify("Transaction deleted successfully!", "success");
      await onRefresh();
    } catch (err) {
      onNotify(err.message || "Could not delete transaction", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setFilterType("all");
    setFilterMonth("all");
    setFilterYear("all");
    setFilterCategory("all");
  };

  return (
    <div className="section-stack">
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p className="page-subtitle">
            Add, edit, search, and filter your income and expenses across all months.
          </p>
        </div>
      </div>

      <div className="content-grid">
        {/* Add / Edit Transaction Form */}
        <form className="panel form-panel" onSubmit={handleSubmit} noValidate>
          <div className="panel-header">
            <h2>{editingId ? "Edit Transaction" : "Add Transaction"}</h2>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}
          </div>

          {formError && <div className="alert alert-error">{formError}</div>}

          <div className="form-group">
            <label htmlFor="tx-type">Transaction Type</label>
            <select
              id="tx-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="tx-amount">Amount (₹)</label>
            <input
              id="tx-amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 1250"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="tx-category">Category</label>
            <input
              id="tx-category"
              list="tx-category-options"
              placeholder="e.g. Food & Dining, Salary, Rent"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
            <datalist id="tx-category-options">
              {categorySuggestions.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div className="form-group">
            <label htmlFor="tx-date">Date</label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="tx-desc">Description</label>
            <input
              id="tx-desc"
              type="text"
              placeholder="Optional note (e.g. Grocery run)"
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
              ? "Update Transaction"
              : "Add Transaction"}
          </button>
        </form>

        {/* Transactions List & Filters */}
        <section className="panel">
          <div className="panel-header wrap-header">
            <div>
              <h2>Transaction History</h2>
              <p className="panel-subtitle">
                Showing {filteredTransactions.length} of {transactions.length} records
              </p>
            </div>
            {(searchTerm ||
              filterType !== "all" ||
              filterMonth !== "all" ||
              filterYear !== "all" ||
              filterCategory !== "all") && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={clearFilters}
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="filters-bar">
            <div className="search-input-wrap">
              <IconSearch size={16} />
              <input
                type="search"
                aria-label="Search transactions by category or description"
                placeholder="Search category or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter by type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>

            <select
              aria-label="Filter by month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
            >
              <option value="all">All Months</option>
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by year"
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
            >
              <option value="all">All Years</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {allFilterCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="filtered-strip">
            <span>
              Income: <strong className="positive">{formatCurrency(filteredTotals.income)}</strong>
            </span>
            <span>
              Expenses: <strong className="negative">{formatCurrency(filteredTotals.expense)}</strong>
            </span>
            <span>
              Net:{" "}
              <strong className={filteredTotals.net >= 0 ? "accent" : "negative"}>
                {formatCurrency(filteredTotals.net)}
              </strong>
            </span>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="empty-state">
              <p>
                {transactions.length === 0
                  ? "No transactions recorded yet. Use the form on the left to add your first one."
                  : "No transactions match your current search or filters."}
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((item) => (
                    <tr key={item._id}>
                      <td className="nowrap">
                        {formatDateDisplay(item.date || item.createdAt)}
                      </td>
                      <td>
                        <span className={`badge ${item.type === "income" ? "badge-green" : "badge-blue"}`}>
                          {item.category}
                        </span>
                      </td>
                      <td>{item.description || "—"}</td>
                      <td className="nowrap">
                        <strong className={item.type === "income" ? "positive" : "negative"}>
                          {item.type === "income" ? "+" : "-"}
                          {formatCurrency(item.amount)}
                        </strong>
                      </td>
                      <td className="nowrap">
                        <div className="row-actions">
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
                            disabled={deletingId === item._id}
                            onClick={() => handleDelete(item._id)}
                          >
                            {deletingId === item._id ? "..." : "Delete"}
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
