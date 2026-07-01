import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">SMT</span>
          <span className="brand-name">Society Maintenance Tracker</span>
        </div>
        {user && (
          <nav className="nav-links">
            <NavLink to="/complaints" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Complaints
            </NavLink>
            <NavLink to="/notices" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Notice board
            </NavLink>
          </nav>
        )}
        {user && (
          <div className="user-chip">
            <span>{user.name} · {user.role}</span>
            <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
          </div>
        )}
      </header>
      <main className="container">{children}</main>
    </div>
  );
}
