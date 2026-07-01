export default function ComplaintHistory({ history }) {
  if (!history?.length) return null;
  return (
    <div className="history">
      {history.map((h) => (
        <div className="history-item" key={h.id}>
          <div className="history-dot" />
          <div className="history-body">
            <div className="status">{h.status}{h.note ? ` — ${h.note}` : ""}</div>
            <div className="meta">
              {h.actor_name} ({h.actor_role}) · {new Date(h.created_at).toLocaleString()}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
