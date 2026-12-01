import bcrypt from 'bcrypt';
import { pool, initSchema } from './db.js';

await initSchema();
const hash = await bcrypt.hash('Demo@1234', 10);
const { rows } = await pool.query(
  `INSERT INTO users (name, email, password_hash) VALUES ('Demo Patient','demo@sweety.app',$1)
   ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash RETURNING id`, [hash]);
const uid = rows[0].id;
const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
const base = [95, 150, 140, 135];
// last ~45 days so daily, month-to-date and previous-month reports all have data
for (let d = 0; d < 45; d++) {
  const date = new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  for (let s = 0; s < 4; s++) {
    if ((d + s) % 7 === 6) continue; // leave a few gaps
    const value = base[s] + ((d * 13 + s * 7) % 41) - 20;
    await pool.query(
      'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      [uid, date, slots[s], value]);
  }
}
console.log('Seeded. Log in with demo@sweety.app / Demo@1234');
await pool.end();
