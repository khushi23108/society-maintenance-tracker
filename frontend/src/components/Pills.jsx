export function StatusPill({ status }) {
  const cls = { Open: "pill-open", "In Progress": "pill-inprogress", Resolved: "pill-resolved" }[status];
  return <span className={`pill ${cls}`}>{status}</span>;
}

export function PriorityPill({ priority }) {
  const cls = { Low: "pill-low", Medium: "pill-medium", High: "pill-high" }[priority];
  return <span className={`pill ${cls}`}>{priority} priority</span>;
}

export function OverduePill() {
  return <span className="pill pill-overdue">Overdue</span>;
}
