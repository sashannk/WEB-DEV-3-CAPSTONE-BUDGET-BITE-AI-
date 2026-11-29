import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORY_LABEL } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import Spinner from '../components/Spinner.jsx';

export default function Groceries() {
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const [plans, setPlans] = useState(null);
  const [items, setItems] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [checked, setChecked] = useState({});

  const selected = useMemo(() => (params.get('ids') || '').split(',').filter(Boolean), [params]);

  useEffect(() => {
    api('/plans').then((d) => setPlans(d.plans)).catch((e) => { toast(e.message, 'error'); setPlans([]); });
  }, [toast]);

  // merged grocery list (server-side aggregation) whenever the selection changes
  useEffect(() => {
    setChecked({});
    if (selected.length === 0) { setItems([]); return; }
    setLoadingList(true);
    api('/grocery/merge', { method: 'POST', body: { planIds: selected } })
      .then((d) => setItems(d.items))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoadingList(false));
  }, [selected, toast]);

  const toggle = (id) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
    setParams(next.length ? { ids: next.join(',') } : {}, { replace: true });
  };

  const grouped = useMemo(() => {
    const g = {};
    items.forEach((it) => { (g[it.category] ||= []).push(it); });
    return g;
  }, [items]);

  const doneCount = items.filter((i) => checked[i.key]).length;

  const copyList = async () => {
    const text = Object.entries(grouped)
      .map(([cat, list]) => `${CATEGORY_LABEL[cat] || cat}\n${list.map((i) => `- ${i.name}: ${i.quantity} ${i.unit}`).join('\n')}`)
      .join('\n\n');
    try { await navigator.clipboard.writeText(text); toast('Grocery list copied'); } catch { toast('Could not copy', 'error'); }
  };

  if (!plans) return <Spinner full />;

  return (
    <div className="container">
      <div className="page-head no-print">
        <div>
          <h1>Grocery list</h1>
          <p className="muted">Pick one or more saved plans. Matching ingredients are added together.</p>
        </div>
        {items.length > 0 && (
          <div className="head-actions">
            <button className="btn btn-ghost" onClick={copyList}><Icon name="copy" size={16} /> Copy</button>
            <button className="btn btn-primary" onClick={() => window.print()}><Icon name="print" size={16} /> Print</button>
          </div>
        )}
      </div>

      {plans.length === 0 ? (
        <div className="card empty">
          <div className="empty-emoji">🛒</div>
          <h3>Save a plan first</h3>
          <p className="muted">Your grocery list is built from your saved meal plans.</p>
          <Link to="/planner" className="btn btn-primary">Create a plan</Link>
        </div>
      ) : (
        <div className="grocery-grid">
          <aside className="card picker no-print">
            <h3>Saved plans</h3>
            <ul>
              {plans.map((p) => (
                <li key={p._id}>
                  <label className={`pick ${selected.includes(p._id) ? 'on' : ''}`}>
                    <input type="checkbox" checked={selected.includes(p._id)} onChange={() => toggle(p._id)} />
                    <span>
                      <b>{p.title}</b>
                      <small>{new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </aside>

          <section className="card list-card">
            {selected.length === 0 ? (
              <div className="empty small">
                <div className="empty-emoji">👈</div>
                <p className="muted">Select a plan to see its groceries.</p>
              </div>
            ) : loadingList ? (
              <Spinner />
            ) : (
              <>
                <div className="list-head">
                  <div>
                    <h3>{items.length} items</h3>
                    <small className="muted">Merged from {selected.length} plan{selected.length > 1 ? 's' : ''}</small>
                  </div>
                  <span className="pill pill-green">{doneCount}/{items.length} picked up</span>
                </div>
                {Object.entries(grouped).map(([cat, list]) => (
                  <div key={cat} className="g-group">
                    <h4>{CATEGORY_LABEL[cat] || cat}</h4>
                    <ul>
                      {list.map((it) => (
                        <li key={it.key} className={checked[it.key] ? 'done' : ''}>
                          <label>
                            <input
                              type="checkbox"
                              checked={!!checked[it.key]}
                              onChange={() => setChecked((c) => ({ ...c, [it.key]: !c[it.key] }))}
                            />
                            <span className="g-name">{it.name}</span>
                            <span className="g-qty">{it.quantity} {it.unit}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
