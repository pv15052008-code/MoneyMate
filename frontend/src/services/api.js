const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, { method = "GET", body, token, onUnauthorized } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      "Unable to reach the MoneyMate server. Please make sure the backend is running."
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (response.status === 401 && token) {
    onUnauthorized?.();
    throw new Error(data.message || "Session expired. Please log in again.");
  }

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

export const api = {
  // Auth
  register: (payload) =>
    request("/auth/register", { method: "POST", body: payload }),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: payload }),
  getMe: (token, onUnauthorized) =>
    request("/auth/me", { token, onUnauthorized }),

  // Dashboard
  getDashboardSummary: (token, onUnauthorized) =>
    request("/dashboard/summary", { token, onUnauthorized }),

  // Transactions
  getTransactions: (token, onUnauthorized) =>
    request("/transactions", { token, onUnauthorized }),
  addTransaction: (token, payload, onUnauthorized) =>
    request("/transactions", { method: "POST", body: payload, token, onUnauthorized }),
  updateTransaction: (token, id, payload, onUnauthorized) =>
    request(`/transactions/${id}`, {
      method: "PUT",
      body: payload,
      token,
      onUnauthorized,
    }),
  deleteTransaction: (token, id, onUnauthorized) =>
    request(`/transactions/${id}`, { method: "DELETE", token, onUnauthorized }),

  // Categories
  getCategories: (token, onUnauthorized) =>
    request("/categories", { token, onUnauthorized }),
  addCategory: (token, payload, onUnauthorized) =>
    request("/categories", { method: "POST", body: payload, token, onUnauthorized }),
  updateCategory: (token, id, payload, onUnauthorized) =>
    request(`/categories/${id}`, {
      method: "PUT",
      body: payload,
      token,
      onUnauthorized,
    }),
  deleteCategory: (token, id, onUnauthorized) =>
    request(`/categories/${id}`, { method: "DELETE", token, onUnauthorized }),

  // Budgets
  getBudgets: (token, onUnauthorized) =>
    request("/budgets", { token, onUnauthorized }),
  addBudget: (token, payload, onUnauthorized) =>
    request("/budgets", { method: "POST", body: payload, token, onUnauthorized }),
  updateBudget: (token, id, payload, onUnauthorized) =>
    request(`/budgets/${id}`, {
      method: "PUT",
      body: payload,
      token,
      onUnauthorized,
    }),
  deleteBudget: (token, id, onUnauthorized) =>
    request(`/budgets/${id}`, { method: "DELETE", token, onUnauthorized }),

  // Savings Goals
  getSavingsGoals: (token, onUnauthorized) =>
    request("/savings-goals", { token, onUnauthorized }),
  addSavingsGoal: (token, payload, onUnauthorized) =>
    request("/savings-goals", {
      method: "POST",
      body: payload,
      token,
      onUnauthorized,
    }),
  updateSavingsGoal: (token, id, payload, onUnauthorized) =>
    request(`/savings-goals/${id}`, {
      method: "PUT",
      body: payload,
      token,
      onUnauthorized,
    }),
  deleteSavingsGoal: (token, id, onUnauthorized) =>
    request(`/savings-goals/${id}`, { method: "DELETE", token, onUnauthorized }),

  // Recurring Transactions
  getRecurringTransactions: (token, onUnauthorized) =>
    request("/recurring-transactions", { token, onUnauthorized }),
  addRecurringTransaction: (token, payload, onUnauthorized) =>
    request("/recurring-transactions", {
      method: "POST",
      body: payload,
      token,
      onUnauthorized,
    }),
  updateRecurringTransaction: (token, id, payload, onUnauthorized) =>
    request(`/recurring-transactions/${id}`, {
      method: "PUT",
      body: payload,
      token,
      onUnauthorized,
    }),
  deleteRecurringTransaction: (token, id, onUnauthorized) =>
    request(`/recurring-transactions/${id}`, {
      method: "DELETE",
      token,
      onUnauthorized,
    }),
};
