import { useState } from "react";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/useAuth";
import Sidebar from "./component/sidebar";
import Topbar from "./component/topbar";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/employee";
import Departments from "./pages/department";
import Attendance from "./pages/Attendance";
import Leaves from "./pages/Leaves";
import Payroll from "./pages/Payroll";
import Settings from "./pages/Settings";
import AuthPage from "./pages/AuthPage";
import "./App.css";

function Workspace() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState("dashboard");
  const [globalSearch, setGlobalSearch] = useState("");

  if (loading) {
    return (
      <div className="auth-shell">
        <div className="auth-card" style={{ textAlign: "center" }}>
          <p className="muted">Loading ÉLAN HR Workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  function handleSearchChange(value) {
    setGlobalSearch(value);
    if (value.trim() && activePage === "dashboard") {
      setActivePage("employees");
    }
  }

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

      <main className="main-area">
        <Topbar
          onAddEmployee={() => setActivePage("employees")}
          globalSearch={globalSearch}
          setGlobalSearch={handleSearchChange}
        />

        {activePage === "dashboard" && <Dashboard onNavigate={setActivePage} />}
        {activePage === "employees" && (
          <Employees search={globalSearch} onSearchChange={setGlobalSearch} />
        )}
        {activePage === "departments" && <Departments />}
        {activePage === "attendance" && <Attendance />}
        {activePage === "leaves" && <Leaves />}
        {activePage === "payroll" && <Payroll />}
        {activePage === "settings" && <Settings />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Workspace />
    </AuthProvider>
  );
}