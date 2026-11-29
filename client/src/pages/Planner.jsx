import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { FACILITY, inr } from '../lib/format.js';
import BudgetMeter from '../components/BudgetMeter.jsx';
import Icon from '../components/Icon.jsx';
import PlanView from '../components/PlanView.jsx';

const ALLERGY_SUGGESTIONS = ['peanut', 'dairy', 'gluten', 'egg', 'soy'];

export default function Planner() {
  const { user, savePreferences } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const prefs = user.preferences;

  const [form, setForm] = useState({
    dailyBudget: prefs.dailyBudget,
    diet: prefs.diet,
    allergies: prefs.allergies || [],
    cookingFacility: prefs.cookingFacility,
    highProtein: Boolean(prefs.highProtein),
  });
  const [allergyInput, setAllergyInput] = useState('');
  const [plan, setPlan] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const addAllergy = (raw) => {
    const v = raw.trim().toLowerCase();
    if (v && !form.allergies.includes(v) && form.allergies.length < 10) set({ allergies: [...form.allergies, v] });
    setAllergyInput('');
  };
  const removeAllergy = (a) => set({ allergies: form.allergies.filter((x) => x !== a) });

  const budgetValid = Number(form.dailyBudget) >= 30 && Number(form.dailyBudget) <= 5000;

  const generate = async (e) => {
    e.preventDefault();
    setError('');
    if (!budgetValid) { setError('Daily budget must be between ₹30 and ₹5000'); return; }
    setGenerating(true);
    try {
      const d = await api('/plans/generate', { method: 'POST', body: { ...form, dailyBudget: Number(form.dailyBudget) } });
      setPlan(d.plan);
      savePreferences({ ...form, dailyBudget: Number(form.dailyBudget) }).catch(() => {});
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const d = await api('/plans', {
        method: 'POST',
        body: {
          title: plan.title,
          dailyBudget: plan.dailyBudget,
          diet: plan.diet,
          allergies: plan.allergies,
          cookingFacility: plan.cookingFacility,
          highProtein: plan.highProtein,
          days: plan.days,
          source: plan.source,
          notes: plan.notes,
        },
      });
      toast('Plan saved');
      navigate(`/plans/${d.plan._id}`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container planner">
      <div className="page-head">
        <div>
          <h1>Meal planner</h1>
          <p className="muted">Hi {user.name.split(' ')[0]}, tell us about your week and we will plan every meal.</p>
        </div>
      </div>

      <div className="planner-grid">
        <form className="card form-card" onSubmit={generate}>
          <h3>Your preferences</h3>

          <label className="field">
            <span>Daily food budget</span>
            <div className="budget-input">
              <span className="prefix">₹</span>
              <input
                type="number"
                min="30"
                max="5000"
                value={form.dailyBudget}
                onChange={(e) => set({ dailyBudget: e.target.value })}
              />
              <span className="suffix">/ day</span>
            </div>
            <input
              type="range"
              min="50"
              max="500"
              step="10"
              value={Math.min(Math.max(Number(form.dailyBudget) || 50, 50), 500)}
              onChange={(e) => set({ dailyBudget: Number(e.target.value) })}
              aria-label="Daily budget slider"
            />
            <small className="muted">≈ {inr((Number(form.dailyBudget) || 0) * 7)} per week</small>
          </label>

          <div className="field">
            <span>Diet</span>
            <div className="segmented">
              {[['veg', '🥬 Vegetarian'], ['non-veg', '🍗 Non-veg']].map(([v, label]) => (
                <button type="button" key={v} className={form.diet === v ? 'on' : ''} onClick={() => set({ diet: v })}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span>Goal</span>
            <button type="button" className={`fit-toggle ${form.highProtein ? 'on' : ''}`} onClick={() => set({ highProtein: !form.highProtein })} aria-pressed={form.highProtein}>
              <span>💪</span>
              <span><b>High-protein (FIT)</b><small>Protein-rich meals that fit your budget</small></span>
              <i>{form.highProtein ? 'On' : 'Off'}</i>
            </button>
          </div>

          <div className="field">
            <span>Allergies</span>
            <div className="chip-input">
              {form.allergies.map((a) => (
                <span key={a} className="chip chip-removable">
                  {a}
                  <button type="button" onClick={() => removeAllergy(a)} aria-label={`Remove ${a}`}><Icon name="x" size={12} /></button>
                </span>
              ))}
              <input
                value={allergyInput}
                placeholder={form.allergies.length ? '' : 'Type and press Enter'}
                onChange={(e) => setAllergyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addAllergy(allergyInput); }
                  if (e.key === 'Backspace' && !allergyInput && form.allergies.length) removeAllergy(form.allergies[form.allergies.length - 1]);
                }}
                onBlur={() => allergyInput && addAllergy(allergyInput)}
              />
            </div>
            <div className="suggestions">
              {ALLERGY_SUGGESTIONS.filter((s) => !form.allergies.includes(s)).map((s) => (
                <button type="button" key={s} className="chip chip-ghost" onClick={() => addAllergy(s)}>+ {s}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <span>Cooking facility</span>
            <div className="option-cards">
              {Object.entries(FACILITY).map(([v, f]) => (
                <button
                  type="button"
                  key={v}
                  className={`option-card ${form.cookingFacility === v ? 'on' : ''}`}
                  onClick={() => set({ cookingFacility: v })}
                >
                  <b>{f.label}</b>
                  <small>{f.hint}</small>
                </button>
              ))}
            </div>
          </div>

          {error && <div className="alert alert-error" role="alert">{error}</div>}

          <button className="btn btn-primary btn-block btn-lg" disabled={generating}>
            <Icon name="sparkle" size={18} /> {generating ? 'Planning your week…' : plan ? 'Regenerate plan' : 'Generate 7-day plan'}
          </button>
        </form>

        <section className="planner-result">
          {generating && (
            <div className="card skeleton-card">
              <div className="skeleton sk-title" />
              <div className="day-grid">
                {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton sk-day" />)}
              </div>
            </div>
          )}

          {!generating && !plan && (
            <div className="card empty">
              <div className="empty-emoji">🍛</div>
              <h3>Your plan will appear here</h3>
              <p className="muted">Set your budget on the left and hit generate. You can tweak every meal before saving.</p>
            </div>
          )}

          {!generating && plan && (
            <>
              <div className="card summary-card">
                <div className="summary-top">
                  <div>
                    <input
                      className="title-input"
                      value={plan.title}
                      maxLength={80}
                      onChange={(e) => setPlan({ ...plan, title: e.target.value })}
                      aria-label="Plan title"
                    />
                    <span className={`pill ${plan.source === 'ai' ? 'pill-brand' : 'pill-soft'}`}>
                      <Icon name="sparkle" size={12} /> {plan.source === 'ai' ? 'AI generated' : 'Smart planner'}
                    </span>
                    {plan.highProtein && <span className="pill pill-protein">💪 FIT mode</span>}
                  </div>
                  <button className="btn btn-primary" onClick={save} disabled={saving}>
                    <Icon name="save" size={16} /> {saving ? 'Saving…' : 'Save plan'}
                  </button>
                </div>
                <BudgetMeter value={plan.totalCost} budget={plan.dailyBudget * 7} label="of weekly budget" />
                {plan.notes && <div className="alert alert-warn">{plan.notes}</div>}
              </div>
              <PlanView plan={plan} editable onChange={setPlan} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
