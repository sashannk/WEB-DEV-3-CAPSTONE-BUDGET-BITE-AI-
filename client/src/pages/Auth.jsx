import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Logo from '../components/Logo.jsx';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function Auth({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/planner" replace />;

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
  };

  const validate = () => {
    const er = {};
    if (isRegister && form.name.trim().length < 2) er.name = 'Enter your name (at least 2 characters)';
    if (!EMAIL_RE.test(form.email)) er.email = 'Enter a valid email address';
    if (form.password.length < 8) er.password = 'Password must be at least 8 characters';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const u = isRegister
        ? await register(form.name.trim(), form.email.trim(), form.password)
        : await login(form.email.trim(), form.password);
      toast(isRegister ? `Welcome to BudgetBite, ${u.name.split(' ')[0]}!` : 'Welcome back!');
      navigate(location.state?.from || '/planner', { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <aside className="auth-side">
        <Logo />
        <div>
          <h2>{isRegister ? 'Your week of meals, sorted.' : 'Good to see you again.'}</h2>
          <p>Plan 7 days of food around your budget, build one grocery list and track what you spend.</p>
        </div>
        <ul className="auth-points">
          <li>🥗 Veg &amp; non-veg plans</li>
          <li>🛒 Merged grocery lists</li>
          <li>📈 Weekly spend tracker</li>
        </ul>
      </aside>

      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
          <p className="muted">
            {isRegister ? 'Free for students. Takes under a minute.' : 'Enter your details to continue.'}
          </p>

          {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

          {isRegister && (
            <label className="field">
              <span>Full name</span>
              <input name="name" value={form.name} onChange={onChange} placeholder="Sneha Kumar" autoComplete="name" />
              {errors.name && <small className="error">{errors.name}</small>}
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input name="email" type="email" value={form.email} onChange={onChange} placeholder="you@college.edu" autoComplete="email" />
            {errors.email && <small className="error">{errors.email}</small>}
          </label>

          <label className="field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              placeholder="At least 8 characters"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
            {errors.password && <small className="error">{errors.password}</small>}
          </label>

          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>

          <p className="auth-switch">
            {isRegister ? (
              <>Already have an account? <Link to="/login">Log in</Link></>
            ) : (
              <>New here? <Link to="/register">Create an account</Link></>
            )}
          </p>
        </form>
      </section>
    </div>
  );
}
