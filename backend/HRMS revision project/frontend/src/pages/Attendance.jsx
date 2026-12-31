import { useEffect, useState } from "react";
import { CalendarCheck, LogIn, LogOut, Plus, X } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

export default function Attendance() {
  const { isAdminOrHR } = useAuth();
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState({
    employeeId: "",
    date: new Date().toISOString().slice(0, 10),
    status: "present",
    remarks: ""
  });

  useEffect(() => {
    let active = true;
    const requests = [
      api.get("/attendance", {
        params: {
          date: dateFilter || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined
        }
      })
    ];
    if (isAdminOrHR) requests.push(api.get("/employees"));

    Promise.all(requests)
      .then(([attRes, empRes]) => {
        if (!active) return;
        setRecords(attRes.data.records || []);
        if (empRes) setEmployees(empRes.data.employees || []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || "Failed to load attendance records");
      });

    return () => {
      active = false;
    };
  }, [isAdminOrHR, dateFilter, statusFilter, reloadKey]);

  const fetchData = () => setReloadKey((k) => k + 1);

  async function handleCheckIn() {
    setError("");
    setInfo("");
    try {
      const { data } = await api.post("/attendance/check-in");
      setInfo(data.message);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Check-in failed");
    }
  }

  async function handleCheckOut() {
    setError("");
    setInfo("");
    try {
      const { data } = await api.post("/attendance/check-out");
      setInfo(data.message);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Check-out failed");
    }
  }

  async function handleMarkAttendance(event) {
    event.preventDefault();
    setError("");
    setInfo("");
    try {
      const { data } = await api.post("/attendance", form);
      setInfo(data.message);
      setShowModal(false);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to mark attendance");
    }
  }

  const presentCount = records.filter((r) => r.status === "present").length;
  const absentCount = records.filter((r) => r.status === "absent").length;
  const leaveCount = records.filter((r) => r.status === "leave").length;

  return (
    <div className="employees-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">DAILY ATTENDANCE</p>
          <h1>Attendance</h1>
          <p className="muted">Track check-in/check-out times and mark daily attendance.</p>
        </div>

        <div className="header-actions-group">
          <button className="export-button" onClick={handleCheckIn}>
            <LogIn size={16} /> Check In
          </button>
          <button className="export-button" onClick={handleCheckOut}>
            <LogOut size={16} /> Check Out
          </button>
          {isAdminOrHR && (
            <button className="add-button" onClick={() => setShowModal(true)}>
              <Plus size={17} /> Mark Attendance
            </button>
          )}
        </div>
      </div>

      {error && <div className="auth-alert error">{error}</div>}
      {info && <div className="auth-alert success">{info}</div>}

      <div className="employee-summary">
        <div><span>Total Records</span><strong>{records.length}</strong></div>
        <div><span>Present</span><strong>{presentCount}</strong></div>
        <div><span>Absent</span><strong>{absentCount}</strong></div>
        <div><span>On Leave</span><strong>{leaveCount}</strong></div>
      </div>

      <section className="panel employee-directory">
        <div className="directory-heading">
          <div>
            <h3>Attendance Log</h3>
            <p className="muted">{records.length} record(s) found</p>
          </div>

          <div className="header-actions-group">
            <input
              type="date"
              className="filter-control"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
            {dateFilter && (
              <button className="cancel-button" onClick={() => setDateFilter("")}>
                Clear Date
              </button>
            )}
            <select
              className="filter-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="half-day">Half-day</option>
              <option value="leave">Leave</option>
            </select>
          </div>
        </div>

        <div className="employee-table-wrap" style={{ marginTop: 18 }}>
          <table className="employee-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>DATE</th>
                <th>STATUS</th>
                <th>CHECK IN</th>
                <th>CHECK OUT</th>
                <th>REMARKS</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr key={rec._id}>
                  <td>
                    <strong>
                      {rec.employee?.firstName} {rec.employee?.lastName}
                    </strong>
                    <div className="muted">{rec.employee?.employeeId}</div>
                  </td>
                  <td>{new Date(rec.date).toLocaleDateString()}</td>
                  <td>
                    <span
                      className={`status-pill ${
                        rec.status === "present"
                          ? "active"
                          : rec.status === "absent"
                          ? "inactive"
                          : "on-leave"
                      }`}
                    >
                      {rec.status}
                    </span>
                  </td>
                  <td>{rec.checkIn ? new Date(rec.checkIn).toLocaleTimeString() : "—"}</td>
                  <td>{rec.checkOut ? new Date(rec.checkOut).toLocaleTimeString() : "—"}</td>
                  <td>{rec.remarks || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {records.length === 0 && (
            <div className="empty-employees">
              <CalendarCheck size={30} />
              <strong>No attendance records found</strong>
              <span>Use Check In or Mark Attendance to record today&apos;s attendance.</span>
            </div>
          )}
        </div>
      </section>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="employee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Mark Employee Attendance</h2>
                <p>Record or update attendance for any employee.</p>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleMarkAttendance}>
              <label>Employee</label>
              <select
                required
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              >
                <option value="">Select employee</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeId})
                  </option>
                ))}
              </select>

              <label>Date</label>
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />

              <label>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="half-day">Half-day</option>
                <option value="leave">Leave</option>
              </select>

              <label>Remarks</label>
              <input
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                placeholder="Optional note"
              />

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="add-button">
                  Save Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
