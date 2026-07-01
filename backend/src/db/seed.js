require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./index");

const name = process.env.ADMIN_NAME || "Society Admin";
const email = process.env.ADMIN_EMAIL || "admin@example.com";
const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";

const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);

if (existing) {
  console.log(`Admin account already exists for ${email}. Nothing to do.`);
} else {
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')"
  ).run(name, email, hash);
  console.log(`Admin account created: ${email}`);
  console.log("Log in with the password set in ADMIN_PASSWORD (.env).");
}
