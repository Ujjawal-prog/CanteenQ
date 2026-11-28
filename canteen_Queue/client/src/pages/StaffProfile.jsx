import React, { useEffect, useState } from 'react';
import { LockKeyhole, Save, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/Auth';

export default function StaffProfile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', profileImage: user?.profileImage || '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api('/auth/me')
      .then(profile => {
        setForm({ name: profile.name, phone: profile.phone || '', profileImage: profile.profileImage || '' });
        updateUser(profile);
      })
      .catch(requestError => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const saveProfile = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const profile = await api('/auth/profile', { method: 'PATCH', body: JSON.stringify(form) });
      updateUser(profile);
      setNotice('Profile updated.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async event => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (password.newPassword !== password.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      const result = await api('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword: password.currentPassword, newPassword: password.newPassword }),
      });
      setNotice(result.message);
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      logout();
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-heading"><span className="eyebrow">YOUR ACCOUNT</span><h1>Staff <em>profile.</em></h1><p>Manage your contact details and account security.</p></div>
      {error && <div className="error-box" role="alert">{error}</div>}
      {notice && <div className="staff-success-message" role="status">{notice}</div>}
      {loading ? <div className="history-skeleton"><i /><i /></div> : (
        <div className="staff-profile-grid">
          <form className="panel staff-profile-form" onSubmit={saveProfile}>
            <h2><UserRound size={18} /> Personal details</h2>
            <div className="staff-profile-preview">
              {form.profileImage ? <img src={form.profileImage} alt="Profile preview" /> : <span>{form.name?.[0]?.toUpperCase() || 'S'}</span>}
              <div><b>{form.name || 'Staff member'}</b><small>{user?.role}</small></div>
            </div>
            <label>Full name<input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
            <label>Email address<input value={user?.email || ''} disabled /></label>
            <label>Phone number<input type="tel" maxLength="30" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} /></label>
            <label>Profile picture URL<input type="url" maxLength="1000" placeholder="https://…" value={form.profileImage} onChange={event => setForm({ ...form, profileImage: event.target.value })} /></label>
            <label>Assigned role<input value={user?.role || 'staff'} disabled /></label>
            <button type="submit" className="primary-btn" disabled={busy}><Save size={15} /> Save profile</button>
          </form>

          <form className="panel staff-profile-form" onSubmit={changePassword}>
            <h2><LockKeyhole size={18} /> Change password</h2>
            <p className="muted">Use your current password to set a new one. You’ll be asked to sign in again.</p>
            <label>Current password<input required type="password" autoComplete="current-password" value={password.currentPassword} onChange={event => setPassword({ ...password, currentPassword: event.target.value })} /></label>
            <label>New password<input required minLength="8" type="password" autoComplete="new-password" value={password.newPassword} onChange={event => setPassword({ ...password, newPassword: event.target.value })} /></label>
            <label>Confirm new password<input required minLength="8" type="password" autoComplete="new-password" value={password.confirmPassword} onChange={event => setPassword({ ...password, confirmPassword: event.target.value })} /></label>
            <button type="submit" className="primary-btn" disabled={busy}><LockKeyhole size={15} /> Update password</button>
          </form>
        </div>
      )}
    </>
  );
}
