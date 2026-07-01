const express = require("express");
const db = require("../db");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();
const OVERDUE_DAYS = () => Number(process.env.OVERDUE_THRESHOLD_DAYS || 5);

router.get("/", authenticate, authorize("admin"), (req, res) => {
  const byStatus = db
    .prepare("SELECT status, COUNT(*) as count FROM complaints GROUP BY status")
    .all();

  const byCategory = db
    .prepare("SELECT category, COUNT(*) as count FROM complaints GROUP BY category")
    .all();

  const overdue = db
    .prepare(
      `SELECT COUNT(*) as count FROM complaints
       WHERE status != 'Resolved' AND julianday('now') - julianday(created_at) > ?`
    )
    .get(OVERDUE_DAYS());

  const total = db.prepare("SELECT COUNT(*) as count FROM complaints").get();

  res.json({
    total: total.count,
    by_status: byStatus,
    by_category: byCategory,
    overdue_count: overdue.count,
    overdue_threshold_days: OVERDUE_DAYS(),
  });
});

module.exports = router;
