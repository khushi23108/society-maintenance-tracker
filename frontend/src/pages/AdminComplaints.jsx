import { useEffect, useState } from "react";
import { api } from "../api/client";
import { StatusPill, PriorityPill, OverduePill } from "../components/Pills";
import ComplaintHistory from "../components/ComplaintHistory";

const STATUSES = ["Open", "In Progress", "Resolved"];
const PRIORITIES = ["Low", "Medium", "High"];
const CATEGORIES = ["Plumbing", "Electrical", "Elevator", "Cleanliness", "Security", "Parking", "Other"];

function StatCards({ stats }) {
  if (!stats) return null;
  const statusCount = (s) => stats.by_status.find((r) => r.status === s)?.count || 0;
  return (
    <div className="stat-grid">
      <div className="stat-card">
        <div className="stat-value">{stats.total}</div>
        <div className="stat-label">Total complaints</div>
      </div>
      <div className="stat-card">
        <div className="stat-value">{statusCount("Open")}</div>
        <div className="stat-label">Open</div>
      </div>
      <div className="stat-card">
        <div className="stat-value">{statusCount("In Progress")}</div>
        <div className="stat-label">In progress</div>
      </div>
      <div className="stat-card">
        <div className="stat-value">{statusCount("Resolved")}</div>
        <div className="stat-label">Resolved</div>
      </div>
      <div className="stat-card accent">
        <div className="stat-value">{stats.overdue_count}</div>
        <div className="stat-label">Overdue (&gt;{stats.overdue_threshold_days}d open)</div>
      </div>
    </div>
  );
}

function AdminTicket({ complaint, onUpdated }) {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState(complaint.status);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);

  async function applyStatus() {
    setBusy(true);
    try {
      const updated = await api.patch(`/api/complaints/${complaint.id}/status`, { status, note });
      setNote("");
      onUpdated(updated);
    } finally {
      setBusy(false);
    }
  }

  async function applyPriority(priority) {
    const updated = await api.patch(`/api/complaints/${complaint.id}/priority`, { priority });
    onUpdated(updated);
  }

  return (
    <div className={`ticket ${complaint.is_overdue ? "is-overdue" : ""}`}>
      <div className="ticket-top">
        <div>
          <span className="ticket-id">#{String(complaint.id).padStart(4, "0")}</span>{" "}
          <span className="ticket-category">{complaint.category}</span>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {complaint.is_overdue && <OverduePill />}
          <StatusPill status={complaint.status} />
          <PriorityPill priority={complaint.priority} />
        </div>
      </div>
      <div className="ticket-desc">{complaint.description}</div>
      <div className="ticket-meta">
        {complaint.photo_path && (
          <img className="photo-thumb" src={api.fileUrl(complaint.photo_path)} alt="Complaint attachment" />
        )}
        <span style={{ color: "var(--text-dim)", fontSize: 12 }}>
          {complaint.resident_name} · raised {new Date(complaint.created_at).toLocaleDateString()}
        </span>
        <button className="btn btn-ghost" style={{ marginLeft: "auto", fontSize: 12 }} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Hide details" : "Manage"}
        </button>
      </div>

      {expanded && (
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--border)" }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Priority</label>
              <select value={complaint.priority} onChange={(e) => applyPriority(e.target.value)}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Set status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="field" style={{ flex: 1, minWidth: 180, marginBottom: 0 }}>
              <label>Note (optional)</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Plumber scheduled for Friday" />
            </div>
            <button className="btn btn-primary" onClick={applyStatus} disabled={busy}>
              {busy ? "Saving…" : "Update"}
            </button>
          </div>
          <ComplaintHistory history={complaint.history} />
        </div>
      )}
    </div>
  );
}

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState(null);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({ status: "", category: "", overdue: "" });
  const [error, setError] = useState("");

  async function load() {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => v && params.append(k, v));
      const [list, dash] = await Promise.all([
        api.get(`/api/complaints?${params.toString()}`),
        api.get("/api/dashboard"),
      ]);
      setComplaints(list);
      setStats(dash);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, [filters]);

  function updateOne(updated) {
    setComplaints((list) => list.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)));
    load(); // refresh dashboard counts + overdue ordering
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin · Complaints</h1>
          <p>Overdue items surface first, then by priority.</p>
        </div>
      </div>

      <StatCards stats={stats} />

      <div className="filter-bar">
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filters.overdue} onChange={(e) => setFilters({ ...filters, overdue: e.target.value })}>
          <option value="">All complaints</option>
          <option value="true">Overdue only</option>
        </select>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {complaints === null && <div className="empty-state">Loading…</div>}
      {complaints?.length === 0 && <div className="empty-state">No complaints match these filters.</div>}
      {complaints?.map((c) => <AdminTicket key={c.id} complaint={c} onUpdated={updateOne} />)}
    </div>
  );
}
