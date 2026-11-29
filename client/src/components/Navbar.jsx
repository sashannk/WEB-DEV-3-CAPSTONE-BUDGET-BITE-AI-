import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { initials } from '../lib/format.js';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const close = () => setOpen(false);
  const handleLogout = async () => {
    close();
    await logout();
    navigate('/');
  };

  const links = user
    ? [
        { to: '/planner', label: 'Planner' },
        { to: '/plans', label: 'My plans' },
        { to: '/groceries', label: 'Groceries' },
        { to: '/tracker', label: 'Spend tracker' },
        ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
      ]
    : [];

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Logo to={user ? '/planner' : '/'} />

        <nav className={`nav-links ${open ? 'open' : ''}`}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} onClick={close} className={({ isActive }) => (isActive ? 'active' : '')}>
              {l.label}
            </NavLink>
          ))}
          {user ? (
            <button className="nav-logout-mobile" onClick={handleLogout}>Log out</button>
          ) : (
            <>
              <NavLink to="/login" onClick={close} className="nav-login-mobile">Log in</NavLink>
            </>
          )}
        </nav>

        <div className="nav-right">
          {user ? (
            <>
              <span className="avatar" title={user.name}>{initials(user.name)}</span>
              <button className="btn btn-ghost btn-sm nav-logout" onClick={handleLogout}>
                <Icon name="logout" size={16} /> Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-ghost btn-sm">Log in</NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">Get started</NavLink>
            </>
          )}
          <button className="nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
            <Icon name={open ? 'x' : 'menu'} size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}
