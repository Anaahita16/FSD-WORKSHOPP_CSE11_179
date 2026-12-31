import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  CalendarClock,
  Wallet,
  ArrowRight,
  Building2
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

const DEPT_COLORS = ["#765A83", "#B57991", "#6F947C", "#B78C60", "#6F87A5", "#9A7AA0"];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

export default function Dashboard({ onNavigate }) {
  const { user, employee, isAdminOrHR } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadStats() {
      try {
        const { data } = await api.get("/dashboard/stats");
        if (active) setStats(data.stats);
      } catch (err) {
        if (active) setError(err.response?.data?.message || "Failed to load dashboard stats");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="dashboard">
        <div className="panel">Loading dashboard analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard">
        <div className="auth-alert error">{error}</div>
      </div>
    );
  }

  const departmentData = (stats?.departments || []).filter((d) => d.count > 0);
  const pieData = departmentData.length > 0 ? departmentData : [{ name: "No employees yet", count: 1 }];

  return (
    <div className="dashboard">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">ORGANISATION OVERVIEW</p>
          <h1>HR Dashboard</h1>
          <p className="muted">
            Real-time headcount, attendance, leave requests, and monthly payroll insights.
          </p>
        </div>

        <button className="date-button" onClick={() => onNavigate("attendance")}>
          <span>Today: {new Date().toLocaleDateString()}</span>
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon stat-purple">
              <Users size={20} />
            </div>
            <span className="status-pill active">{stats.employees.active} Active</span>
          </div>
          <p className="stat-title">Total Employees</p>
          <div className="stat-bottom">
            <h2>{stats.employees.total}</h2>
            <span className="stat-change">
              <small>{stats.employees.inactive} inactive</small>
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon stat-green">
              <UserCheck size={20} />
            </div>
            <span className="status-pill active">Present</span>
          </div>
          <p className="stat-title">Present &amp; Absent Today</p>
          <div className="stat-bottom">
            <h2>{stats.attendanceToday.present}</h2>
            <span className="stat-change">
              <UserX size={13} /> {stats.attendanceToday.absent} absent · {stats.attendanceToday.onLeave} leave
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon stat-orange">
              <CalendarClock size={20} />
            </div>
            <span className="approval-count">{stats.leaves.pending} Pending</span>
          </div>
          <p className="stat-title">Pending Leave Requests</p>
          <div className="stat-bottom">
            <h2>{stats.leaves.pending}</h2>
            <span className="stat-change">
              <small>{stats.leaves.approved} approved · {stats.leaves.rejected} rejected</small>
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon stat-pink">
              <Wallet size={20} />
            </div>
            <span className="positive">{stats.payroll.monthLabel}</span>
          </div>
          <p className="stat-title">Monthly Payroll Summary</p>
          <div className="stat-bottom">
            <h2>{formatCurrency(stats.payroll.totalNet)}</h2>
            <span className="stat-change">
              <small>
                {stats.payroll.paidCount}/{stats.payroll.recordsCount} paid
              </small>
            </span>
          </div>
        </div>
      </div>

      {/* CHARTS ROW */}
      <div className="charts-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Attendance Statistics (Last 7 Days)</h3>
              <p className="muted">Daily present vs absent &amp; leave trends</p>
            </div>
            <button className="text-button" onClick={() => onNavigate("attendance")}>
              Open Attendance <ArrowRight size={13} />
            </button>
          </div>

          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.attendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EBEF" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#89808C" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#89808C" }} />
                <Tooltip />
                <Bar dataKey="present" name="Present" fill="#6F947C" radius={[6, 6, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#B57991" radius={[6, 6, 0, 0]} />
                <Bar dataKey="leave" name="On Leave" fill="#B78C60" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Department-Wise Employees</h3>
              <p className="muted">{stats.departments.length} active departments</p>
            </div>
            <button className="text-button" onClick={() => onNavigate("departments")}>
              View All <ArrowRight size={13} />
            </button>
          </div>

          <div className="donut-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {pieData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={departmentData.length > 0 ? DEPT_COLORS[idx % DEPT_COLORS.length] : "#EAE3E9"}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <strong>{stats.employees.total}</strong>
              <span>Total Staff</span>
            </div>
          </div>

          <div className="department-legend">
            {stats.departments.map((dept, idx) => (
              <div className="legend-item" key={dept._id}>
                <span
                  className="legend-dot"
                  style={{ background: DEPT_COLORS[idx % DEPT_COLORS.length] }}
                />
                <span>{dept.name}</span>
                <strong>{dept.count}</strong>
              </div>
            ))}
            {stats.departments.length === 0 && (
              <span className="muted">Create departments to see distribution.</span>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: PAYROLL CHART + PENDING LEAVES / MY LEAVE BALANCE */}
      <div className="bottom-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Monthly Payroll Summary</h3>
              <p className="muted">Net salary payout across recent months</p>
            </div>
            <button className="text-button" onClick={() => onNavigate("payroll")}>
              Manage Payroll <ArrowRight size={13} />
            </button>
          </div>

          <div className="chart-total">
            <strong>{formatCurrency(stats.payroll.totalNet)}</strong>
            <span className="positive">{stats.payroll.monthLabel}</span>
          </div>

          <div className="chart-area">
            {stats.payroll.monthlyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.payroll.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0EBEF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#89808C" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#89808C" }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Area
                    type="monotone"
                    dataKey="totalNet"
                    name="Net Payout"
                    stroke="#493044"
                    fill="#E6D8E9"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-employees">
                <Wallet size={26} />
                <strong>No payroll generated yet</strong>
                <span>Generate monthly payroll in the Payroll section to see trends.</span>
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>{isAdminOrHR ? "Pending Leave Requests" : "My Leave Balance"}</h3>
              <p className="muted">
                {isAdminOrHR
                  ? "Requests awaiting approval"
                  : `Signed in as ${user?.name}`}
              </p>
            </div>
            <span className="approval-count">{stats.leaves.pending} pending</span>
          </div>

          {isAdminOrHR ? (
            <>
              <div className="activity-list">
                {stats.leaves.recentPending.map((leave) => (
                  <div className="activity-item" key={leave._id}>
                    <div className="activity-avatar lavender">
                      {(leave.employee?.firstName?.[0] || "E") + (leave.employee?.lastName?.[0] || "")}
                    </div>
                    <div className="activity-description">
                      <p>
                        <strong>
                          {leave.employee?.firstName} {leave.employee?.lastName}
                        </strong>{" "}
                        requested {leave.totalDays} day(s) of <strong>{leave.leaveType}</strong> leave
                      </p>
                      <span>
                        {new Date(leave.startDate).toLocaleDateString()} –{" "}
                        {new Date(leave.endDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
                {stats.leaves.recentPending.length === 0 && (
                  <div className="approval-content">
                    <div className="approval-icon">
                      <Building2 size={18} />
                    </div>
                    <div>
                      <strong>All caught up</strong>
                      <p>No pending leave requests right now.</p>
                    </div>
                  </div>
                )}
              </div>

              <button className="approval-button" onClick={() => onNavigate("leaves")}>
                Review Leave Requests <ArrowRight size={14} />
              </button>
            </>
          ) : (
            <div className="activity-list">
              <div className="approval-content">
                <div className="approval-icon">
                  <CalendarClock size={18} />
                </div>
                <div>
                  <strong>Available Balances</strong>
                  <p>
                    Annual: {employee?.leaveBalance?.annual ?? 0} · Sick:{" "}
                    {employee?.leaveBalance?.sick ?? 0} · Casual:{" "}
                    {employee?.leaveBalance?.casual ?? 0}
                  </p>
                </div>
              </div>
              <button className="approval-button" onClick={() => onNavigate("leaves")}>
                Apply or Track Leaves <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
