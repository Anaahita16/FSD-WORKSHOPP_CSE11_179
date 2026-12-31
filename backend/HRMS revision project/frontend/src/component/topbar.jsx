import { Search, Plus, LogOut } from "lucide-react";
import { useAuth } from "../context/useAuth";

export default function Topbar({ onAddEmployee, globalSearch, setGlobalSearch }) {
  const { user, isAdminOrHR, logout } = useAuth();

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-title">
        <span>Welcome back, {user?.name || "User"}</span>
        <p>Here is what's happening with your organisation today.</p>
      </div>

      <div className="topbar-actions">
        <div className="search-box">
          <Search size={18} />
          <input
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Quick search..."
          />
          <kbd>{(user?.role || "employee").toUpperCase()}</kbd>
        </div>

        {isAdminOrHR && (
          <button className="add-button" onClick={onAddEmployee}>
            <Plus size={18} />
            Add Employee
          </button>
        )}

        <div className="topbar-user">
          <div className="avatar">{initials}</div>
          <button
            type="button"
            className="icon-button"
            title="Sign out"
            onClick={logout}
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
