import { useMemo, useState } from "react";
import { api } from "../services/api";
import { formatCurrency, formatDateDisplay, toInputDateValue, toIsoNoon } from "../utils/finance";

export default function SavingsGoalsSection({
  token,
  savingsGoals,
  onRefresh,
  onUnauthorized,
  onNotify,
}) {
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [savedAmount, setSavedAmount] = useState("0");
  const [deadline, setDeadline] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [updatingGoalId, setUpdatingGoalId] = useState(null);
  const [addAmounts, setAddAmounts] = useState({});
  const [formError, setFormError] = useState("");

  const stats = useMemo(() => {
    const totalTarget = savingsGoals.reduce(
      (sum, g) => sum + Number(g.targetAmount || 0),
      0
    );
    const totalSaved = savingsGoals.reduce(
      (sum, g) => sum + Number(g.savedAmount || 0),
      0
    );
    const completed = savingsGoals.filter(
      (g) => Number(g.savedAmount || 0) >= Number(g.targetAmount || 0)
    ).length;
    const overallPct = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

    return { totalTarget, totalSaved, completed, overallPct };
  }, [savingsGoals]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setTargetAmount("");
    setSavedAmount("0");
    setDeadline("");
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const numTarget = Number(targetAmount);
    const numSaved = Number(savedAmount || 0);

    if (!title.trim()) {
      setFormError("Please enter a goal title.");
      return;
    }
    if (!Number.isFinite(numTarget) || numTarget <= 0) {
      setFormError("Target amount must be greater than 0.");
      return;
    }
    if (!Number.isFinite(numSaved) || numSaved < 0) {
      setFormError("Saved amount cannot be negative.");
      return;
    }

    const payload = {
      title: title.trim(),
      targetAmount: numTarget,
      savedAmount: numSaved,
      deadline: deadline ? toIsoNoon(deadline) : undefined,
    };

    setSubmitting(true);
    try {
      if (editingId) {
        await api.updateSavingsGoal(token, editingId, payload, onUnauthorized);
        onNotify("Savings goal updated!", "success");
      } else {
        await api.addSavingsGoal(token, payload, onUnauthorized);
        onNotify("Savings goal created!", "success");
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setFormError(err.message || "Could not save savings goal");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddContribution = async (goal) => {
    const raw = addAmounts[goal._id];
    const delta = Number(raw);
    if (!Number.isFinite(delta) || delta <= 0) {
      onNotify("Enter a positive amount to add to this goal.", "error");
      return;
    }

    setUpdatingGoalId(goal._id);
    try {
      const updatedSaved = Number(goal.savedAmount || 0) + delta;
      await api.updateSavingsGoal(
        token,
        goal._id,
        { savedAmount: updatedSaved },
        onUnauthorized
      );
      setAddAmounts((prev) => ({ ...prev, [goal._id]: "" }));
      onNotify(`Added ${formatCurrency(delta)} to "${goal.title}"!`, "success");
      await onRefresh();
    } catch (err) {
      onNotify(err.message || "Could not update saved amount", "error");
    } finally {
      setUpdatingGoalId(null);
    }
  };

  const handleEdit = (goal) => {
    setEditingId(goal._id);
    setTitle(goal.title);
    setTargetAmount(String(goal.targetAmount));
    setSavedAmount(String(goal.savedAmount ?? 0));
    setDeadline(goal.deadline ? toInputDateValue(goal.deadline) : "");
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this savings goal?")) return;
    setUpdatingGoalId(id);
    try {
      await api.deleteSavingsGoal(token, id, onUnauthorized);
      if (editingId === id) resetForm();
      onNotify("Savings goal deleted.", "success");
      await onRefresh();
    } catch (err) {
      onNotify(err.message || "Could not delete savings goal", "error");
    } finally {
      setUpdatingGoalId(null);
    }
  };

  return (
    <div className="section-stack">
      <div className="page-header">
        <div>
          <h1>Savings Goals</h1>
          <p className="page-subtitle">
            Create financial milestones, add contributions, and track target deadlines.
          </p>
        </div>
      </div>

      <section className="summary-grid">
        <div className="summary-card">
          <span className="summary-label">Total Saved</span>
          <strong className="summary-value positive">
            {formatCurrency(stats.totalSaved)}
          </strong>
          <span className="summary-meta">{savingsGoals.length} active goal(s)</span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Combined Target</span>
          <strong className="summary-value accent">
            {formatCurrency(stats.totalTarget)}
          </strong>
          <span className="summary-meta">Total target amount</span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Overall Progress</span>
          <strong className="summary-value">{stats.overallPct.toFixed(1)}%</strong>
          <span className="summary-meta">Across all savings goals</span>
        </div>

        <div className="summary-card">
          <span className="summary-label">Completed Goals</span>
          <strong className="summary-value positive">{stats.completed}</strong>
          <span className="summary-meta">100% funded</span>
        </div>
      </section>

      <div className="content-grid">
        <form className="panel form-panel" onSubmit={handleSubmit} noValidate>
          <div className="panel-header">
            <h2>{editingId ? "Edit Savings Goal" : "Create Savings Goal"}</h2>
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
            <label htmlFor="goal-title">Goal Title</label>
            <input
              id="goal-title"
              type="text"
              placeholder="e.g. Emergency Fund, New Laptop"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="goal-target">Target Amount (₹)</label>
            <input
              id="goal-target"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 50000"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="goal-saved">Saved Amount (₹)</label>
            <input
              id="goal-saved"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={savedAmount}
              onChange={(e) => setSavedAmount(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="goal-deadline">Target Deadline (optional)</label>
            <input
              id="goal-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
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
              ? "Update Savings Goal"
              : "Create Savings Goal"}
          </button>
        </form>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Your Goals</h2>
              <p className="panel-subtitle">
                Add funds anytime or edit goal targets.
              </p>
            </div>
          </div>

          {savingsGoals.length === 0 ? (
            <div className="empty-state">
              <p>
                No savings goals yet. Create a goal to start building your savings
                progress!
              </p>
            </div>
          ) : (
            <div className="cards-list">
              {savingsGoals.map((goal) => {
                const target = Number(goal.targetAmount || 0);
                const saved = Number(goal.savedAmount || 0);
                const remaining = Math.max(0, target - saved);
                const pct = target > 0 ? Math.min(100, (saved / target) * 100) : 0;
                const isDone = saved >= target && target > 0;

                return (
                  <div className="goal-card" key={goal._id}>
                    <div className="goal-card-top">
                      <div>
                        <div className="goal-title-row">
                          <h3>{goal.title}</h3>
                          {isDone && <span className="badge badge-green">Achieved</span>}
                        </div>
                        <p className="goal-meta">
                          Saved <strong>{formatCurrency(saved)}</strong> of{" "}
                          <strong>{formatCurrency(target)}</strong>
                          {goal.deadline
                            ? ` · Deadline: ${formatDateDisplay(goal.deadline)}`
                            : " · No deadline set"}
                        </p>
                      </div>
                      <div className="row-actions">
                        <span className="badge badge-blue">{pct.toFixed(1)}%</span>
                        <button
                          type="button"
                          className="btn btn-sm btn-soft-blue"
                          onClick={() => handleEdit(goal)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger-soft"
                          disabled={updatingGoalId === goal._id}
                          onClick={() => handleDelete(goal._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    <div className="progress-track lg">
                      <div
                        className={`progress-fill ${isDone ? "success" : ""}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="goal-card-bottom">
                      <span className="goal-remaining">
                        {isDone
                          ? "Target reached!"
                          : `${formatCurrency(remaining)} left to reach goal`}
                      </span>

                      <div className="inline-fund-form">
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          aria-label={`Add funds to ${goal.title}`}
                          placeholder="+ Add ₹"
                          value={addAmounts[goal._id] || ""}
                          onChange={(e) =>
                            setAddAmounts((prev) => ({
                              ...prev,
                              [goal._id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          disabled={updatingGoalId === goal._id}
                          onClick={() => handleAddContribution(goal)}
                        >
                          {updatingGoalId === goal._id ? "Updating..." : "Add Funds"}
                        </button>
                      </div>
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
