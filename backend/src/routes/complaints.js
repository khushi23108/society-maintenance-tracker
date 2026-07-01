const express = require("express");
const db = require("../db");
const { authenticate, authorize } = require("../middleware/auth");
const { upload } = require("../utils/upload");
const { sendStatusChangeEmail } = require("../utils/mailer");

const router = express.Router();

const OVERDUE_DAYS = () => Number(process.env.OVERDUE_THRESHOLD_DAYS || 5);

// A complaint is overdue if it's still open (not Resolved) and it was
// created more than OVERDUE_THRESHOLD_DAYS ago. Computed on read, not
// stored, so changing the threshold in .env re-evaluates every complaint
// immediately with no migration needed.
const OVERDUE_SQL = `
  (status != 'Resolved' AND julianday('now') - julianday(created_at) > ${OVERDUE_DAYS()})
`;

function attachHistory(complaint) {
  const history = db
    .prepare(
      `SELECT h.id, h.status, h.note, h.created_at, u.name as actor_name, u.role as actor_role
       FROM complaint_history h JOIN users u ON u.id = h.actor_id
       WHERE h.complaint_id = ? ORDER BY h.created_at ASC, h.id ASC`
    )
    .all(complaint.id);
  return { ...complaint, history };
}

// ---- Resident: raise a complaint ----
router.post(
  "/",
  authenticate,
  authorize("resident"),
  upload.single("photo"),
  (req, res) => {
    const { category, description } = req.body;
    if (!category || !description) {
      return res.status(400).json({ error: "category and description are required" });
    }

    const photoPath = req.file ? `/uploads/${req.file.filename}` : null;

    const info = db
      .prepare(
        `INSERT INTO complaints (resident_id, category, description, photo_path)
         VALUES (?, ?, ?, ?)`
      )
      .run(req.user.id, category, description, photoPath);

    // The creation itself is the first entry in the history trail.
    db.prepare(
      `INSERT INTO complaint_history (complaint_id, status, note, actor_id) VALUES (?, 'Open', 'Complaint raised', ?)`
    ).run(info.lastInsertRowid, req.user.id);

    const complaint = db.prepare("SELECT * FROM complaints WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json(attachHistory(complaint));
  }
);

// ---- Resident: view own complaints ----
router.get("/mine", authenticate, authorize("resident"), (req, res) => {
  const complaints = db
    .prepare(
      `SELECT *, ${OVERDUE_SQL} as is_overdue FROM complaints WHERE resident_id = ? ORDER BY created_at DESC`
    )
    .all(req.user.id);
  res.json(complaints.map(attachHistory));
});

// ---- Admin: view/filter all complaints ----
router.get("/", authenticate, authorize("admin"), (req, res) => {
  const { status, category, from, to, overdue } = req.query;
  const clauses = [];
  const params = [];

  if (status) {
    clauses.push("status = ?");
    params.push(status);
  }
  if (category) {
    clauses.push("category = ?");
    params.push(category);
  }
  if (from) {
    clauses.push("date(created_at) >= date(?)");
    params.push(from);
  }
  if (to) {
    clauses.push("date(created_at) <= date(?)");
    params.push(to);
  }
  if (overdue === "true") {
    clauses.push(OVERDUE_SQL);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

  // Overdue complaints surface at the top, then by priority, then newest first.
  const complaints = db
    .prepare(
      `SELECT c.*, u.name as resident_name, u.email as resident_email, ${OVERDUE_SQL} as is_overdue
       FROM complaints c JOIN users u ON u.id = c.resident_id
       ${where}
       ORDER BY is_overdue DESC,
                CASE priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END,
                created_at DESC`
    )
    .all(...params);

  res.json(complaints);
});

// ---- View a single complaint (resident: own only, admin: any) ----
router.get("/:id", authenticate, (req, res) => {
  const complaint = db
    .prepare(`SELECT *, ${OVERDUE_SQL} as is_overdue FROM complaints WHERE id = ?`)
    .get(req.params.id);

  if (!complaint) return res.status(404).json({ error: "Complaint not found" });
  if (req.user.role === "resident" && complaint.resident_id !== req.user.id) {
    return res.status(403).json({ error: "You can only view your own complaints" });
  }

  res.json(attachHistory(complaint));
});

// ---- Admin: update status ----
router.patch("/:id/status", authenticate, authorize("admin"), (req, res) => {
  const { status, note } = req.body;
  const validStatuses = ["Open", "In Progress", "Resolved"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${validStatuses.join(", ")}` });
  }

  const complaint = db.prepare("SELECT * FROM complaints WHERE id = ?").get(req.params.id);
  if (!complaint) return res.status(404).json({ error: "Complaint not found" });

  const resolvedAt = status === "Resolved" ? new Date().toISOString() : null;
  db.prepare("UPDATE complaints SET status = ?, resolved_at = ? WHERE id = ?").run(
    status,
    resolvedAt,
    complaint.id
  );
  db.prepare(
    "INSERT INTO complaint_history (complaint_id, status, note, actor_id) VALUES (?, ?, ?, ?)"
  ).run(complaint.id, status, note || null, req.user.id);

  const resident = db.prepare("SELECT * FROM users WHERE id = ?").get(complaint.resident_id);
  sendStatusChangeEmail(resident, complaint, status, note);

  const updated = db.prepare("SELECT * FROM complaints WHERE id = ?").get(complaint.id);
  res.json(attachHistory(updated));
});

// ---- Admin: update priority ----
router.patch("/:id/priority", authenticate, authorize("admin"), (req, res) => {
  const { priority } = req.body;
  const validPriorities = ["Low", "Medium", "High"];
  if (!validPriorities.includes(priority)) {
    return res.status(400).json({ error: `priority must be one of ${validPriorities.join(", ")}` });
  }

  const complaint = db.prepare("SELECT * FROM complaints WHERE id = ?").get(req.params.id);
  if (!complaint) return res.status(404).json({ error: "Complaint not found" });

  db.prepare("UPDATE complaints SET priority = ? WHERE id = ?").run(priority, complaint.id);
  const updated = db.prepare("SELECT * FROM complaints WHERE id = ?").get(complaint.id);
  res.json(attachHistory(updated));
});

module.exports = router;
