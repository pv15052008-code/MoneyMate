import { NAV_ITEMS } from "../constants/nav";
import { IconClose, IconLogout } from "./Icons";

export default function Sidebar({
  activeTab,
  onSelectTab,
  user,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) {
  const initials = (user?.name || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="brand-badge">M</span>
            <span className="brand-title">
              Money<span>Mate</span>
            </span>
          </div>
          <button
            type="button"
            className="icon-btn mobile-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <IconClose />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? "active" : ""}`}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <strong>{user?.name || "MoneyMate User"}</strong>
              <span>{user?.email || ""}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-danger-soft btn-full logout-btn"
            onClick={onLogout}
          >
            <IconLogout size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
