import { useEffect, useState } from "react";
import { Shield, KeyRound, UserPlus, X } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

export default function Settings() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [pwMsg, setPwMsg] = useState("");
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "employee" });
  const [reloadKey, setReloadKey] = useState(0);

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    api
      .get("/users")
      .then(({ data }) => {
        if (active) setUsers(data.users || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Failed to load users");
      });
    return () => {
      active = false;
    };
  }, [isAdmin, reloadKey]);

  const fetchUsers = () => setReloadKey((k) => k + 1);

  async function handleChangePassword(event) {
    event.preventDefault();
    setError("");
    setPwMsg("");
    try {
      const { data } = await api.put("/auth/change-password", pwForm);
      setPwMsg(data.message);
      setPwForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to change password");
    }
  }

  async function handleUpdateUser(id, patch) {
    setError("");
    try {
      await api.patch(`/users/${id}`, patch);
      await fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user");
    }
  }

  async function handleCreateUser(event) {
    event.preventDefault();
    setError("");
    try {
      await api.post("/users", newUser);
      setShowCreate(false);
      setNewUser({ name: "", email: "", password: "", role: "employee" });
      await fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create user");
    }
  }

  return (
    <div className="employees-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">SECURITY &amp; ACCESS CONTROL</p>
          <h1>Settings</h1>
          <p className="muted">Update your password and manage role-based user access.</p>
        </div>
      </div>

      {error && <div className="auth-alert error">{error}</div>}
      {pwMsg && <div className="auth-alert success">{pwMsg}</div>}

      <div className="panel" style={{ maxWidth: 520, marginBottom: 24 }}>
        <div className="panel-heading" style={{ marginBottom: 14 }}>
          <div>
            <h3>Change Password</h3>
            <p className="muted">Signed in as {user?.email}</p>
          </div>
          <KeyRound size={18} />
        </div>

        <form onSubmit={handleChangePassword} className="auth-form">
          <label className="auth-field">
            <span>Current Password</span>
            <input
              className="plain-input"
              required
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            />
          </label>
          <label className="auth-field">
            <span>New Password (min 8 characters)</span>
            <input
              className="plain-input"
              required
              type="password"
              minLength={8}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            />
          </label>
          <button type="submit" className="add-button" style={{ alignSelf: "flex-start" }}>
            Update Password
          </button>
        </form>
      </div>

      {isAdmin && (
        <section className="panel employee-directory">
          <div className="directory-heading" style={{ marginBottom: 16 }}>
            <div>
              <h3>Role-Based Access Control (Users)</h3>
              <p className="muted">Assign Admin, HR, or Employee roles and toggle user accounts.</p>
            </div>
            <button className="add-button" onClick={() => setShowCreate(true)}>
              <UserPlus size={16} /> Create User
            </button>
          </div>

          <div className="employee-table-wrap">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>NAME</th>
                  <th>EMAIL</th>
                  <th>ROLE</th>
                  <th>ACCOUNT STATUS</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        className="filter-control"
                        value={u.role}
                        onChange={(e) => handleUpdateUser(u._id, { role: e.target.value })}
                      >
                        <option value="admin">Admin</option>
                        <option value="hr">HR</option>
                        <option value="employee">Employee</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`status-pill ${u.isActive ? "active" : "inactive"}`}
                        style={{ border: 0 }}
                        onClick={() => handleUpdateUser(u._id, { isActive: !u.isActive })}
                      >
                        <Shield size={11} style={{ marginRight: 4 }} />
                        {u.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="employee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Create User Account</h2>
                <p>Assign login credentials and RBAC role.</p>
              </div>
              <button className="modal-close" onClick={() => setShowCreate(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <label>Full Name</label>
              <input
                required
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              />
              <label>Email</label>
              <input
                required
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              />
              <label>Password (min 8 chars)</label>
              <input
                required
                type="password"
                minLength={8}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              />
              <label>Role</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              >
                <option value="employee">Employee</option>
                <option value="hr">HR</option>
                <option value="admin">Admin</option>
              </select>

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button type="submit" className="add-button">
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
