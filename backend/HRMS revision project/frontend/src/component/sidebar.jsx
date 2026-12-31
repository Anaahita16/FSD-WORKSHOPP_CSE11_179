import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarCheck,
  CalendarDays,
  Wallet,
  Settings,
  LogOut,
  UserRound
} from "lucide-react";
import { useAuth } from "../context/useAuth";

export default function Sidebar({ activePage, setActivePage }) {
  const { user, isAdminOrHR, logout } = useAuth();

  const menuItems = [
    { label: "Dashboard", icon: LayoutDashboard, id: "dashboard" },
    isAdminOrHR
      ? { label: "Employees", icon: Users, id: "employees" }
      : { label: "My Profile", icon: UserRound, id: "employees" },
    { label: "Departments", icon: Building2, id: "departments" },
    { label: "Attendance", icon: CalendarCheck, id: "attendance" },
    { label: "Leave Management", icon: CalendarDays, id: "leaves" },
    { label: "Payroll", icon: Wallet, id: "payroll" }
  ];

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">É</div>
        <div>
          <h2>ÉLAN HR</h2>
          <span>PEOPLE MANAGEMENT</span>
        </div>
      </div>

      <p className="menu-heading">WORKSPACE</p>

      <nav className="side-nav">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? "active" : ""}`}
              onClick={() => setActivePage(item.id)}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <button
          className={`nav-item ${activePage === "settings" ? "active" : ""}`}
          onClick={() => setActivePage("settings")}
        >
          <Settings size={19} />
          <span>{user?.role === "admin" ? "Settings & RBAC" : "Settings"}</span>
        </button>

        <div className="sidebar-profile">
          <div className="avatar">{initials}</div>
          <div className="profile-info">
            <strong>{user?.name || "User"}</strong>
            <span>{(user?.role || "employee").toUpperCase()}</span>
          </div>
          <button
            type="button"
            className="icon-button"
            title="Sign out"
            onClick={logout}
          >
            <LogOut size={17} className="logout-icon" />
          </button>
        </div>
      </div>
    </aside>
  );
}
