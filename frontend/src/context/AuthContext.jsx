import { createContext, useContext, useState } from "react";
import { api } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("smt_user");
    return raw ? JSON.parse(raw) : null;
  });

  function persist(token, user) {
    localStorage.setItem("smt_token", token);
    localStorage.setItem("smt_user", JSON.stringify(user));
    setUser(user);
  }

  async function login(email, password) {
    const data = await api.post("/api/auth/login", { email, password });
    persist(data.token, data.user);
    return data.user;
  }

  async function register(name, email, password) {
    const data = await api.post("/api/auth/register", { name, email, password });
    persist(data.token, data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem("smt_token");
    localStorage.removeItem("smt_user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
