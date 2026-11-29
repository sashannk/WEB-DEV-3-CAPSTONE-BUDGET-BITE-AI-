import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { initials, inr } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import Spinner from '../components/Spinner.jsx';

export default function Admin() {
  const { user: me } = useAuth();
  const { toast } = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    try {
      const [s, u] = await Promise.all([api('/admin/stats'), api('/admin/users')]);
      setStats(s.stats);
      setUsers(u.users);
    } catch (e) {
      toast(e.message, 'error');
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const setRole = async (u, role) => {
    try {
      await api(`/admin/users/${u._id}/role`, { method: 'PATCH', body: { role } });
      toast(`${u.name} is now ${role}`);
      load();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const del = async () => {
    try {
      await api(`/admin/users/${toDelete._id}`, { method: 'DELETE' });
      toast('User deleted');
      load();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setToDelete(null);
    }
  };

  if (!stats || !users) return <Spinner full />;

  const tiles = [
    ['Users', stats.users, `+${stats.newUsers} this week`],
    ['Saved plans', stats.plans, `avg ${inr(stats.avgWeeklyCost)} / week`],
    ['Avg daily budget', inr(stats.avgDailyBudget), 'across all plans'],
    ['Tracked spend', inr(stats.totalTracked), `${stats.expenseEntries} entries`],
  ];

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1><Icon name="shield" size={26} /> Admin</h1>
          <p className="muted">Manage users and see how BudgetBite is being used.</p>
        </div>
      </div>

      <div className="stat-grid">
        {tiles.map(([label, value, sub]) => (
          <div key={label} className="card stat"><small>{label}</small><strong>{value}</strong><em>{sub}</em></div>
        ))}
      </div>

      <div className="card table-card">
        <h3>Users</h3>
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>User</th><th>Diet</th><th>Budget</th><th>Plans</th><th>Joined</th><th>Role</th><th /></tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const self = u._id === me._id;
                return (
                  <tr key={u._id}>
                    <td>
                      <div className="user-cell">
                        <span className="avatar sm">{initials(u.name)}</span>
                        <div><b>{u.name}</b><small>{u.email}</small></div>
                      </div>
                    </td>
                    <td>{u.preferences?.diet === 'non-veg' ? 'Non-veg' : 'Veg'}</td>
                    <td>{inr(u.preferences?.dailyBudget)}</td>
                    <td>{u.planCount}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td>
                      <select value={u.role} disabled={self} onChange={(e) => setRole(u, e.target.value)} aria-label={`Role for ${u.name}`}>
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>
                      <button className="icon-btn danger" disabled={self} onClick={() => setToDelete(u)} aria-label={`Delete ${u.name}`}>
                        <Icon name="trash" size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {toDelete && (
        <Modal
          title="Delete user?"
          onClose={() => setToDelete(null)}
          actions={
            <>
              <button className="btn btn-ghost" onClick={() => setToDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={del}>Delete user</button>
            </>
          }
        >
          <p>{toDelete.name} and all of their plans and expenses will be removed permanently.</p>
        </Modal>
      )}
    </div>
  );
}
