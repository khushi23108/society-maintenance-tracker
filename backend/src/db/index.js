const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

const dbPath = process.env.DATABASE_PATH || "./data/tracker.db";
const resolvedPath = path.resolve(dbPath);

// Make sure the folder that will hold the SQLite file exists.
fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

const db = new Database(resolvedPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Apply schema every boot; CREATE TABLE IF NOT EXISTS makes this safe/idempotent.
const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
db.exec(schema);

module.exports = db;
