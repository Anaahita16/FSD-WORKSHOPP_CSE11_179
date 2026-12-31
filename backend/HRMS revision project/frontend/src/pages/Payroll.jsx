import { useEffect, useState } from "react";
import { Wallet, Plus, CheckCircle2, Pencil, X } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

const CURRENT_MONTH = new Date().getMonth() + 1;
const CURRENT_YEAR = new Date().getFullYear();

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

export default function Payroll() {
  const { isAdminOrHR } = useAuth();
  const [payrolls, setPayrolls] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [monthFilter, setMonthFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState(String(CURRENT_YEAR));
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Generate payroll modal
  const [showGenerate, setShowGenerate] = useState(false);
  const [genForm, setGenForm] = useState({
    month: CURRENT_MONTH,
    year: CURRENT_YEAR,
    employeeId: "all"
  });

  // Define employee salary modal
  const [showSalaryModal, setShowSalaryModal] = useState(false);
  const [salaryForm, setSalaryForm] = useState({
    employeeId: "",
    basicSalary: 0,
    allowances: 0,
    deductions: 0
  });

  // Edit generated payroll modal
  const [editingPayroll, setEditingPayroll] = useState(null);
  const [editValues, setEditValues] = useState({ basicSalary: 0, allowances: 0, deductions: 0 });

  useEffect(() => {
    let active = true;
    const requests = [
      api.get("/payroll", {
        params: {
          month: monthFilter !== "all" ? monthFilter : undefined,
          year: yearFilter !== "all" ? yearFilter : undefined
        }
      })
    ];
    if (isAdminOrHR) requests.push(api.get("/employees"));

    Promise.all(requests)
      .then(([payRes, empRes]) => {
        if (!active) return;
        setPayrolls(payRes.data.payrolls || []);
        if (empRes) setEmployees(empRes.data.employees || []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || "Failed to load payroll data");
      });

    return () => {
      active = false;
    };
  }, [isAdminOrHR, monthFilter, yearFilter, reloadKey]);

  const fetchData = () => setReloadKey((k) => k + 1);

  async function handleGeneratePayroll(event) {
    event.preventDefault();
    setError("");
    setInfo("");
    try {
      const { data } = await api.post("/payroll/generate", genForm);
      setInfo(data.message);
      setShowGenerate(false);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate payroll");
    }
  }

  function handleSelectSalaryEmployee(empId) {
    const emp = employees.find((e) => e._id === empId);
    setSalaryForm({
      employeeId: empId,
      basicSalary: emp?.salaryStructure?.basicSalary || 0,
      allowances: emp?.salaryStructure?.allowances || 0,
      deductions: emp?.salaryStructure?.deductions || 0
    });
  }

  async function handleSaveSalaryStructure(event) {
    event.preventDefault();
    setError("");
    setInfo("");
    try {
      const { data } = await api.put(`/employees/${salaryForm.employeeId}/salary`, {
        basicSalary: salaryForm.basicSalary,
        allowances: salaryForm.allowances,
        deductions: salaryForm.deductions
      });
      setInfo(data.message);
      setShowSalaryModal(false);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update salary structure");
    }
  }

  async function handleSaveEditedPayroll(event) {
    event.preventDefault();
    if (!editingPayroll) return;
    setError("");
    try {
      await api.put(`/payroll/${editingPayroll._id}`, editValues);
      setEditingPayroll(null);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update payroll");
    }
  }

  async function handleMarkPaid(id) {
    setError("");
    try {
      await api.patch(`/payroll/${id}/pay`);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to mark payroll paid");
    }
  }

  const totalNet = payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
  const totalGross = payrolls.reduce((sum, p) => sum + (p.grossSalary || 0), 0);
  const totalDeductions = payrolls.reduce((sum, p) => sum + (p.deductions || 0), 0);

  const previewGross = Number(salaryForm.basicSalary || 0) + Number(salaryForm.allowances || 0);
  const previewNet = Math.max(0, previewGross - Number(salaryForm.deductions || 0));

  return (
    <div className="employees-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">COMPENSATION &amp; PAYSLIPS</p>
          <h1>Payroll Management</h1>
          <p className="muted">
            Define salary structures, calculate allowances &amp; deductions, and generate monthly payroll.
          </p>
        </div>

        {isAdminOrHR && (
          <div className="header-actions-group">
            <button className="export-button" onClick={() => setShowSalaryModal(true)}>
              <Pencil size={15} /> Define Salary
            </button>
            <button className="add-button" onClick={() => setShowGenerate(true)}>
              <Plus size={17} /> Generate Monthly Payroll
            </button>
          </div>
        )}
      </div>

      {error && <div className="auth-alert error">{error}</div>}
      {info && <div className="auth-alert success">{info}</div>}

      <div className="employee-summary">
        <div><span>Payroll Records</span><strong>{payrolls.length}</strong></div>
        <div><span>Total Gross Salary</span><strong>{formatCurrency(totalGross)}</strong></div>
        <div><span>Total Deductions</span><strong>{formatCurrency(totalDeductions)}</strong></div>
        <div><span>Total Net Payout</span><strong>{formatCurrency(totalNet)}</strong></div>
      </div>

      <section className="panel employee-directory">
        <div className="directory-heading">
          <div>
            <h3>Payroll History</h3>
            <p className="muted">{payrolls.length} record(s) found</p>
          </div>

          <div className="header-actions-group">
            <select
              className="filter-control"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
            >
              <option value="all">All Months</option>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>

            <input
              type="number"
              className="filter-control"
              style={{ width: 100 }}
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            />
          </div>
        </div>

        <div className="employee-table-wrap" style={{ marginTop: 18 }}>
          <table className="employee-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>PERIOD</th>
                <th>BASIC</th>
                <th>ALLOWANCES</th>
                <th>DEDUCTIONS</th>
                <th>GROSS</th>
                <th>NET SALARY</th>
                <th>STATUS</th>
                {isAdminOrHR && <th>ACTIONS</th>}
              </tr>
            </thead>
            <tbody>
              {payrolls.map((p) => (
                <tr key={p._id}>
                  <td>
                    <strong>
                      {p.employee?.firstName} {p.employee?.lastName}
                    </strong>
                    <div className="muted">
                      {p.employee?.employeeId} · {p.employee?.department?.name || "—"}
                    </div>
                  </td>
                  <td>
                    {MONTHS[(p.month - 1) % 12]} {p.year}
                  </td>
                  <td>{formatCurrency(p.basicSalary)}</td>
                  <td>{formatCurrency(p.allowances)}</td>
                  <td>{formatCurrency(p.deductions)}</td>
                  <td>{formatCurrency(p.grossSalary)}</td>
                  <td>
                    <strong>{formatCurrency(p.netSalary)}</strong>
                  </td>
                  <td>
                    <span className={`status-pill ${p.paymentStatus === "paid" ? "active" : "on-leave"}`}>
                      {p.paymentStatus}
                    </span>
                  </td>
                  {isAdminOrHR && (
                    <td>
                      <div className="table-actions">
                        <button
                          className="row-action neutral"
                          title="Edit salary breakdown"
                          onClick={() => {
                            setEditingPayroll(p);
                            setEditValues({
                              basicSalary: p.basicSalary,
                              allowances: p.allowances,
                              deductions: p.deductions
                            });
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        {p.paymentStatus !== "paid" && (
                          <button
                            className="row-action success"
                            title="Mark as Paid"
                            onClick={() => handleMarkPaid(p._id)}
                          >
                            <CheckCircle2 size={15} /> Pay
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {payrolls.length === 0 && (
            <div className="empty-employees">
              <Wallet size={30} />
              <strong>No payroll history found</strong>
              <span>Define employee salaries and click Generate Monthly Payroll.</span>
            </div>
          )}
        </div>
      </section>

      {/* DEFINE SALARY STRUCTURE MODAL */}
      {showSalaryModal && (
        <div className="modal-backdrop" onClick={() => setShowSalaryModal(false)}>
          <div className="employee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Define Employee Salary</h2>
                <p>Configure basic salary, allowances, and deductions.</p>
              </div>
              <button className="modal-close" onClick={() => setShowSalaryModal(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSaveSalaryStructure}>
              <label>Employee</label>
              <select
                required
                value={salaryForm.employeeId}
                onChange={(e) => handleSelectSalaryEmployee(e.target.value)}
              >
                <option value="">Select employee</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeId})
                  </option>
                ))}
              </select>

              <label>Basic Salary</label>
              <input
                required
                type="number"
                min="0"
                value={salaryForm.basicSalary}
                onChange={(e) => setSalaryForm({ ...salaryForm, basicSalary: e.target.value })}
              />

              <label>Allowances</label>
              <input
                required
                type="number"
                min="0"
                value={salaryForm.allowances}
                onChange={(e) => setSalaryForm({ ...salaryForm, allowances: e.target.value })}
              />

              <label>Deductions</label>
              <input
                required
                type="number"
                min="0"
                value={salaryForm.deductions}
                onChange={(e) => setSalaryForm({ ...salaryForm, deductions: e.target.value })}
              />

              <div className="salary-preview">
                <span>Gross: <strong>{formatCurrency(previewGross)}</strong></span>
                <span>Net: <strong>{formatCurrency(previewNet)}</strong></span>
              </div>

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setShowSalaryModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="add-button">
                  Save Salary
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GENERATE MONTHLY PAYROLL MODAL */}
      {showGenerate && (
        <div className="modal-backdrop" onClick={() => setShowGenerate(false)}>
          <div className="employee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Generate Monthly Payroll</h2>
                <p>Calculates gross and net salaries for active employees.</p>
              </div>
              <button className="modal-close" onClick={() => setShowGenerate(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleGeneratePayroll}>
              <div className="form-grid-2">
                <div>
                  <label>Month</label>
                  <select
                    value={genForm.month}
                    onChange={(e) => setGenForm({ ...genForm, month: Number(e.target.value) })}
                  >
                    {MONTHS.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Year</label>
                  <input
                    required
                    type="number"
                    value={genForm.year}
                    onChange={(e) => setGenForm({ ...genForm, year: Number(e.target.value) })}
                  />
                </div>
              </div>

              <label>Target Employee(s)</label>
              <select
                value={genForm.employeeId}
                onChange={(e) => setGenForm({ ...genForm, employeeId: e.target.value })}
              >
                <option value="all">All Active Employees</option>
                {employees
                  .filter((e) => e.employmentStatus === "active")
                  .map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
              </select>

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setShowGenerate(false)}>
                  Cancel
                </button>
                <button type="submit" className="add-button">
                  Generate Payroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT EXISTING PAYROLL MODAL */}
      {editingPayroll && (
        <div className="modal-backdrop" onClick={() => setEditingPayroll(null)}>
          <div className="employee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Adjust Payroll Breakdown</h2>
                <p>
                  {editingPayroll.employee?.firstName} {editingPayroll.employee?.lastName} ·{" "}
                  {MONTHS[(editingPayroll.month - 1) % 12]} {editingPayroll.year}
                </p>
              </div>
              <button className="modal-close" onClick={() => setEditingPayroll(null)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSaveEditedPayroll}>
              <label>Basic Salary</label>
              <input
                type="number"
                min="0"
                value={editValues.basicSalary}
                onChange={(e) => setEditValues({ ...editValues, basicSalary: e.target.value })}
              />
              <label>Allowances</label>
              <input
                type="number"
                min="0"
                value={editValues.allowances}
                onChange={(e) => setEditValues({ ...editValues, allowances: e.target.value })}
              />
              <label>Deductions</label>
              <input
                type="number"
                min="0"
                value={editValues.deductions}
                onChange={(e) => setEditValues({ ...editValues, deductions: e.target.value })}
              />

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setEditingPayroll(null)}>
                  Cancel
                </button>
                <button type="submit" className="add-button">
                  Update Payroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
