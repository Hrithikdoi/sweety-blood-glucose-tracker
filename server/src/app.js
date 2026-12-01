import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { validateReading, stats, reportRanges, todayStr } from './logic.js';

const app = express();
app.use(cors(), express.json());

const fail = (res, code, error) => res.status(code).json({ error });
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e); fail(res, 500, 'Something went wrong.'); });
const token = (u) => jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

function auth(req, res, next) {
  try {
    req.userId = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET).id;
    next();
  } catch {
    fail(res, 401, 'Please log in again.');
  }
}

// ---------- auth ----------
app.post('/api/auth/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim()) return fail(res, 422, 'Please enter your name.');
  if (!/^\S+@\S+\.\S+$/.test(email || '')) return fail(res, 422, 'Please enter a valid email.');
  if (!password || password.length < 8) return fail(res, 422, 'Password must be at least 8 characters.');
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, lower($2), $3) RETURNING id, name, email',
      [name.trim(), email, hash]);
    res.status(201).json({ token: token(rows[0]), user: rows[0] });
  } catch (e) {
    if (e.code === '23505') return fail(res, 409, 'An account with this email already exists.');
    throw e;
  }
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = lower($1)', [req.body.email || '']);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password_hash))) return fail(res, 401, 'Incorrect email or password.');
  res.json({ token: token(u), user: { id: u.id, name: u.name, email: u.email } });
}));

// ---------- readings (always scoped to the logged-in user) ----------
const COLS = 'id, to_char(reading_date, \'YYYY-MM-DD\') AS date, slot, value';
const sameDay = async (userId, date, excludeId = 0) =>
  (await pool.query('SELECT slot FROM readings WHERE user_id=$1 AND reading_date=$2 AND id<>$3', [userId, date, excludeId])).rows;

app.get('/api/readings', auth, wrap(async (req, res) => {
  const date = req.query.date;
  const { rows } = await pool.query(
    `SELECT ${COLS} FROM readings WHERE user_id=$1 AND ($2::date IS NULL OR reading_date=$2) ORDER BY reading_date DESC, id`,
    [req.userId, date || null]);
  res.json(rows);
}));

app.post('/api/readings', auth, wrap(async (req, res) => {
  const { date, slot, value } = req.body;
  const err = validateReading(req.body, await sameDay(req.userId, date), todayStr());
  if (err) return fail(res, 422, err);
  const { rows } = await pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1,$2,$3,$4) RETURNING ${COLS}`,
    [req.userId, date, slot, Number(value)]);
  res.status(201).json(rows[0]);
}));

app.put('/api/readings/:id', auth, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const { date, slot, value } = req.body;
  const err = validateReading(req.body, await sameDay(req.userId, date, id), todayStr());
  if (err) return fail(res, 422, err);
  const { rows } = await pool.query(
    `UPDATE readings SET reading_date=$3, slot=$4, value=$5 WHERE id=$1 AND user_id=$2 RETURNING ${COLS}`,
    [id, req.userId, date, slot, Number(value)]);
  rows[0] ? res.json(rows[0]) : fail(res, 404, 'Reading not found.');
}));

app.delete('/api/readings/:id', auth, wrap(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM readings WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  rowCount ? res.status(204).end() : fail(res, 404, 'Reading not found.');
}));

// ---------- reports ----------
app.get('/api/reports', auth, wrap(async (req, res) => {
  const selected = req.query.date || todayStr();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(selected)) return fail(res, 422, 'Please choose a valid date.');
  const ranges = reportRanges(selected);
  const out = {};
  for (const [key, r] of Object.entries(ranges)) {
    const { rows } = await pool.query(
      `SELECT ${COLS} FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3 ORDER BY reading_date, id`,
      [req.userId, r.from, r.to]);
    out[key] = { ...r, ...stats(rows.map((x) => x.value)) };
    if (key === 'daily') out[key].readings = rows;
  }
  res.json(out);
}));

export default app;
