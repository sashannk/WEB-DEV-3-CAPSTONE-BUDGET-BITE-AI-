import { useState } from 'react';
import { inr, MEAL_ICON } from '../lib/format.js';
import Icon from './Icon.jsx';

// Renders a 7-day plan. When `editable`, meal names and costs become controlled inputs.
export default function PlanView({ plan, editable = false, onChange }) {
  const [openMeal, setOpenMeal] = useState(null);
  const proteinTotal = plan.days.reduce((total, day) => total + day.meals.reduce((sum, meal) => sum + (Number(meal.proteinGrams) || 0), 0), 0);

  const updateMeal = (di, mi, patch) => {
    const days = plan.days.map((d, i) =>
      i !== di
        ? d
        : {
            ...d,
            meals: d.meals.map((m, j) => (j === mi ? { ...m, ...patch } : m)),
          }
    );
    // keep derived totals in sync for instant feedback (the server recomputes them anyway)
    const withCosts = days.map((d) => ({ ...d, dayCost: d.meals.reduce((s, m) => s + (Number(m.estCost) || 0), 0) }));
    onChange({ ...plan, days: withCosts, totalCost: withCosts.reduce((s, d) => s + d.dayCost, 0) });
  };

  return (
    <div className="day-grid">
      {plan.days.map((day, di) => {
        const over = day.dayCost > plan.dailyBudget;
        return (
          <article key={day.day} className="day-card">
            <header className="day-head">
              <h4>{day.day}</h4>
              <div className="day-metrics">
                {plan.highProtein && <span className="protein-count">💪 {day.meals.reduce((sum, meal) => sum + (Number(meal.proteinGrams) || 0), 0)}g</span>}
                <span className={`pill ${over ? 'pill-red' : 'pill-green'}`}>{inr(day.dayCost)}</span>
              </div>
            </header>

            <ul className="meal-list">
              {day.meals.map((meal, mi) => {
                const key = `${di}-${mi}`;
                const isOpen = openMeal === key;
                return (
                  <li key={mi} className={`meal meal-${meal.type}`}>
                    <div className="meal-row">
                      <span className="meal-type">{MEAL_ICON[meal.type]} {meal.type}</span>
                      <span className="meal-metrics">
                      {plan.highProtein && <span className="protein-count">💪 {meal.proteinGrams || 0}g</span>}
                      {editable ? (
                        <input
                          className="cost-input"
                          type="number"
                          min="0"
                          aria-label={`${day.day} ${meal.type} cost`}
                          value={meal.estCost}
                          onChange={(e) => updateMeal(di, mi, { estCost: e.target.value === '' ? 0 : Number(e.target.value) })}
                        />
                      ) : (
                        <span className="meal-cost">{inr(meal.estCost)}</span>
                      )}
                      </span>
                    </div>
                    {editable ? (
                      <input
                        className="name-input"
                        aria-label={`${day.day} ${meal.type} name`}
                        value={meal.name}
                        maxLength={90}
                        onChange={(e) => updateMeal(di, mi, { name: e.target.value })}
                      />
                    ) : (
                      <div className="meal-name">{meal.name}</div>
                    )}
                    {meal.ingredients?.length > 0 && (
                      <button type="button" className="link-btn" onClick={() => setOpenMeal(isOpen ? null : key)}>
                        {isOpen ? 'Hide' : 'Show'} ingredients ({meal.ingredients.length})
                      </button>
                    )}
                    {isOpen && (
                      <div className="chips">
                        {meal.ingredients.map((ing, k) => (
                          <span key={k} className="chip">{ing.name} · {ing.quantity}{ing.unit}</span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            <footer className="day-foot">
              {day.meals.flatMap((m) => m.tags || []).slice(0, 2).map((t) => (
                <span key={t} className="tag"><Icon name="leaf" size={13} /> {t}</span>
              ))}
            </footer>
          </article>
        );
      })}
      {plan.highProtein && <div className="protein-summary">💪 Weekly protein total: <b>{proteinTotal}g</b></div>}
    </div>
  );
}
