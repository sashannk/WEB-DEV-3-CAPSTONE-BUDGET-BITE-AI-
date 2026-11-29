import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import BudgetMeter from '../components/BudgetMeter.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import PlanView from '../components/PlanView.jsx';
import Spinner from '../components/Spinner.jsx';

export default function PlanEditor() {
  const { id } = useParams();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    api(`/plans/${id}`)
      .then((d) => setPlan(d.plan))
      .catch((e) => { toast(e.message, 'error'); navigate('/plans'); });
  }, [id, navigate, toast]);

  const change = (next) => { setPlan(next); setDirty(true); };

  const save = async () => {
    setSaving(true);
    try {
      const d = await api(`/plans/${id}`, {
        method: 'PUT',
        body: { title: plan.title, notes: plan.notes, dailyBudget: plan.dailyBudget, days: plan.days },
      });
      setPlan(d.plan);
      setDirty(false);
      toast('Changes saved');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api(`/plans/${id}`, { method: 'DELETE' });
      toast('Plan deleted');
      navigate('/plans');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  if (!plan) return <Spinner full />;

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <Link to="/plans" className="back-link">← All plans</Link>
          <h1>Edit plan</h1>
        </div>
        <div className="head-actions">
          <Link to={`/groceries?ids=${id}`} className="btn btn-ghost"><Icon name="cart" size={16} /> Grocery list</Link>
          <button className="btn btn-danger-ghost" onClick={() => setConfirm(true)}><Icon name="trash" size={16} /> Delete</button>
          <button className="btn btn-primary" onClick={save} disabled={saving || !dirty}>
            <Icon name="save" size={16} /> {saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
          </button>
        </div>
      </div>

      <div className="card summary-card">
        <div className="summary-fields">
          <label className="field">
            <span>Plan title</span>
            <input value={plan.title} maxLength={80} onChange={(e) => change({ ...plan, title: e.target.value })} />
          </label>
          <label className="field">
            <span>Daily budget (₹)</span>
            <input
              type="number"
              min="30"
              max="5000"
              value={plan.dailyBudget}
              onChange={(e) => change({ ...plan, dailyBudget: Number(e.target.value) })}
            />
          </label>
          <label className="field wide">
            <span>Notes</span>
            <input value={plan.notes || ''} maxLength={400} placeholder="Anything to remember about this week" onChange={(e) => change({ ...plan, notes: e.target.value })} />
          </label>
        </div>
        <BudgetMeter value={plan.totalCost} budget={plan.dailyBudget * 7} label="of weekly budget" />
      </div>

      <PlanView plan={plan} editable onChange={change} />

      {confirm && (
        <Modal
          title="Delete this plan?"
          onClose={() => setConfirm(false)}
          actions={
            <>
              <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={remove}>Delete</button>
            </>
          }
        >
          <p>“{plan.title}” will be removed permanently.</p>
        </Modal>
      )}
    </div>
  );
}
