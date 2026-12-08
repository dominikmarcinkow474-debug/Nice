const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_DIR = process.env.DB_DIR || path.join(__dirname, "data");
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  console.error("Set SESSION_SECRET to a random secret with at least 32 characters.");
  process.exit(1);
}

fs.mkdirSync(DB_DIR, { recursive: true });
const db = new Database(path.join(DB_DIR, "accounts.sqlite"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  }
}));
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

app.use(session({
  store: new SQLiteStore({
    db: "sessions.sqlite",
    dir: DB_DIR,
    concurrentDB: true
  }),
  name: "chesssite.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Zu viele Versuche. Bitte warte 15 Minuten." }
});

function cleanUsername(value) {
  return typeof value === "string" ? value.trim() : "";
}

function requireSameOrigin(req, res, next) {
  const origin = req.get("origin");
  if (origin) {
    try {
      const expected = new URL(`${req.protocol}://${req.get("host")}`).origin;
      if (new URL(origin).origin !== expected) {
        return res.status(403).json({ error: "Ungültige Anfrage." });
      }
    } catch {
      return res.status(403).json({ error: "Ungültige Anfrage." });
    }
  }
  next();
}

app.use("/api", requireSameOrigin);

app.post("/api/register", authLimiter, async (req, res) => {
  const username = cleanUsername(req.body.username);
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({
      error: "Der Benutzername muss 3–20 Zeichen haben und darf nur Buchstaben, Zahlen und _ enthalten."
    });
  }
  if (password.length < 10 || password.length > 72) {
    return res.status(400).json({ error: "Das Passwort muss 10–72 Zeichen lang sein." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = db.prepare(
      "INSERT INTO users (username, password_hash) VALUES (?, ?)"
    ).run(username, passwordHash);

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: "Sitzung konnte nicht erstellt werden." });
      req.session.userId = Number(result.lastInsertRowid);
      req.session.username = username;
      req.session.save((saveErr) => {
        if (saveErr) return res.status(500).json({ error: "Sitzung konnte nicht gespeichert werden." });
        res.status(201).json({ message: "Account erstellt.", username });
      });
    });
  } catch (error) {
    if (error && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ error: "Dieser Benutzername ist bereits vergeben." });
    }
    console.error(error);
    res.status(500).json({ error: "Serverfehler beim Erstellen des Accounts." });
  }
});

app.post("/api/login", authLimiter, async (req, res) => {
  const username = cleanUsername(req.body.username);
  const password = typeof req.body.password === "string" ? req.body.password : "";

  const user = db.prepare(
    "SELECT id, username, password_hash FROM users WHERE username = ? COLLATE NOCASE"
  ).get(username);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Benutzername oder Passwort ist falsch." });
  }

  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: "Anmeldung fehlgeschlagen." });
    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.save((saveErr) => {
      if (saveErr) return res.status(500).json({ error: "Sitzung konnte nicht gespeichert werden." });
      res.json({ message: "Erfolgreich angemeldet.", username: user.username });
    });
  });
});

app.get("/api/me", (req, res) => {
  if (!req.session.userId) return res.json({ loggedIn: false });
  res.json({ loggedIn: true, username: req.session.username });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: "Abmeldung fehlgeschlagen." });
    res.clearCookie("chesssite.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax"
    });
    res.json({ message: "Abgemeldet." });
  });
});

app.use(express.static(path.join(__dirname, "public")));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Chess account website listening on port ${PORT}`);
});