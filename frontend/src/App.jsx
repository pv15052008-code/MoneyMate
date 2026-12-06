import { useCallback, useEffect, useState } from "react";
import "./App.css";
import AnalyticsSection from "./components/AnalyticsSection";
import AuthPage from "./components/AuthPage";
import BudgetsSection from "./components/BudgetsSection";
import { IconMenu, IconRefresh } from "./components/Icons";
import OverviewSection from "./components/OverviewSection";
import RecurringSection from "./components/RecurringSection";
import SavingsGoalsSection from "./components/SavingsGoalsSection";
import SettingsSection from "./components/SettingsSection";
import Sidebar from "./components/Sidebar";
import { NAV_ITEMS } from "./constants/nav";
import TransactionsSection from "./components/TransactionsSection";
import { api } from "./services/api";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [summary, setSummary] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [savingsGoals, setSavingsGoals] = useState([]);
  const [recurringTransactions, setRecurringTransactions] = useState([]);

  const [loadedToken, setLoadedToken] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState(null);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setSummary({});
    setTransactions([]);
    setCategories([]);
    setBudgets([]);
    setSavingsGoals([]);
    setRecurringTransactions([]);
    setLoadedToken("");
    setLoadError("");
    setActiveTab("overview");
    setMobileMenuOpen(false);
  }, []);

  const notify = useCallback((text, kind = "info") => {
    setToast({ text, kind, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => {
      setToast(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchAllData = useCallback(
    async (authToken) => {
      const [
        meData,
        summaryData,
        txData,
        catData,
        budgetData,
        goalData,
        recurringData,
      ] = await Promise.all([
        api.getMe(authToken, handleLogout),
        api.getDashboardSummary(authToken, handleLogout),
        api.getTransactions(authToken, handleLogout),
        api.getCategories(authToken, handleLogout),
        api.getBudgets(authToken, handleLogout),
        api.getSavingsGoals(authToken, handleLogout),
        api.getRecurringTransactions(authToken, handleLogout),
      ]);

      return {
        me: meData.user || null,
        summary: summaryData || {},
        transactions: Array.isArray(txData) ? txData : txData.transactions || [],
        categories: catData.categories || [],
        budgets: budgetData.budgets || [],
        savingsGoals: goalData.goals || [],
        recurringTransactions: recurringData.recurring || [],
      };
    },
    [handleLogout]
  );

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const data = await fetchAllData(token);
        if (cancelled) return;
        if (data.me) {
          setUser(data.me);
          localStorage.setItem("user", JSON.stringify(data.me));
        }
        setSummary(data.summary);
        setTransactions(data.transactions);
        setCategories(data.categories);
        setBudgets(data.budgets);
        setSavingsGoals(data.savingsGoals);
        setRecurringTransactions(data.recurringTransactions);
        setLoadError("");
        setLoadedToken(token);
      } catch (err) {
        if (cancelled) return;
        setLoadError(err.message || "Unable to load dashboard data");
        setLoadedToken(token);
      }
    };

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [token, fetchAllData]);

  const handleRefresh = useCallback(async () => {
    if (!token) return;
    setRefreshing(true);
    setLoadError("");
    try {
      const data = await fetchAllData(token);
      if (data.me) {
        setUser(data.me);
        localStorage.setItem("user", JSON.stringify(data.me));
      }
      setSummary(data.summary);
      setTransactions(data.transactions);
      setCategories(data.categories);
      setBudgets(data.budgets);
      setSavingsGoals(data.savingsGoals);
      setRecurringTransactions(data.recurringTransactions);
      setLoadedToken(token);
    } catch (err) {
      setLoadError(err.message || "Unable to refresh dashboard data");
    } finally {
      setRefreshing(false);
    }
  }, [token, fetchAllData]);

  const handleLoginSuccess = (newToken, userInfo) => {
    localStorage.setItem("token", newToken);
    if (userInfo) {
      localStorage.setItem("user", JSON.stringify(userInfo));
      setUser(userInfo);
    }
    setLoadError("");
    setToken(newToken);
  };

  if (!token) {
    return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }

  const isInitialLoading = loadedToken !== token;
  const activeItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="app-layout">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <IconMenu />
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-app">MoneyMate</span>
              <span className="topbar-sep">/</span>
              <strong>{activeItem.label}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleRefresh}
              disabled={refreshing || isInitialLoading}
            >
              <IconRefresh size={15} />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
            <button
              type="button"
              className="btn btn-danger-soft btn-sm topbar-logout"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <main className="main-content">
          {toast && (
            <div className={`alert alert-${toast.kind} toast-banner`} role="status">
              <span>{toast.text}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          )}

          {loadError && (
            <div className="alert alert-error alert-row" role="alert">
              <span>{loadError}</span>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={handleRefresh}
              >
                Retry
              </button>
            </div>
          )}

          {isInitialLoading ? (
            <div className="loading-state">
              <div className="spinner" />
              <p>Loading your MoneyMate dashboard...</p>
            </div>
          ) : (
            <>
              {activeTab === "overview" && (
                <OverviewSection
                  summary={summary}
                  transactions={transactions}
                  budgets={budgets}
                  savingsGoals={savingsGoals}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === "transactions" && (
                <TransactionsSection
                  token={token}
                  transactions={transactions}
                  categories={categories}
                  onRefresh={handleRefresh}
                  onUnauthorized={handleLogout}
                  onNotify={notify}
                />
              )}

              {activeTab === "budgets" && (
                <BudgetsSection
                  token={token}
                  budgets={budgets}
                  transactions={transactions}
                  categories={categories}
                  onRefresh={handleRefresh}
                  onUnauthorized={handleLogout}
                  onNotify={notify}
                />
              )}

              {activeTab === "savings" && (
                <SavingsGoalsSection
                  token={token}
                  savingsGoals={savingsGoals}
                  onRefresh={handleRefresh}
                  onUnauthorized={handleLogout}
                  onNotify={notify}
                />
              )}

              {activeTab === "recurring" && (
                <RecurringSection
                  token={token}
                  recurringTransactions={recurringTransactions}
                  categories={categories}
                  onRefresh={handleRefresh}
                  onUnauthorized={handleLogout}
                  onNotify={notify}
                />
              )}

              {activeTab === "analytics" && (
                <AnalyticsSection transactions={transactions} />
              )}

              {activeTab === "settings" && (
                <SettingsSection
                  token={token}
                  user={user}
                  categories={categories}
                  transactions={transactions}
                  onRefresh={handleRefresh}
                  onUnauthorized={handleLogout}
                  onNotify={notify}
                  onLogout={handleLogout}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
