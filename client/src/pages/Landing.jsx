import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icon.jsx';

const FEATURES = [
  { icon: 'sparkle', title: 'AI weekly plans', text: 'Tell us your daily budget, diet and kitchen. Get 7 days of breakfast, lunch and dinner in seconds.' },
  { icon: 'cart', title: 'Smart grocery lists', text: 'One tap merges the ingredients of several saved plans into a single shopping list.' },
  { icon: 'chart', title: 'Weekly spend tracker', text: 'Log what you actually spend and see exactly how you are doing against your budget.' },
];

const STEPS = [
  ['1', 'Set your budget', 'Daily budget, veg or non-veg, allergies and what you can cook with.'],
  ['2', 'Get your week', 'A balanced 7-day plan with estimated cost for every meal.'],
  ['3', 'Shop and track', 'Merge groceries, then track weekly spend against your budget.'],
];

export default function Landing() {
  const { user } = useAuth();
  const cta = user ? '/planner' : '/register';

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><Icon name="sparkle" size={14} /> Built for hostel &amp; PG students</span>
            <h1>Eat well on <em>₹150</em> a day.</h1>
            <p>
              BudgetBite plans your whole week of meals around your budget, your diet and the kitchen you
              actually have. No more guessing what to eat or overspending on delivery.
            </p>
            <div className="hero-actions">
              <Link to={cta} className="btn btn-primary btn-lg">
                {user ? 'Open planner' : 'Plan my week'} <Icon name="arrow" size={18} />
              </Link>
              {!user && <Link to="/login" className="btn btn-ghost btn-lg">I have an account</Link>}
            </div>
            <ul className="hero-points">
              <li><Icon name="check" size={16} /> Veg &amp; non-veg</li>
              <li><Icon name="check" size={16} /> Allergy aware</li>
              <li><Icon name="check" size={16} /> Works without a stove</li>
            </ul>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="preview-card">
              <div className="preview-head">
                <b>Monday</b><span className="pill pill-green">₹118</span>
              </div>
              <div className="preview-meal"><span>🌅 Breakfast</span><strong>Poha with peanuts</strong><em>₹25</em></div>
              <div className="preview-meal"><span>☀️ Lunch</span><strong>Rajma chawal</strong><em>₹50</em></div>
              <div className="preview-meal"><span>🌙 Dinner</span><strong>Veg pulao &amp; raita</strong><em>₹43</em></div>
              <div className="preview-bar"><i style={{ width: '79%' }} /></div>
              <small>₹118 of ₹150 daily budget</small>
            </div>
            <div className="float-card float-a"><Icon name="cart" size={18} /> 24 groceries merged</div>
            <div className="float-card float-b"><Icon name="wallet" size={18} /> ₹212 left this week</div>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Everything a hostel kitchen needs</h2>
          <p>Planning, shopping and tracking in one place.</p>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature">
              <span className="feature-icon"><Icon name={f.icon} size={22} /></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="steps">
          {STEPS.map(([n, t, d]) => (
            <div key={n} className="step">
              <span className="step-n">{n}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
        <div className="cta-band">
          <h2>Ready to stop overspending on food?</h2>
          <Link to={cta} className="btn btn-light btn-lg">{user ? 'Go to planner' : 'Create free account'}</Link>
        </div>
      </section>
    </>
  );
}
