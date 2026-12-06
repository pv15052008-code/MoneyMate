export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const SUGGESTED_CATEGORIES = {
  expense: [
    "Food & Dining",
    "Groceries",
    "Rent & Housing",
    "Utilities",
    "Transport",
    "Shopping",
    "Healthcare",
    "Entertainment",
    "Education",
    "Other",
  ],
  income: [
    "Salary",
    "Freelance",
    "Business",
    "Investments",
    "Bonus",
    "Gift",
    "Other",
  ],
};

export const CHART_COLORS = [
  "#2563eb",
  "#0ea5e9",
  "#14b8a6",
  "#6366f1",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#10b981",
  "#ec4899",
  "#64748b",
];

export function formatCurrency(value, currencySymbol = "₹") {
  const num = Number(value) || 0;
  const isNegative = num < 0;
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString("en-IN", {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${isNegative ? "-" : ""}${currencySymbol}${formatted}`;
}

export function getDateParts(dateInput) {
  if (!dateInput) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      dateObj: now,
    };
  }

  // Handle pure YYYY-MM-DD strings without timezone drift
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split("-").map(Number);
    return {
      year: y,
      month: m,
      day: d,
      dateObj: new Date(y, m - 1, d, 12, 0, 0),
    };
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      dateObj: now,
    };
  }

  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth() + 1,
    day: parsed.getDate(),
    dateObj: parsed,
  };
}

export function toInputDateValue(dateInput) {
  const { year, month, day } = getDateParts(dateInput);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function toIsoNoon(dateString) {
  if (!dateString) return new Date().toISOString();
  const { year, month, day } = getDateParts(dateString);
  return new Date(year, month - 1, day, 12, 0, 0).toISOString();
}

export function formatDateDisplay(dateInput) {
  if (!dateInput) return "—";
  const { dateObj } = getDateParts(dateInput);
  return dateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getAvailableYears(transactions = [], budgets = []) {
  const currentYear = new Date().getFullYear();
  const years = new Set([currentYear]);

  transactions.forEach((t) => {
    if (t.date || t.createdAt) {
      years.add(getDateParts(t.date || t.createdAt).year);
    }
  });

  budgets.forEach((b) => {
    if (b.year) years.add(Number(b.year));
  });

  return Array.from(years).sort((a, b) => b - a);
}

export function calculateMonthlySummary(transactions = [], month, year) {
  const filtered = transactions.filter((t) => {
    const parts = getDateParts(t.date || t.createdAt);
    return parts.month === Number(month) && parts.year === Number(year);
  });

  const income = filtered
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const expense = filtered
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const savings = income - expense;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;

  return {
    month: Number(month),
    year: Number(year),
    income,
    expense,
    savings,
    savingsRate,
    count: filtered.length,
    transactions: filtered,
  };
}

export function calculatePreviousMonthComparison(transactions = [], month, year) {
  const m = Number(month);
  const y = Number(year);
  const prevMonth = m === 1 ? 12 : m - 1;
  const prevYear = m === 1 ? y - 1 : y;

  const current = calculateMonthlySummary(transactions, m, y);
  const previous = calculateMonthlySummary(transactions, prevMonth, prevYear);

  const pctDelta = (curr, prev) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return ((curr - prev) / prev) * 100;
  };

  return {
    selected: current,
    previous,
    incomeDiff: current.income - previous.income,
    expenseDiff: current.expense - previous.expense,
    savingsDiff: current.savings - previous.savings,
    incomePctChange: pctDelta(current.income, previous.income),
    expensePctChange: pctDelta(current.expense, previous.expense),
  };
}

export function calculateYearlySummary(transactions = [], year) {
  const y = Number(year);
  const months = SHORT_MONTH_NAMES.map((label, idx) => {
    const m = idx + 1;
    const summary = calculateMonthlySummary(transactions, m, y);
    return {
      month: m,
      label,
      fullName: MONTH_NAMES[idx],
      income: summary.income,
      expense: summary.expense,
      savings: summary.savings,
      count: summary.count,
    };
  });

  const income = months.reduce((sum, m) => sum + m.income, 0);
  const expense = months.reduce((sum, m) => sum + m.expense, 0);
  const savings = income - expense;
  const count = months.reduce((sum, m) => sum + m.count, 0);
  const activeMonths = months.filter((m) => m.count > 0).length || 1;

  return {
    year: y,
    months,
    income,
    expense,
    savings,
    savingsRate: income > 0 ? (savings / income) * 100 : 0,
    count,
    avgMonthlyIncome: income / activeMonths,
    avgMonthlyExpense: expense / activeMonths,
  };
}

export function calculateCategoryBreakdown(transactions = [], type = "expense") {
  const filtered = transactions.filter((t) => t.type === type);
  const total = filtered.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const grouped = new Map();
  filtered.forEach((t) => {
    const name = (t.category || "Uncategorized").trim();
    const existing = grouped.get(name) || { name, value: 0, count: 0 };
    existing.value += Number(t.amount || 0);
    existing.count += 1;
    grouped.set(name, existing);
  });

  return Array.from(grouped.values())
    .sort((a, b) => b.value - a.value)
    .map((item, idx) => ({
      ...item,
      percentage: total > 0 ? (item.value / total) * 100 : 0,
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }));
}

export function calculateBudgetUsage(budgets = [], transactions = [], month, year) {
  const monthlyExpenses = transactions.filter((t) => {
    if (t.type !== "expense") return false;
    const parts = getDateParts(t.date || t.createdAt);
    return parts.month === Number(month) && parts.year === Number(year);
  });

  return budgets
    .filter((b) => Number(b.month) === Number(month) && Number(b.year) === Number(year))
    .map((budget) => {
      const normalizedBudgetCat = (budget.category || "").trim().toLowerCase();
      const spent = monthlyExpenses
        .filter((t) => (t.category || "").trim().toLowerCase() === normalizedBudgetCat)
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

      const limit = Number(budget.amount || 0);
      const remaining = limit - spent;
      const percentage = limit > 0 ? (spent / limit) * 100 : 0;
      const isOver = spent > limit;
      const isWarning = !isOver && percentage >= 80;

      return {
        ...budget,
        spent,
        remaining,
        percentage,
        isOver,
        isWarning,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

export function calculateNextRecurringDate(dateInput, frequency) {
  const { dateObj } = getDateParts(dateInput);
  const next = new Date(dateObj);

  switch (frequency) {
    case "daily":
      next.setDate(next.getDate() + 1);
      break;
    case "weekly":
      next.setDate(next.getDate() + 7);
      break;
    case "yearly":
      next.setFullYear(next.getFullYear() + 1);
      break;
    case "monthly":
    default:
      next.setMonth(next.getMonth() + 1);
      break;
  }

  return next.toISOString();
}
