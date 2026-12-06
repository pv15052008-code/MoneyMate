import { useState } from "react";
import { api } from "../services/api";
import { formatDateDisplay } from "../utils/finance";

export default function SettingsSection({
  token,
  user,
  categories,
  transactions,
  onRefresh,
  onUnauthorized,
  onNotify,
  onLogout,
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formError, setFormError] = useState("");

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setType("expense");
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Please enter a category name.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = { name: name.trim(), type };
      if (editingId) {
        await api.updateCategory(token, editingId, payload, onUnauthorized);
        onNotify("Category updated!", "success");
      } else {
        await api.addCategory(token, payload, onUnauthorized);
        onNotify("Category added!", "success");
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setFormError(err.message || "Could not save category");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (cat) => {
    setEditingId(cat._id);
    setName(cat.name);
    setType(cat.type);
    setFormError("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this custom category?")) return;
    setDeletingId(id);
    try {
      await api.deleteCategory(token, id, onUnauthorized);
      if (editingId === id) resetForm();
      onNotify("Category deleted.", "success");
      await onRefresh();
    } catch (err) {
      onNotify(err.message || "Could not delete category", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    if (!transactions.length) {
      onNotify("No transactions available to export.", "error");
      return;
    }

    const headers = ["Date", "Type", "Category", "Amount", "Description"];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = transactions.map((t) => [
      formatDateDisplay(t.date || t.createdAt),
      t.type,
      t.category,
      t.amount,
      t.description || "",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.map(escapeCsv).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `moneymate-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify("Transactions exported as CSV.", "success");
  };

  return (
    <div className="section-stack">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="page-subtitle">
            Manage your account profile, custom categories, and data exports.
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        {/* Account Profile Card */}
        <section className="panel">
          <div className="panel-header">
            <h2>Account Profile</h2>
          </div>

          <div className="profile-details">
            <div className="profile-row">
              <span>Full Name</span>
              <strong>{user?.name || "—"}</strong>
            </div>
            <div className="profile-row">
              <span>Email Address</span>
              <strong>{user?.email || "—"}</strong>
            </div>
            <div className="profile-row">
              <span>Member Since</span>
              <strong>
                {user?.createdAt ? formatDateDisplay(user.createdAt) : "Active"}
              </strong>
            </div>
            <div className="profile-row">
              <span>Recorded Transactions</span>
              <strong>{transactions.length}</strong>
            </div>
          </div>

          <div className="settings-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleExportCsv}
            >
              Export Transactions (CSV)
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onLogout}
            >
              Logout
            </button>
          </div>
        </section>

        {/* Custom Category Management */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Custom Categories</h2>
              <p className="panel-subtitle">
                Saved categories appear as quick suggestions in transaction and budget forms.
              </p>
            </div>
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

          <form className="inline-category-form" onSubmit={handleSubmit} noValidate>
            <input
              type="text"
              aria-label="Category name"
              placeholder="Category name (e.g. Subscriptions)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <select
              aria-label="Category type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Update" : "Add"}
            </button>
          </form>

          {formError && <div className="alert alert-error">{formError}</div>}

          {categories.length === 0 ? (
            <div className="empty-state compact">
              <p>No custom categories created yet. Default category suggestions remain available.</p>
            </div>
          ) : (
            <div className="category-list">
              {categories.map((cat) => (
                <div className="category-item" key={cat._id}>
                  <div className="category-item-left">
                    <span
                      className={`badge ${
                        cat.type === "income" ? "badge-green" : "badge-blue"
                      }`}
                    >
                      {cat.type}
                    </span>
                    <strong>{cat.name}</strong>
                  </div>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-sm btn-soft-blue"
                      onClick={() => handleEdit(cat)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-soft"
                      disabled={deletingId === cat._id}
                      onClick={() => handleDelete(cat._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
