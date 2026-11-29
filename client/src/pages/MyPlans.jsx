import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { FACILITY, inr } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import Spinner from '../components/Spinner.jsx';

export default function MyPlans() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [plans, setPlans] = useState(null);
  const [selected, setSelected] = useState([]);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    api('/plans').then((d) => setPlans(d.plans)).catch((e) => { toast(e.message, 'error'); setPlans([]); });
  }, [toast]);

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const confirmDelete = async () => {
    try {
      await api(`/plans/${toDelete._id}`, { method: 'DELETE' });
      setPlans((p) => p.filter((x) => x._id !== toDelete._id));
      setSelected((s) => s.filter((x) => x !== toDelete._id));
      toast('Plan deleted');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setToDelete(null);
    }
  };

  if (!plans) return <Spinner full />;

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>My plans</h1>
          <p className="muted">Select two or more plans to merge their groceries into one list.</p>
        </div>
        <Link to="/planner" className="btn btn-primary"><Icon name="plus" size={16} /> New plan</Link>
      </div>

      {plans.length === 0 ? (
        <div className="card empty">
          <div className="empty-emoji">📋</div>
          <h3>No saved plans yet</h3>
          <p className="muted">Generate a plan and save it to see it here.</p>
          <Link to="/planner" className="btn btn-primary">Create your first plan</Link>
        </div>
      ) : (
        <div className="plan-grid">
          {plans.map((p) => {
            const on = selected.includes(p._id);
            return (
              <article key={p._id} className={`card plan-card ${on ? 'selected' : ''}`}>
                <label className="select-box">
                  <input type="checkbox" checked={on} onChange={() => toggle(p._id)} />
                  <span>{on ? 'Selected' : 'Select'}</span>
                </label>
                <h3><Link to={`/plans/${p._id}`}>{p.title}</Link></h3>
                <div className="plan-meta">
                  <span className="pill pill-soft">{p.diet === 'veg' ? '🥬 Veg' : '🍗 Non-veg'}</span>
                  <span className="pill pill-soft">{FACILITY[p.cookingFacility]?.label}</span>
                  {p.source === 'ai' && <span className="pill pill-brand">AI</span>}
                </div>
                <div className="plan-stats">
                  <div><small>Weekly cost</small><strong>{inr(p.totalCost)}</strong></div>
                  <div><small>Budget</small><strong>{inr(p.dailyBudget * 7)}</strong></div>
                </div>
                <small className="muted">Saved {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small>
                <div className="card-actions">
                  <Link to={`/plans/${p._id}`} className="btn btn-ghost btn-sm"><Icon name="edit" size={14} /> Edit</Link>
                  <Link to={`/groceries?ids=${p._id}`} className="btn btn-ghost btn-sm"><Icon name="cart" size={14} /> Groceries</Link>
                  <button className="icon-btn danger" onClick={() => setToDelete(p)} aria-label={`Delete ${p.title}`}>
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selected.length > 0 && (
        <div className="floating-bar">
          <span>{selected.length} plan{selected.length > 1 ? 's' : ''} selected</span>
          <button className="btn btn-light btn-sm" onClick={() => navigate(`/groceries?ids=${selected.join(',')}`)}>
            <Icon name="cart" size={14} /> Merge grocery list
          </button>
          <button className="icon-btn light" onClick={() => setSelected([])} aria-label="Clear selection"><Icon name="x" size={16} /></button>
        </div>
      )}

      {toDelete && (
        <Modal
          title="Delete this plan?"
          onClose={() => setToDelete(null)}
          actions={
            <>
              <button className="btn btn-ghost" onClick={() => setToDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
            </>
          }
        >
          <p>“{toDelete.title}” will be removed permanently.</p>
        </Modal>
      )}
    </div>
  );
}
