import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Download,
  SlidersHorizontal,
  Mail,
  Phone,
  X,
  UserRound,
  Trash2,
  Pencil,
  Eye,
  Power
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

const emptyForm = {
  employeeId: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  joiningDate: "",
  department: "",
  designation: "",
  employmentStatus: "active",
  basicSalary: 0,
  allowances: 0,
  deductions: 0
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

export default function Employees({ search = "", onSearchChange }) {
  const { isAdminOrHR, employee: myProfile } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [viewingEmployee, setViewingEmployee] = useState(null);

  useEffect(() => {
    let active = true;
    if (!isAdminOrHR) return;

    Promise.all([
      api.get("/employees", {
        params: {
          search: search || undefined,
          department: departmentFilter !== "all" ? departmentFilter : undefined,
          status: statusFilter !== "all" ? statusFilter : undefined
        }
      }),
      api.get("/departments")
    ])
      .then(([empRes, deptRes]) => {
        if (!active) return;
        setEmployees(empRes.data.employees || []);
        setDepartments(deptRes.data.departments || []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || "Failed to load employees");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdminOrHR, search, departmentFilter, statusFilter, reloadKey]);

  const fetchData = () => setReloadKey((k) => k + 1);

  function openAddModal() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      employeeId: `EMP${String(employees.length + 1).padStart(3, "0")}`
    });
    setShowModal(true);
  }

  function openEditModal(emp) {
    setEditingId(emp._id);
    setForm({
      employeeId: emp.employeeId || "",
      firstName: emp.firstName || "",
      lastName: emp.lastName || "",
      email: emp.email || "",
      phone: emp.phone || "",
      address: emp.address || "",
      joiningDate: emp.joiningDate ? emp.joiningDate.slice(0, 10) : "",
      department: emp.department?._id || "",
      designation: emp.designation || "",
      employmentStatus: emp.employmentStatus || "active",
      basicSalary: emp.salaryStructure?.basicSalary || 0,
      allowances: emp.salaryStructure?.allowances || 0,
      deductions: emp.salaryStructure?.deductions || 0
    });
    setShowModal(true);
  }

  async function openProfile(id) {
    try {
      const { data } = await api.get(`/employees/${id}`);
      setViewingEmployee(data.employee);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load employee profile");
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    const payload = {
      employeeId: form.employeeId,
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone,
      address: form.address,
      joiningDate: form.joiningDate || null,
      department: form.department || null,
      designation: form.designation,
      employmentStatus: form.employmentStatus,
      salaryStructure: {
        basicSalary: Number(form.basicSalary) || 0,
        allowances: Number(form.allowances) || 0,
        deductions: Number(form.deductions) || 0
      }
    };

    try {
      if (editingId) {
        await api.put(`/employees/${editingId}`, payload);
      } else {
        await api.post("/employees", payload);
      }
      setShowModal(false);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save employee");
    }
  }

  async function handleToggleStatus(emp) {
    try {
      await api.patch(`/employees/${emp._id}/status`);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this employee record?")) return;
    try {
      await api.delete(`/employees/${id}`);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete employee");
    }
  }

  function exportCSV() {
    const rows = [
      ["Employee ID", "First Name", "Last Name", "Email", "Department", "Designation", "Status"],
      ...employees.map((e) => [
        e.employeeId,
        e.firstName,
        e.lastName,
        e.email,
        e.department?.name || "Unassigned",
        e.designation || "",
        e.employmentStatus
      ])
    ];

    const csv = rows
      .map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))
      .join("\n");

    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "elan-employees.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  // Non-admin/HR Employee Self-Profile View
  if (!isAdminOrHR) {
    return (
      <div className="employees-page">
        <div className="dashboard-heading">
          <div>
            <p className="eyebrow">MY EMPLOYEE PROFILE</p>
            <h1>Profile Details</h1>
            <p className="muted">Your personal, department, salary, and leave balance details.</p>
          </div>
        </div>

        {myProfile ? (
          <div className="panel profile-card">
            <div className="profile-header">
              <div className="employee-avatar lg">
                {(myProfile.firstName?.[0] || "") + (myProfile.lastName?.[0] || "")}
              </div>
              <div>
                <h2>{myProfile.firstName} {myProfile.lastName}</h2>
                <p className="muted">
                  {myProfile.employeeId} · {myProfile.designation || "Employee"} ·{" "}
                  {myProfile.department?.name || "No Department"}
                </p>
              </div>
              <span className={`status-pill ${myProfile.employmentStatus}`}>
                {myProfile.employmentStatus}
              </span>
            </div>

            <div className="profile-grid">
              <div><span>Email</span><strong>{myProfile.email}</strong></div>
              <div><span>Phone</span><strong>{myProfile.phone || "—"}</strong></div>
              <div><span>Address</span><strong>{myProfile.address || "—"}</strong></div>
              <div>
                <span>Joining Date</span>
                <strong>{myProfile.joiningDate ? new Date(myProfile.joiningDate).toLocaleDateString() : "—"}</strong>
              </div>
              <div><span>Basic Salary</span><strong>{formatCurrency(myProfile.salaryStructure?.basicSalary)}</strong></div>
              <div><span>Allowances</span><strong>{formatCurrency(myProfile.salaryStructure?.allowances)}</strong></div>
              <div><span>Deductions</span><strong>{formatCurrency(myProfile.salaryStructure?.deductions)}</strong></div>
              <div>
                <span>Leave Balance</span>
                <strong>
                  Annual: {myProfile.leaveBalance?.annual ?? 0} · Sick: {myProfile.leaveBalance?.sick ?? 0} · Casual: {myProfile.leaveBalance?.casual ?? 0}
                </strong>
              </div>
            </div>
          </div>
        ) : (
          <div className="panel empty-employees">
            <UserRound size={30} />
            <strong>No employee profile linked yet</strong>
            <span>Ask HR/Admin to add an employee record matching your email.</span>
          </div>
        )}
      </div>
    );
  }

  const activeCount = employees.filter((e) => e.employmentStatus === "active").length;
  const inactiveCount = employees.filter((e) => e.employmentStatus === "inactive").length;

  return (
    <div className="employees-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">PEOPLE DIRECTORY</p>
          <h1>Employees</h1>
          <p className="muted">Add, update, filter, view profiles, and manage employee status.</p>
        </div>

        <button className="add-button" onClick={openAddModal}>
          <Plus size={17} /> Add Employee
        </button>
      </div>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="employee-summary">
        <div><span>Total employees</span><strong>{employees.length}</strong></div>
        <div><span>Active</span><strong>{activeCount}</strong></div>
        <div><span>Inactive</span><strong>{inactiveCount}</strong></div>
        <div><span>Departments</span><strong>{departments.length}</strong></div>
      </div>

      <section className="panel employee-directory">
        <div className="directory-heading">
          <div>
            <h3>All Employees</h3>
            <p className="muted">{employees.length} employee record(s) found</p>
          </div>
          <button className="export-button" onClick={exportCSV}>
            <Download size={16} /> Export CSV
          </button>
        </div>

        <div className="employee-filters">
          <div className="employee-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search by name, email, ID or designation..."
            />
          </div>

          <div className="filter-control">
            <SlidersHorizontal size={15} />
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              <option value="all">All departments</option>
              {departments.map((dept) => (
                <option key={dept._id} value={dept._id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <select
            className="filter-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="employee-table-wrap">
          <table className="employee-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>ID</th>
                <th>DEPARTMENT</th>
                <th>DESIGNATION</th>
                <th>NET SALARY</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {!loading &&
                employees.map((emp) => {
                  const net =
                    (emp.salaryStructure?.basicSalary || 0) +
                    (emp.salaryStructure?.allowances || 0) -
                    (emp.salaryStructure?.deductions || 0);

                  return (
                    <tr key={emp._id}>
                      <td>
                        <div className="employee-identity">
                          <div className="employee-avatar">
                            {(emp.firstName?.[0] || "") + (emp.lastName?.[0] || "")}
                          </div>
                          <div>
                            <strong>
                              {emp.firstName} {emp.lastName}
                            </strong>
                            <span>
                              <Mail size={12} /> {emp.email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="employee-id">{emp.employeeId}</td>
                      <td>{emp.department?.name || "Unassigned"}</td>
                      <td>{emp.designation || "—"}</td>
                      <td>{formatCurrency(Math.max(0, net))}</td>
                      <td>
                        <span className={`status-pill ${emp.employmentStatus}`}>
                          {emp.employmentStatus}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="row-action neutral"
                            title="View profile"
                            onClick={() => openProfile(emp._id)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            className="row-action neutral"
                            title="Edit employee"
                            onClick={() => openEditModal(emp)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="row-action neutral"
                            title="Toggle Active / Inactive"
                            onClick={() => handleToggleStatus(emp)}
                          >
                            <Power size={15} />
                          </button>
                          <button
                            className="row-action"
                            title="Delete employee"
                            onClick={() => handleDelete(emp._id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>

              {(!isAdminOrHR || !loading) && employees.length === 0 && (
            <div className="empty-employees">
              <UserRound size={30} />
              <strong>No employees found</strong>
              <span>Add your first employee or adjust your search filters.</span>
            </div>
          )}
        </div>
      </section>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="employee-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>{editingId ? "Edit Employee" : "Add New Employee"}</h2>
                <p>Assign department, designation, status, and salary details.</p>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="form-grid-2">
                <div>
                  <label>Employee ID</label>
                  <input
                    required
                    value={form.employeeId}
                    onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                    placeholder="EMP001"
                  />
                </div>
                <div>
                  <label>Status</label>
                  <select
                    value={form.employmentStatus}
                    onChange={(e) => setForm({ ...form, employmentStatus: e.target.value })}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label>First Name</label>
                  <input
                    required
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    placeholder="Aarav"
                  />
                </div>
                <div>
                  <label>Last Name</label>
                  <input
                    required
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    placeholder="Sharma"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label>Email</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="name@company.com"
                  />
                </div>
                <div>
                  <label>Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label>Department</label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {departments.map((dept) => (
                      <option key={dept._id} value={dept._id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Designation</label>
                  <input
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    placeholder="e.g. Software Engineer"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label>Joining Date</label>
                  <input
                    type="date"
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                  />
                </div>
                <div>
                  <label>Address</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="City, Country"
                  />
                </div>
              </div>

              <div className="form-grid-3">
                <div>
                  <label>Basic Salary</label>
                  <input
                    type="number"
                    min="0"
                    value={form.basicSalary}
                    onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
                  />
                </div>
                <div>
                  <label>Allowances</label>
                  <input
                    type="number"
                    min="0"
                    value={form.allowances}
                    onChange={(e) => setForm({ ...form, allowances: e.target.value })}
                  />
                </div>
                <div>
                  <label>Deductions</label>
                  <input
                    type="number"
                    min="0"
                    value={form.deductions}
                    onChange={(e) => setForm({ ...form, deductions: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="add-button">
                  {editingId ? "Update Employee" : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW PROFILE MODAL */}
      {viewingEmployee && (
        <div className="modal-backdrop" onClick={() => setViewingEmployee(null)}>
          <div className="employee-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>
                  {viewingEmployee.firstName} {viewingEmployee.lastName}
                </h2>
                <p>
                  {viewingEmployee.employeeId} · {viewingEmployee.designation || "No designation"}
                </p>
              </div>
              <button className="modal-close" onClick={() => setViewingEmployee(null)}>
                <X size={19} />
              </button>
            </div>

            <div className="profile-grid">
              <div>
                <span>Email</span>
                <strong>{viewingEmployee.email}</strong>
              </div>
              <div>
                <span>Phone</span>
                <strong>
                  <Phone size={12} /> {viewingEmployee.phone || "—"}
                </strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{viewingEmployee.department?.name || "Unassigned"}</strong>
              </div>
              <div>
                <span>Status</span>
                <span className={`status-pill ${viewingEmployee.employmentStatus}`}>
                  {viewingEmployee.employmentStatus}
                </span>
              </div>
              <div>
                <span>Joining Date</span>
                <strong>
                  {viewingEmployee.joiningDate
                    ? new Date(viewingEmployee.joiningDate).toLocaleDateString()
                    : "—"}
                </strong>
              </div>
              <div>
                <span>Address</span>
                <strong>{viewingEmployee.address || "—"}</strong>
              </div>
              <div>
                <span>Salary Structure</span>
                <strong>
                  Basic {formatCurrency(viewingEmployee.salaryStructure?.basicSalary)} +{" "}
                  {formatCurrency(viewingEmployee.salaryStructure?.allowances)} -{" "}
                  {formatCurrency(viewingEmployee.salaryStructure?.deductions)}
                </strong>
              </div>
              <div>
                <span>Leave Balance</span>
                <strong>
                  Annual: {viewingEmployee.leaveBalance?.annual ?? 0} · Sick:{" "}
                  {viewingEmployee.leaveBalance?.sick ?? 0} · Casual:{" "}
                  {viewingEmployee.leaveBalance?.casual ?? 0}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
