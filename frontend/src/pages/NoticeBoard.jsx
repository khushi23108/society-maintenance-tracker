import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function NoticeBoard() {
  const { user } = useAuth();
  const [notices, setNotices] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [important, setImportant] = useState(false);
  const [error, setError] = useState("");
  const [posting, setPosting] = useState(false);

  async function load() {
    try {
      setNotices(await api.get("/api/notices"));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function handlePost(e) {
    e.preventDefault();
    setPosting(true);
    setError("");
    try {
      const notice = await api.post("/api/notices", { title, body, is_important: important });
      setNotices((n) => {
        const updated = [notice, ...(n || [])];
        return updated.sort((a, b) => Number(b.is_important) - Number(a.is_important));
      });
      setTitle(""); setBody(""); setImportant(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setPosting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Notice board</h1>
          <p>Pinned notices stay at the top. Important notices are also emailed to residents.</p>
        </div>
      </div>

      {user.role === "admin" && (
        <form className="card" onSubmit={handlePost} style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 14 }}>Post a notice</h3>
          {error && <div className="error-banner">{error}</div>}
          <div className="field">
            <label htmlFor="title">Title</label>
            <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="body">Message</label>
            <textarea id="body" value={body} onChange={(e) => setBody(e.target.value)} required />
          </div>
          <div className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <input
              id="important"
              type="checkbox"
              style={{ width: "auto" }}
              checked={important}
              onChange={(e) => setImportant(e.target.checked)}
            />
            <label htmlFor="important" style={{ margin: 0 }}>Mark as important (pin + email residents)</label>
          </div>
          <button className="btn btn-primary" type="submit" disabled={posting}>
            {posting ? "Posting…" : "Post notice"}
          </button>
        </form>
      )}

      {notices === null && <div className="empty-state">Loading…</div>}
      {notices?.length === 0 && <div className="empty-state">No notices yet.</div>}
      {notices?.map((n) => (
        <div key={n.id} className={`notice-card ${n.is_important ? "pinned" : ""}`}>
          <div className="notice-title">
            {n.is_important && <span className="pill pill-high">Pinned</span>}
            {n.title}
          </div>
          <div className="notice-meta">
            {n.author_name} · {new Date(n.created_at).toLocaleString()}
          </div>
          <div className="notice-body">{n.body}</div>
        </div>
      ))}
    </div>
  );
}
