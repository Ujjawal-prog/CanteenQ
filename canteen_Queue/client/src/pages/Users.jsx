import React, { useEffect, useState } from 'react';
import { KeyRound, Plus, UserCheck, UserRound, UserX } from 'lucide-react';
import { api } from '../api';

const blankStaff = { name: '', email: '', phone: '', password: '' };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(blankStaff);
  const [modal, setModal] = useState('');
  const [target, setTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [allUsers, staffUsers] = await Promise.all([api('/admin/users'), api('/admin/staff')]);
      setUsers(allUsers);
      setStaff(staffUsers);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  useEffect(() => { load(); }, []);

  const createStaff = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api('/admin/staff', { method: 'POST', body: JSON.stringify(form) });
      setForm(blankStaff);
      setModal('');
      setNotice('Staff account created.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const setRole = async (user, role) => {
    setError('');
    try {
      await api(`/admin/users/${user._id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const setActive = async account => {
    setError('');
    try {
      await api(`/admin/staff/${account._id}/active`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !account.isActive }),
      });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const resetPassword = async event => {
    event.preventDefault();
    if (!target) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api(`/admin/staff/${target._id}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ password: newPassword }),
      });
      setModal('');
      setTarget(null);
      setNewPassword('');
      setNotice(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-heading heading-actions">
        <div><span className="eyebrow">ACCESS CONTROL</span><h1>People & <em>permissions.</em></h1><p>Create staff accounts and manage access for the canteen team.</p></div>
        <button type="button" className="primary-btn" onClick={() => { setError(''); setModal('create'); }}><Plus size={16} /> Add staff member</button>
      </div>
      {error && !modal && <div className="error-box" role="alert">{error}</div>}
      {notice && <div className="staff-success-message" role="status">{notice}</div>}

      <section className="panel staff-admin-panel">
        <div className="staff-admin-heading"><div><h2><UserRound size={18} /> Staff accounts</h2><p>Only administrators can create, activate, or reset staff accounts.</p></div><span>{staff.length} members</span></div>
        <div className="panel table-panel">
          <table>
            <thead><tr><th>STAFF MEMBER</th><th>PHONE</th><th>ACCOUNT</th><th>JOINED</th><th>ACTIONS</th></tr></thead>
            <tbody>{staff.map(account => (
              <tr key={account._id}>
                <td><div className="staff-admin-identity"><span className="avatar">{account.name?.[0]?.toUpperCase() || 'S'}</span><div><b>{account.name}</b><small>{account.email}</small></div></div></td>
                <td>{account.phone || '—'}</td>
                <td><span className={`staff-account-status ${account.isActive ? 'active' : 'inactive'}`}><i />{account.isActive ? 'Active' : 'Inactive'}</span></td>
                <td>{new Date(account.createdAt).toLocaleDateString()}</td>
                <td className="staff-admin-actions">
                  <button type="button" className="secondary-btn" onClick={() => setActive(account)}>{account.isActive ? <><UserX size={14} /> Deactivate</> : <><UserCheck size={14} /> Activate</>}</button>
                  <button type="button" className="icon-button" aria-label={`Reset password for ${account.name}`} title="Reset password" onClick={() => { setTarget(account); setError(''); setModal('reset'); }}><KeyRound size={16} /></button>
                </td>
              </tr>
            ))}</tbody>
          </table>
          {!staff.length && <div className="empty-state"><div>👥</div><h3>No staff accounts yet</h3><p>Create a staff account to enable the protected Staff Portal.</p></div>}
        </div>
      </section>

      <section className="panel staff-admin-panel">
        <div className="staff-admin-heading"><div><h2>Registered accounts</h2><p>Existing role management is retained for administrators.</p></div><span>{users.length} accounts</span></div>
        <div className="panel table-panel">
          <table><thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE</th><th>JOINED</th></tr></thead>
            <tbody>{users.map(account => (
              <tr key={account._id}>
                <td><b>{account.name}</b></td><td>{account.email}</td>
                <td><select className="role-select" value={account.role} onChange={event => setRole(account, event.target.value)}>
                  {['student', 'staff', 'admin'].map(role => <option key={role} value={role}>{role}</option>)}
                </select></td>
                <td>{new Date(account.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      {modal && (
        <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setModal(''); }}>
          {modal === 'create' ? (
            <form className="modal staff-account-modal" onSubmit={createStaff}>
              <div className="modal-head"><h2>Create staff account</h2><button type="button" aria-label="Close dialog" onClick={() => setModal('')}>×</button></div>
              <p className="muted">This account is created with the Staff role. Public registration cannot create staff accounts.</p>
              <label>Full name<input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
              <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label>
              <label>Phone number<input type="tel" maxLength="30" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} /></label>
              <label>Initial password<input required minLength="8" type="password" autoComplete="new-password" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} /></label>
              {error && <div className="error-box" role="alert">{error}</div>}
              <button className="primary-btn full" disabled={busy}>{busy ? 'Creating…' : 'Create staff account'}</button>
            </form>
          ) : (
            <form className="modal staff-account-modal" onSubmit={resetPassword}>
              <div className="modal-head"><h2>Reset staff password</h2><button type="button" aria-label="Close dialog" onClick={() => setModal('')}>×</button></div>
              <p className="muted">Set a new password for {target?.name}. The previous refresh session will be revoked.</p>
              <label>New password<input required minLength="8" type="password" autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} /></label>
              {error && <div className="error-box" role="alert">{error}</div>}
              <button className="primary-btn full" disabled={busy}>{busy ? 'Resetting…' : 'Reset password'}</button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
