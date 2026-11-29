import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { EXPENSE_CATEGORIES, inr, shortDate, todayISO } from '../lib/format.js';
import BudgetMeter from '../components/BudgetMeter.jsx';
import Icon from '../components/Icon.jsx';
import Spinner from '../components/Spinner.jsx';

const CAT_COLORS = { groceries: '#2F6B4F', mess: '#E9703E', 'eating-out': '#C2410C', snacks: '#E7B24A', other: '#8A9A92' };

function WeeklyChart({ weeks, budget }) {
  const W = 640, H = 230, padL = 44, padB = 30, padT = 14;
  const max = Math.max(budget * 1.25, ...weeks.map((w) => w.spent), 1);
  const innerW = W - padL - 10;
  const innerH = H - padB - padT;
  const bw = innerW / weeks.length;
  const y = (v) => padT + innerH - (v / max) * innerH;
  const ticks = [0, 0.5, 1].map((t) => Math.round((max * t) / 10) * 10);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Weekly spend versus budget">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - 10} y1={y(t)} y2={y(t)} className="grid-line" />
          <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="axis-text">{t}</text>
        </g>
      ))}
      {weeks.map((w, i) => {
        const x = padL + i * bw + bw * 0.2;
        const h = (w.spent / max) * innerH;
        return (
          <g key={w.weekStart}>
            <rect x={x} y={padT + innerH - h} width={bw * 0.6} height={Math.max(h, 0)} rx="6" className={w.overBudget ? 'bar bar-over' : 'bar'}>
              <title>{`Week of ${shortDate(w.weekStart)}: ${inr(w.spent)}`}</title>
            </rect>
            <text x={x + bw * 0.3} y={H - 10} textAnchor="middle" className="axis-text">{shortDate(w.weekStart)}</text>
          </g>
        );
      })}
      <line x1={padL} x2={W - 10} y1={y(budget)} y2={y(budget)} className="budget-line" />
      <text x={W - 12} y={y(budget) - 6} textAnchor="end" className="budget-label">Budget {inr(budget)}</text>
    </svg>
  );
}

export default function Tracker() {
  const { toast } = useToast();
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState({ amount: '', category: 'groceries', note: '', date: todayISO(), plan: '' });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, e, p] = await Promise.all([api('/expenses/summary?weeks=8'), api('/expenses?limit=30'), api('/plans')]);
      setSummary(s);
      setExpenses(e.expenses);
      setPlans(p.plans);
    } catch (err) {
      toast(err.message, 'error');
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setFormError(''); };

  const submit = async (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!amount || amount < 1) { setFormError('Enter an amount of at least ₹1'); return; }
    setBusy(true);
    try {
      await api('/expenses', { method: 'POST', body: { ...form, amount, plan: form.plan || null } });
      setForm((f) => ({ ...f, amount: '', note: '' }));
      toast('Expense added');
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    try {
      await api(`/expenses/${id}`, { method: 'DELETE' });
      toast('Expense removed');
      await load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (!summary) return <Spinner full />;

  const { thisWeek, weekly, weeklyBudget } = summary;
  const catTotal = thisWeek.byCategory.reduce((s, c) => s + c.total, 0);

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Spend tracker</h1>
          <p className="muted">Your weekly spend against a {inr(weeklyBudget)} budget ({inr(summary.dailyBudget)}/day).</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="card stat"><small>Spent this week</small><strong>{inr(thisWeek.spent)}</strong></div>
        <div className={`card stat ${thisWeek.remaining < 0 ? 'bad' : 'good'}`}>
          <small>{thisWeek.remaining < 0 ? 'Over budget by' : 'Left this week'}</small>
          <strong>{inr(Math.abs(thisWeek.remaining))}</strong>
        </div>
        <div className="card stat"><small>Daily average</small><strong>{inr(thisWeek.dailyAverage)}</strong></div>
        <div className="card stat"><small>Days left</small><strong>{thisWeek.daysLeft}</strong></div>
      </div>

      <div className="tracker-grid">
        <div className="card">
          <h3>This week</h3>
          <BudgetMeter value={thisWeek.spent} budget={weeklyBudget} label="of weekly budget" />
          {catTotal > 0 && (
            <>
              <div className="cat-bar">
                {thisWeek.byCategory.map((c) => (
                  <span key={c.category} style={{ width: `${(c.total / catTotal) * 100}%`, background: CAT_COLORS[c.category] }} title={`${c.category}: ${inr(c.total)}`} />
                ))}
              </div>
              <ul className="legend">
                {thisWeek.byCategory.map((c) => (
                  <li key={c.category}><i style={{ background: CAT_COLORS[c.category] }} />{c.category} <b>{inr(c.total)}</b></li>
                ))}
              </ul>
            </>
          )}
          <h3 className="mt">Last 8 weeks</h3>
          <WeeklyChart weeks={weekly} budget={weeklyBudget} />
        </div>

        <div className="stack">
          <form className="card form-card" onSubmit={submit} noValidate>
            <h3>Add expense</h3>
            <label className="field">
              <span>Amount (₹)</span>
              <input type="number" min="1" value={form.amount} onChange={(e) => set({ amount: e.target.value })} placeholder="e.g. 120" />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Category</span>
                <select value={form.category} onChange={(e) => set({ category: e.target.value })}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Date</span>
                <input type="date" max={todayISO()} value={form.date} onChange={(e) => set({ date: e.target.value })} />
              </label>
            </div>
            <label className="field">
              <span>Linked plan (optional)</span>
              <select value={form.plan} onChange={(e) => set({ plan: e.target.value })}>
                <option value="">None</option>
                {plans.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Note</span>
              <input value={form.note} maxLength={120} onChange={(e) => set({ note: e.target.value })} placeholder="Vegetables from market" />
            </label>
            {formError && <div className="alert alert-error" role="alert">{formError}</div>}
            <button className="btn btn-primary btn-block" disabled={busy}><Icon name="plus" size={16} /> {busy ? 'Adding…' : 'Add expense'}</button>
          </form>

          <div className="card">
            <h3>Recent expenses</h3>
            {expenses.length === 0 ? (
              <p className="muted">No expenses logged yet.</p>
            ) : (
              <ul className="expense-list">
                {expenses.map((x) => (
                  <li key={x._id}>
                    <i style={{ background: CAT_COLORS[x.category] }} />
                    <div>
                      <b>{x.note || x.category}</b>
                      <small>{shortDate(x.date)} · {x.category}{x.plan?.title ? ` · ${x.plan.title}` : ''}</small>
                    </div>
                    <strong>{inr(x.amount)}</strong>
                    <button className="icon-btn danger" onClick={() => remove(x._id)} aria-label="Delete expense"><Icon name="trash" size={15} /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
