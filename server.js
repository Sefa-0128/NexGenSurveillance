const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const path = require("path");
const db = require("./db");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname)));

const SECRET = process.env.JWT_SECRET || "nexgen-local-development-secret";

if (!process.env.JWT_SECRET && process.env.NODE_ENV === "production") {
  console.warn("JWT_SECRET is not set. Set it in production before accepting logins.");
}


const CREATED_AT_SELECT = "DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS created_at";

function ensureUserSchema() {
  const alterStatements = [
    "ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) NULL",
    "ALTER TABLE users ADD COLUMN reset_expires DATETIME NULL",
    "ALTER TABLE users ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP"
  ];

  alterStatements.forEach((sql) => {
    db.query(sql, (err) => {
      if (!err) return;
      if (err.code === "ER_DUP_FIELDNAME") return;
      console.error("Schema migration failed:", err.message);
    });
  });
}

ensureUserSchema();

app.get(["/health", "/api/health"], (req, res) => {
  res.json({ ok: true });
});


// SIGNUP
app.post(["/signup", "/api/signup"], async (req, res) => {
  const { username, email, password } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const normalizedUsername = String(username || "").trim();
  const normalizedPassword = String(password || "").trim();

  if (!normalizedUsername || !normalizedEmail || !normalizedPassword) {
    return res.status(400).json({ error: "All fields are required" });
  }

  db.query(
    "SELECT id FROM users WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1",
    [normalizedEmail, normalizedUsername.toLowerCase()],
    async (lookupErr, lookupResults) => {
      if (lookupErr) {
        console.error("Signup lookup error:", lookupErr.message);
        return res.status(500).json({ error: "Database error" });
      }

      if (lookupResults && lookupResults.length > 0) {
        return res.status(409).json({ error: "Email or username already exists" });
      }

      const hashed = await bcrypt.hash(normalizedPassword, 10);

      db.query(
        "INSERT INTO users (username, email, password, created_at) VALUES (?, ?, ?, NOW())",
        [normalizedUsername, normalizedEmail, hashed],
        (insertErr, insertResult) => {
          if (insertErr) {
            console.error("Signup insert error:", insertErr.message);
            return res.status(409).json({ error: "User already exists" });
          }

          db.query(
            `SELECT ${CREATED_AT_SELECT} FROM users WHERE id=? LIMIT 1`,
            [insertResult.insertId],
            (createdAtErr, createdAtResults) => {
              if (createdAtErr) {
                console.error("Signup created_at lookup error:", createdAtErr.message);
                return res.status(201).json({ message: "Signup successful" });
              }

              res.status(201).json({
                message: "Signup successful",
                created_at: createdAtResults?.[0]?.created_at || null
              });
            }
          );
        }
      );
    }
  );
});


// LOGIN
app.post(["/login", "/api/login"], (req, res) => {
  const { email, username, identifier, password } = req.body;
  const normalizedIdentifier = String(identifier || email || username || "").trim();
  const normalizedLookup = normalizedIdentifier.toLowerCase();
  const normalizedPassword = String(password || "").trim();

  if (!normalizedIdentifier || !normalizedPassword) {
    return res.status(400).json({ error: "Email or username and password are required" });
  }

  db.query(
    `SELECT id, username, email, password, ${CREATED_AT_SELECT} FROM users WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1`,
    [normalizedLookup, normalizedLookup],
    async (err, results) => {
      if (err) {
        console.error("Login DB error:", err.message);
        return res.status(500).json({ error: "Database error" });
      }
      if (!results || results.length === 0) return res.status(404).json({ error: "User not found" });

      const user = results[0];
      const valid = await bcrypt.compare(normalizedPassword, user.password);

      if (!valid) return res.status(401).json({ error: "Wrong password" });

      const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: "7d" });

      res.json({ token, username: user.username, created_at: user.created_at || null });
    }
  );
});


// FORGOT PASSWORD
app.post(["/forgot", "/api/forgot"], (req, res) => {
  const { email } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (!normalizedEmail) {
    return res.status(400).json({ error: "Email is required" });
  }

  const token = crypto.randomBytes(32).toString("hex");

  db.query(
    "UPDATE users SET reset_token=?, reset_expires=DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE email=?",
    [token, normalizedEmail],
    async (err, result) => {
      if (err) return res.status(500).json({ error: "Database error" });
      if (!result || result.affectedRows === 0) {
        return res.status(404).json({ error: "User not found" });
      }

      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      const host = req.get("host");
      const protocol = req.protocol || "http";
      const link = `${protocol}://${host}/forgot.html?token=${token}`;

      try {
        await transporter.sendMail({
          to: normalizedEmail,
          from: process.env.EMAIL_USER,
          subject: "Password Reset - NexGen Surveillance",
          html: `<p>Click the link below to reset your password. This link expires in 1 hour.</p>
                 <a href="${link}">Reset Password</a>
                 <p>If you did not request this, ignore this email.</p>`
        });

        res.json({ message: "Reset link sent" });
      } catch (mailError) {
        console.error("Password reset email failed:", mailError.message);
        res.json({ message: "Email service not configured. Use reset page directly." });
      }
    }
  );
});


// RESET PASSWORD
app.post(["/reset", "/api/reset"], async (req, res) => {
  const { token, email, password } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const normalizedPassword = String(password || "").trim();
  const normalizedToken = String(token || "").trim();

  if (!normalizedPassword) {
    return res.status(400).json({ error: "New password is required" });
  }

  const hashed = await bcrypt.hash(normalizedPassword, 10);

  if (normalizedEmail) {
    db.query(
      "UPDATE users SET password=?, reset_token=NULL, reset_expires=NULL WHERE email=?",
      [hashed, normalizedEmail],
      (err, result) => {
        if (err) {
          console.error("Reset by email failed:", err.message);
          return res.status(500).json({ error: "Error resetting password" });
        }
        if (!result || result.affectedRows === 0) return res.status(404).json({ error: "User not found" });
        res.json({ message: "Password updated" });
      }
    );
    return;
  }

  if (!normalizedToken) {
    return res.status(400).json({ error: "Token or email is required" });
  }

  db.query(
    "UPDATE users SET password=?, reset_token=NULL, reset_expires=NULL WHERE reset_token=? AND (reset_expires IS NULL OR reset_expires > NOW())",
    [hashed, normalizedToken],
    (err, result) => {
      if (err) {
        console.error("Reset by token failed:", err.message);
        return res.status(500).json({ error: "Error resetting password" });
      }
      if (!result || result.affectedRows === 0) return res.status(400).json({ error: "Invalid or expired token" });
      res.json({ message: "Password updated" });
    }
  );
});


// PROFILE (PROTECTED)
app.get(["/profile", "/api/profile"], (req, res) => {
  const token = req.headers["authorization"];

  if (!token) return res.json({ error: "No token" });

  try {
    const decoded = jwt.verify(token, SECRET);

    db.query(`SELECT username, email, ${CREATED_AT_SELECT} FROM users WHERE id=?`, [decoded.id], (err, result) => {
      if (err || !result || result.length === 0) return res.json({ error: "User not found" });
      res.json(result[0]);
    });

  } catch {
    res.json({ error: "Invalid token" });
  }
});


app.use((err, req, res, next) => {
  console.error("Unhandled request error:", err);
  res.status(500).json({ error: "Server error" });
});

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
});

const PORT = Number(process.env.PORT) || 5001;
const HOST = process.env.HOST || "0.0.0.0";
app.listen(PORT, HOST, () => console.log(`Server running on http://${HOST}:${PORT}`));
