import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("hrms_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("hrms_token")));

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("hrms_token");
    if (!token) {
      setUser(null);
      setEmployee(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
      setEmployee(data.employee || null);
      localStorage.setItem("hrms_user", JSON.stringify(data.user));
    } catch {
      localStorage.removeItem("hrms_token");
      localStorage.removeItem("hrms_user");
      setUser(null);
      setEmployee(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("hrms_token");

    if (token) {
      api
        .get("/auth/me")
        .then(({ data }) => {
          if (!active) return;
          setUser(data.user);
          setEmployee(data.employee || null);
          localStorage.setItem("hrms_user", JSON.stringify(data.user));
        })
        .catch(() => {
          if (!active) return;
          localStorage.removeItem("hrms_token");
          localStorage.removeItem("hrms_user");
          setUser(null);
          setEmployee(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    const handleUnauthorized = () => {
      setUser(null);
      setEmployee(null);
    };

    window.addEventListener("hrms:unauthorized", handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener("hrms:unauthorized", handleUnauthorized);
    };
  }, []);

  async function login(email, password) {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("hrms_token", data.token);
    localStorage.setItem("hrms_user", JSON.stringify(data.user));
    setUser(data.user);
    await refreshUser();
    return data;
  }

  async function register(name, email, password) {
    const { data } = await api.post("/auth/register", { name, email, password });
    localStorage.setItem("hrms_token", data.token);
    localStorage.setItem("hrms_user", JSON.stringify(data.user));
    setUser(data.user);
    await refreshUser();
    return data;
  }

  function logout() {
    localStorage.removeItem("hrms_token");
    localStorage.removeItem("hrms_user");
    setUser(null);
    setEmployee(null);
  }

  const isAdminOrHR = user?.role === "admin" || user?.role === "hr";

  return (
    <AuthContext.Provider
      value={{
        user,
        employee,
        loading,
        isAdminOrHR,
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
