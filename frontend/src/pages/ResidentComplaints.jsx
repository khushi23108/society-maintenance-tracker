import { useEffect, useState } from "react";
import { api } from "../api/client";
import { StatusPill, PriorityPill } from "../components/Pills";
import ComplaintHistory from "../components/ComplaintHistory";
import RaiseComplaintForm from "./RaiseComplaintForm";

export default function ResidentComplaints() {
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(null);

  async function load() {
    try {
      const data = await api.get("/api/complaints/mine");
      setComplaints(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Your complaints</h1>
          <p>Raise a new complaint or check progress on existing ones.</p>
        </div>
      </div>

      <RaiseComplaintForm onCreated={(created) => setComplaints((c) => [created, ...(c || [])])} />

      {error && <div className="error-banner">{error}</div>}

      {complaints === null && <div className="empty-state">Loading…</div>}
      {complaints?.length === 0 && (
        <div className="empty-state">No complaints yet — anything you raise will show up here.</div>
      )}

      {complaints?.map((c) => (
        <div key={c.id} className="ticket">
          <div className="ticket-top">
            <div>
              <span className="ticket-id">#{String(c.id).padStart(4, "0")}</span>{" "}
              <span className="ticket-category">{c.category}</span>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <StatusPill status={c.status} />
              <PriorityPill priority={c.priority} />
            </div>
          </div>
          <div className="ticket-desc">{c.description}</div>
          <div className="ticket-meta">
            {c.photo_path && (
              <img className="photo-thumb" src={api.fileUrl(c.photo_path)} alt="Complaint attachment" />
            )}
            <span style={{ color: "var(--text-dim)", fontSize: 12 }}>
              Raised {new Date(c.created_at).toLocaleDateString()}
            </span>
            <button
              className="btn btn-ghost"
              style={{ marginLeft: "auto", fontSize: 12 }}
              onClick={() => setExpanded(expanded === c.id ? null : c.id)}
            >
              {expanded === c.id ? "Hide history" : "View history"}
            </button>
          </div>
          {expanded === c.id && <ComplaintHistory history={c.history} />}
        </div>
      ))}
    </div>
  );
}
