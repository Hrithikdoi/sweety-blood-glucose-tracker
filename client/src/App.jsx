import { useEffect, useState } from 'react';
import { api } from './api.js';

const SLOTS = { morning: 'Morning (fasting)', after_breakfast: 'After breakfast', after_lunch: 'After lunch', after_dinner: 'After dinner' };
const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const fmt = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const logout = () => { localStorage.clear(); setUser(null); };
  if (!user) return <AuthForm onAuth={setUser} />;
  return (
    <main>
      <header><h1>Sweety</h1><span>{user.name} <button className="link" onClick={logout}>Log out</button></span></header>
      <Dashboard />
    </main>
  );
}

function AuthForm({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setError('');
    try {
      const { token, user } = await api(`/auth/${mode}`, { method: 'POST', body: f });
      localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); onAuth(user);
    } catch (err) { setError(err.message); }
  }
  return (
    <main>
      <form className="card" onSubmit={submit}>
        <h1>Sweety</h1>
        {mode === 'register' && <label>Name<input value={f.name} onChange={set('name')} required /></label>}
        <label>Email<input type="email" value={f.email} onChange={set('email')} required /></label>
        <label>Password<input type="password" value={f.password} onChange={set('password')} required /></label>
        {error && <div className="error" role="alert">{error}</div>}
        <button>{mode === 'login' ? 'Log in' : 'Create account'}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}
        </button>
      </form>
    </main>
  );
}

function Dashboard() {
  const [date, setDate] = useState(today());
  const [report, setReport] = useState(null);
  const [form, setForm] = useState({ slot: 'morning', value: '' });
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');

  const load = () => api(`/reports?date=${date}`).then(setReport).catch((e) => setError(e.message));
  useEffect(() => { load(); setEditId(null); }, [date]);

  async function save(e) {
    e.preventDefault(); setError('');
    try {
      const body = { date, ...form };
      await (editId ? api(`/readings/${editId}`, { method: 'PUT', body }) : api('/readings', { method: 'POST', body }));
      setForm({ slot: form.slot, value: '' }); setEditId(null); load();
    } catch (err) { setError(err.message); }
  }
  async function remove(id) {
    if (!confirm('Delete this reading?')) return;
    try { await api(`/readings/${id}`, { method: 'DELETE' }); load(); } catch (err) { setError(err.message); }
  }

  return (
    <>
      <form className="row" onSubmit={save} noValidate>
        <label>Date<input type="date" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
        <label>Time slot
          <select value={form.slot} onChange={(e) => setForm({ ...form, slot: e.target.value })}>
            {Object.entries(SLOTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Glucose (mg/dl)<input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></label>
        <button>{editId ? 'Save changes' : 'Add reading'}</button>
        {editId && <button type="button" className="link" onClick={() => { setEditId(null); setForm({ slot: 'morning', value: '' }); setError(''); }}>Cancel</button>}
      </form>
      {error && <div className="error" role="alert">{error}</div>}

      {report && (
        <>
          <Report title="Daily" r={report.daily} range={fmt(report.daily.from)}>
            {report.daily.readings.length > 0 && (
              <ul>
                {report.daily.readings.map((r) => (
                  <li key={r.id}>
                    <span>{SLOTS[r.slot]}: <b>{r.value}</b> mg/dl</span>
                    <span>
                      <button className="link" onClick={() => { setEditId(r.id); setForm({ slot: r.slot, value: r.value }); setError(''); }}>Edit</button>
                      <button className="link danger" onClick={() => remove(r.id)}>Delete</button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Report>
          <Report title="Month to date" r={report.monthToDate} range={`${fmt(report.monthToDate.from)} – ${fmt(report.monthToDate.to)}`} />
          <Report title="Previous month" r={report.previousMonth} range={`${fmt(report.previousMonth.from)} – ${fmt(report.previousMonth.to)}`} />
        </>
      )}
    </>
  );
}

function Report({ title, range, r, children }) {
  return (
    <>
      <h2>{title}: {range}</h2>
      <section>
        {r.count === 0 ? <p className="empty">No readings for this period yet. Add one above to see your numbers.</p> : (
          <div className="stats">
            <div><b>{r.highest}</b>Highest</div><div><b>{r.lowest}</b>Lowest</div>
            <div><b>{r.average}</b>Average</div><div><b>{r.count}</b>Readings</div>
          </div>
        )}
        {children}
      </section>
    </>
  );
}
