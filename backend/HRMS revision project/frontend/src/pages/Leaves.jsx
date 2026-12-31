import { useEffect, useState } from "react";
import { CalendarDays, Check, X as XIcon, Plus, Clock } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

export default function Leaves() {
  const { isAdminOrHR } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [balance, setBalance] = useState({ annual: 0, sick: 0, casual: 0 });
  const [employees, setEmployees] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewRemarks, setReviewRemarks] = useState("");
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState({
    employeeId: "",
    leaveType: "annual",
    startDate: "",
    endDate: "",
    reason: ""
  });

  useEffect(() => {
    let active = true;
    const requests = [
      api.get("/leaves", {
        params: { status: statusFilter !== "all" ? statusFilter : undefined }
      }),
      api.get("/leaves/balance")
    ];
    if (isAdminOrHR) requests.push(api.get("/employees"));

    Promise.all(requests)
      .then(([leaveRes, balanceRes, empRes]) => {
        if (!active) return;
        setLeaves(leaveRes.data.leaves || []);
        setBalance(balanceRes.data.leaveBalance || { annual: 0, sick: 0, casual: 0 });
        if (empRes) setEmployees(empRes.data.employees || []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || "Failed to load leave records");
      });

    return () => {
      active = false;
    };
  }, [isAdminOrHR, statusFilter, reloadKey]);

  const fetchData = () => setReloadKey((k) => k + 1);

  async function handleApply(event) {
    event.preventDefault();
    setError("");
    try {
      await api.post("/leaves", {
        employeeId: form.employeeId || undefined,
        leaveType: form.leaveType,
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason
      });
      setShowModal(false);
      setForm({ employeeId: "", leaveType: "annual", startDate: "", endDate: "", reason: "" });
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit leave request");
    }
  }

  async function handleReview(status) {
    if (!reviewModal) return;
    setError("");
    try {
      await api.patch(`/leaves/${reviewModal._id}/review`, {
        status,
        reviewRemarks
      });
      setReviewModal(null);
      setReviewRemarks("");
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to review leave request");
    }
  }

  const pendingCount = leaves.filter((l) => l.status === "pending").length;
  const approvedCount = leaves.filter((l) => l.status === "approved").length;
  const rejectedCount = leaves.filter((l) => l.status === "rejected").length;

  return (
    <div className="employees-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">TIME OFF &amp; BALANCES</p>
          <h1>Leave Management</h1>
          <p className="muted">View leave balances, apply for leave, and track or review request status.</p>
        </div>

        <button className="add-button" onClick={() => setShowModal(true)}>
          <Plus size={17} /> Apply Leave
        </button>
      </div>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="employee-summary">
        <div><span>Annual Leave Balance</span><strong>{balance.annual} days</strong></div>
        <div><span>Sick Leave Balance</span><strong>{balance.sick} days</strong></div>
        <div><span>Casual Leave Balance</span><strong>{balance.casual} days</strong></div>
        <div><span>Pending Requests</span><strong>{pendingCount}</strong></div>
      </div>

      <section className="panel employee-directory">
        <div className="directory-heading">
          <div>
            <h3>Leave History &amp; Requests</h3>
            <p className="muted">
              {approvedCount} approved · {pendingCount} pending · {rejectedCount} rejected
            </p>
          </div>

          <select
            className="filter-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="employee-table-wrap">
          <table className="employee-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>TYPE</th>
                <th>DATES</th>
                <th>DAYS</th>
                <th>REASON</th>
                <th>STATUS</th>
                {isAdminOrHR && <th>REVIEW</th>}
              </tr>
            </thead>
            <tbody>
              {leaves.map((leave) => (
                <tr key={leave._id}>
                  <td>
                    <strong>
                      {leave.employee?.firstName} {leave.employee?.lastName}
                    </strong>
                    <div className="muted">
                      {leave.employee?.employeeId} · {leave.employee?.department?.name || "—"}
                    </div>
                  </td>
                  <td style={{ textTransform: "capitalize" }}>{leave.leaveType}</td>
                  <td>
                    {new Date(leave.startDate).toLocaleDateString()} –{" "}
                    {new Date(leave.endDate).toLocaleDateString()}
                  </td>
                  <td>{leave.totalDays}</td>
                  <td>{leave.reason}</td>
                  <td>
                    <span className={`status-pill ${leave.status === "pending" ? "on-leave" : leave.status === "approved" ? "active" : "inactive"}`}>
                      {leave.status}
                    </span>
                    {leave.reviewRemarks && (
                      <div className="muted">Note: {leave.reviewRemarks}</div>
                    )}
                  </td>
                  {isAdminOrHR && (
                    <td>
                      {leave.status === "pending" ? (
                        <div className="table-actions">
                          <button
                            className="row-action success"
                            title="Approve / Reject"
                            onClick={() => {
                              setReviewModal(leave);
                              setReviewRemarks("");
                            }}
                          >
                            <Clock size={15} /> Review
                          </button>
                        </div>
                      ) : (
                        <span className="muted">
                          {leave.reviewedBy?.name || "Reviewed"}
                        </span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {leaves.length === 0 && (
            <div className="empty-employees">
              <CalendarDays size={30} />
              <strong>No leave requests found</strong>
              <span>Submit a leave request using the Apply Leave button.</span>
            </div>
          )}
        </div>
      </section>

      {/* APPLY LEAVE MODAL */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="employee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Apply for Leave</h2>
                <p>Available balance is verified automatically.</p>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <XIcon size={19} />
              </button>
            </div>

            <form onSubmit={handleApply}>
              {isAdminOrHR && employees.length > 0 && (
                <>
                  <label>Employee (optional — defaults to your profile)</label>
                  <select
                    value={form.employeeId}
                    onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                  >
                    <option value="">Myself</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.firstName} {emp.lastName} ({emp.employeeId})
                      </option>
                    ))}
                  </select>
                </>
              )}

              <label>Leave Type</label>
              <select
                value={form.leaveType}
                onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
              >
                <option value="annual">Annual Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="casual">Casual Leave</option>
              </select>

              <div className="form-grid-2">
                <div>
                  <label>Start Date</label>
                  <input
                    required
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <label>End Date</label>
                  <input
                    required
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  />
                </div>
              </div>

              <label>Reason</label>
              <input
                required
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Brief reason for leave"
              />

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="add-button">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* APPROVE / REJECT MODAL */}
      {reviewModal && (
        <div className="modal-backdrop" onClick={() => setReviewModal(null)}>
          <div className="employee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Review Leave Request</h2>
                <p>
                  {reviewModal.employee?.firstName} {reviewModal.employee?.lastName} ·{" "}
                  {reviewModal.totalDays} day(s) ({reviewModal.leaveType})
                </p>
              </div>
              <button className="modal-close" onClick={() => setReviewModal(null)}>
                <XIcon size={19} />
              </button>
            </div>

            <p className="muted" style={{ marginBottom: 14 }}>
              Reason: {reviewModal.reason}
            </p>

            <label>Review Remarks (optional)</label>
            <input
              value={reviewRemarks}
              onChange={(e) => setReviewRemarks(e.target.value)}
              placeholder="Add remarks for employee"
            />

            <div className="modal-actions">
              <button
                type="button"
                className="danger-button"
                onClick={() => handleReview("rejected")}
              >
                <XIcon size={15} /> Reject
              </button>
              <button
                type="button"
                className="add-button"
                onClick={() => handleReview("approved")}
              >
                <Check size={15} /> Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
