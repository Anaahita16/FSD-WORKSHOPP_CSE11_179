
import { Search, Bell, ChevronDown, Plus } from "lucide-react";

export default function Topbar({ onAddEmployee }) {
  return (
    <header className="topbar">
      <div className="topbar-title">
        <span>Welcome back, Admin</span>
        <p>Here is what's happening with your organisation today.</p>
      </div>

      <div className="topbar-actions">
        <div className="search-box">
          <Search size={18} />
          <input placeholder="Search anything..." />
          <kbd>⌘ K</kbd>
        </div>

        <button className="icon-button" aria-label="Notifications">
          <Bell size={19} />
          <span className="notification-dot"></span>
        </button>

        <button className="add-button" onClick={onAddEmployee}>
          <Plus size={18} />
          Add Employee
        </button>

        <div className="topbar-user">
          <div className="avatar">A</div>
          <ChevronDown size={16} />
        </div>
      </div>
    </header>
  );
}
