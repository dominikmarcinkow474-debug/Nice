const express = require('express');
const session = require('express-session');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const app = express();
const PORT = process.env.PORT || 3000;
const secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 32) {
  console.error('Set SESSION_SECRET to a random secret with at least 32 characters.');
  process.exit(1);
}

const dataDir = process.env.DATA_DIR || (process.env.NODE_ENV === 'production' ? '/var/data' : __dirname);
fs.mkdirSync(dataDir, { recursive: true });
const usersFile = path.join(dataDir, 'users.json');
if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, '[]', { mode: 0o600 });
function readUsers() {
  try { return JSON.parse(fs.readFileSync(usersFile, 'utf8')); }
  catch { return []; }
}
function writeUsers(users) {
  const temp = usersFile + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(temp, usersFile);
}
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}
function verifyPassword(password, user) {
  const candidate = crypto.scryptSync(password, user.salt, 64);
  const stored = Buffer.from(user.passwordHash, 'hex');
  return stored.length === candidate.length && crypto.timingSafeEqual(stored, candidate);
}
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(session({
  name: 'chess_site_session', secret, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/api/me', (req, res) => {
  if (!req.session.userEmail) return res.json({ loggedIn: false });
  res.json({ loggedIn: true, email: req.session.userEmail });
});
app.post('/api/register', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Bitte gib eine gültige E-Mail-Adresse ein.' });
  if (password.length < 10) return res.status(400).json({ error: 'Das Passwort muss mindestens 10 Zeichen lang sein.' });
  const users = readUsers();
  if (users.some(u => u.email === email)) return res.status(409).json({ error: 'Für diese E-Mail gibt es bereits ein Konto.' });
  const { salt, hash } = hashPassword(password);
  users.push({ email, salt, passwordHash: hash, createdAt: new Date().toISOString() });
  writeUsers(users);
  req.session.userEmail = email;
  res.json({ ok: true, email });
});
app.post('/api/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = readUsers().find(u => u.email === email);
  if (!user || !verifyPassword(password, user)) return res.status(401).json({ error: 'E-Mail oder Passwort ist falsch.' });
  req.session.userEmail = email;
  res.json({ ok: true, email });
});
app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.listen(PORT, () => console.log(`Website listening on port ${PORT}`));
