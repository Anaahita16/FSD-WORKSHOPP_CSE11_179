import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Building2,
  Users,
  X,
  Pencil,
  Trash2,
  Eye
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

const COLORS = ["purple", "pink", "green", "orange", "blue"];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

export default function Departments() {
  const { isAdminOrHR } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [deptDetail, setDeptDetail] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState({
    name: "",
    description: "",
    manager: "",
    budget: 0,
    isActive: true
  });

  useEffect(() => {
    let active = true;
    const requests = [api.get("/departments")];
    if (isAdminOrHR) requests.push(api.get("/employees"));

    Promise.all(requests)
      .then(([deptRes, empRes]) => {
        if (!active) return;
        setDepartments(deptRes.data.departments || []);
        if (empRes) setEmployees(empRes.data.employees || []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || "Failed to load departments");
      });

    return () => {
      active = false;
    };
  }, [isAdminOrHR, reloadKey]);

  const fetchData = () => setReloadKey((k) => k + 1);

  const filteredDepartments = useMemo(() => {
    return departments.filter((dept) => {
      const managerName = dept.manager
        ? `${dept.manager.firstName} ${dept.manager.lastName}`
        : "";
      return `${dept.name} ${managerName} ${dept.description || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
    });
  }, [departments, search]);

  function openAddModal() {
    setEditingId(null);
    setForm({
      name: "",
      description: "",
      manager: "",
      budget: 0,
      isActive: true
    });
    setShowModal(true);
  }

  function openEditModal(dept) {
    setEditingId(dept._id);
    setForm({
      name: dept.name || "",
      description: dept.description || "",
      manager: dept.manager?._id || "",
      budget: dept.budget || 0,
      isActive: dept.isActive !== false
    });
    setShowModal(true);
  }

  async function openDepartmentEmployees(deptId) {
    try {
      const { data } = await api.get(`/departments/${deptId}`);
      setDeptDetail({ department: data.department, employees: data.employees || [] });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load department employees");
    }
  }

  async function saveDepartment(event) {
    event.preventDefault();
    setError("");
    const payload = {
      name: form.name,
      description: form.description,
      manager: form.manager || null,
      budget: Number(form.budget) || 0,
      isActive: form.isActive
    };

    try {
      if (editingId) {
        await api.put(`/departments/${editingId}`, payload);
      } else {
        await api.post("/departments", payload);
      }
      setShowModal(false);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save department");
    }
  }

  async function deleteDepartment(id) {
    if (!window.confirm("Delete this department?")) return;
    try {
      await api.delete(`/departments/${id}`);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete department");
    }
  }

  const totalAssignedEmployees = departments.reduce(
    (sum, dept) => sum + Number(dept.employeeCount || 0),
    0
  );

  return (
    <div className="departments-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">ORGANISATION STRUCTURE</p>
          <h1>Departments</h1>
          <p className="muted">Create departments, assign managers, and view department-wise teams.</p>
        </div>

        {isAdminOrHR && (
          <button className="add-button" onClick={openAddModal}>
            <Plus size={17} /> Add Department
          </button>
        )}
      </div>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="department-summary">
        <div className="department-summary-card">
          <div className="department-summary-icon purple">
            <Building2 size={21} />
          </div>
          <span>Total Departments</span>
          <strong>{departments.length}</strong>
        </div>

        <div className="department-summary-card">
          <div className="department-summary-icon green">
            <Users size={21} />
          </div>
          <span>Assigned Employees</span>
          <strong>{totalAssignedEmployees}</strong>
        </div>

        <div className="department-summary-card">
          <div className="department-summary-icon pink">
            <Building2 size={21} />
          </div>
          <span>Active Departments</span>
          <strong>{departments.filter((d) => d.isActive !== false).length}</strong>
        </div>
      </div>

      <div className="department-toolbar">
        <div>
          <h3>All Departments</h3>
          <p>{filteredDepartments.length} department(s) found</p>
        </div>

        <div className="department-search">
          <Search size={17} />
          <input
            placeholder="Search departments or managers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="department-grid">
        {filteredDepartments.map((dept, index) => {
          const managerName = dept.manager
            ? `${dept.manager.firstName} ${dept.manager.lastName}`
            : "Not assigned";

          return (
            <div className="department-card" key={dept._id}>
              <div className="department-card-top">
                <div className={`department-icon ${COLORS[index % COLORS.length]}`}>
                  <Building2 size={23} />
                </div>

                <div className="department-card-actions">
                  <button
                    title="View department employees"
                    onClick={() => openDepartmentEmployees(dept._id)}
                  >
                    <Eye size={16} />
                  </button>
                  {isAdminOrHR && (
                    <>
                      <button title="Edit department" onClick={() => openEditModal(dept)}>
                        <Pencil size={16} />
                      </button>
                      <button title="Delete department" onClick={() => deleteDepartment(dept._id)}>
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <h3>{dept.name}</h3>
              <p className="department-manager">
                Manager: <strong>{managerName}</strong>
              </p>

              <div className="department-card-details">
                <div>
                  <span>Employees</span>
                  <strong>{dept.employeeCount ?? 0}</strong>
                </div>
                <div>
                  <span>Monthly Budget</span>
                  <strong>{dept.budget ? formatCurrency(dept.budget) : "Not set"}</strong>
                </div>
              </div>

              <div className="department-card-footer">
                <span className={`status-pill ${dept.isActive !== false ? "active" : "inactive"}`}>
                  {dept.isActive !== false ? "Active" : "Inactive"}
                </span>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => openDepartmentEmployees(dept._id)}
                >
                  View Employees →
                </button>
              </div>
            </div>
          );
        })}

        {filteredDepartments.length === 0 && (
          <div className="department-empty">
            <Building2 size={30} />
            <strong>No departments found</strong>
            <span>Add a department or try another search term.</span>
          </div>
        )}
      </div>

      {/* ADD / EDIT DEPARTMENT MODAL */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="employee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>{editingId ? "Edit Department" : "Add Department"}</h2>
                <p>Enter department details and assign a manager.</p>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveDepartment}>
              <label>Department Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Engineering"
              />

              <label>Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional description"
              />

              <label>Department Manager</label>
              <select
                value={form.manager}
                onChange={(e) => setForm({ ...form, manager: e.target.value })}
              >
                <option value="">Not assigned</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeId})
                  </option>
                ))}
              </select>

              <label>Monthly Budget (INR)</label>
              <input
                type="number"
                min="0"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
              />

              <label>Status</label>
              <select
                value={form.isActive ? "active" : "inactive"}
                onChange={(e) => setForm({ ...form, isActive: e.target.value === "active" })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="add-button">
                  {editingId ? "Update Department" : "Save Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEPARTMENT-WISE EMPLOYEES MODAL */}
      {deptDetail && (
        <div className="modal-backdrop" onClick={() => setDeptDetail(null)}>
          <div className="employee-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>{deptDetail.department.name} Team</h2>
                <p>
                  Manager:{" "}
                  {deptDetail.department.manager
                    ? `${deptDetail.department.manager.firstName} ${deptDetail.department.manager.lastName}`
                    : "Not assigned"}{" "}
                  · {deptDetail.employees.length} employee(s)
                </p>
              </div>
              <button className="modal-close" onClick={() => setDeptDetail(null)}>
                <X size={19} />
              </button>
            </div>

            {deptDetail.employees.length > 0 ? (
              <div className="employee-table-wrap">
                <table className="employee-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>NAME</th>
                      <th>EMAIL</th>
                      <th>DESIGNATION</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deptDetail.employees.map((emp) => (
                      <tr key={emp._id}>
                        <td className="employee-id">{emp.employeeId}</td>
                        <td>
                          <strong>
                            {emp.firstName} {emp.lastName}
                          </strong>
                        </td>
                        <td>{emp.email}</td>
                        <td>{emp.designation || "—"}</td>
                        <td>
                          <span className={`status-pill ${emp.employmentStatus}`}>
                            {emp.employmentStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-employees">
                <Users size={28} />
                <strong>No employees in this department yet</strong>
                <span>Assign employees to this department from the Employees page.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
