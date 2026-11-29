import { inr } from '../lib/format.js';

// Horizontal progress meter: spent/planned vs budget. Turns red when over.
export default function BudgetMeter({ value, budget, label = 'of budget' }) {
  const pct = budget > 0 ? Math.min((value / budget) * 100, 100) : 0;
  const over = value > budget;
  return (
    <div className="meter">
      <div className="meter-top">
        <strong>{inr(value)}</strong>
        <span>{over ? `${inr(value - budget)} over` : `${Math.round((value / budget) * 100) || 0}% ${label}`}</span>
      </div>
      <div className="meter-track">
        <div className={`meter-fill ${over ? 'over' : ''}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="meter-bottom">{inr(budget)} budget</div>
    </div>
  );
}
