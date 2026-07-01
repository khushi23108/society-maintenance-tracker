const express = require("express");
const db = require("../db");
const { authenticate, authorize } = require("../middleware/auth");
const { sendImportantNoticeEmail } = require("../utils/mailer");

const router = express.Router();

// Pinned (important) notices always float to the top, newest first within each group.
router.get("/", authenticate, (req, res) => {
  const notices = db
    .prepare(
      `SELECT n.*, u.name as author_name FROM notices n JOIN users u ON u.id = n.created_by
       ORDER BY n.is_important DESC, n.created_at DESC`
    )
    .all();
  res.json(notices);
});

router.post("/", authenticate, authorize("admin"), async (req, res) => {
  const { title, body, is_important } = req.body;
  if (!title || !body) {
    return res.status(400).json({ error: "title and body are required" });
  }

  const info = db
    .prepare("INSERT INTO notices (title, body, is_important, created_by) VALUES (?, ?, ?, ?)")
    .run(title, body, is_important ? 1 : 0, req.user.id);

  const notice = db.prepare("SELECT * FROM notices WHERE id = ?").get(info.lastInsertRowid);

  if (is_important) {
    const residents = db.prepare("SELECT * FROM users WHERE role = 'resident'").all();
    // Don't block the response on email delivery.
    sendImportantNoticeEmail(residents, notice);
  }

  res.status(201).json(notice);
});

module.exports = router;
