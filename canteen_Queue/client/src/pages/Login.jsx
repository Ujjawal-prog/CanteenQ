import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Utensils, Mail, Lock, ArrowRight, GraduationCap, ChefHat, Sun, Moon, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/Auth';
import { useTheme } from '../context/Theme';
import { api } from '../api';

export default function Login() {
  const [portal, setPortal] = useState('student');
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const nav = useNavigate();

  const choosePortal = next => {
    setPortal(next);
    setMode('login');
    setError('');
  };

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const isRegister = mode === 'register';
      const data = await api('/auth/' + (isRegister ? 'register' : 'login'), {
        method: 'POST',
        body: JSON.stringify(isRegister ? { ...form, role: portal } : { ...form, portal }),
      });
      const role = data?.user?.role;
      if (isRegister && role !== portal) {
        setError(`${portal === 'student' ? 'Student' : 'Staff'} registration could not be completed.`);
        return;
      }
      if (!isRegister && portal === 'student' && role !== 'student') {
        setError('This account is not registered as a Student. Please use Staff Login.');
        return;
      }
      if (!isRegister && portal === 'staff' && !['staff', 'admin'].includes(role)) {
        setError('This account is not registered as Staff. Please use Student Login.');
        return;
      }
      login(data);
      nav(role === 'student' ? '/' : role === 'staff' ? '/staff' : '/admin');
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const isStudent = portal === 'student';
  return (
    <div className="auth-page">
      <section className="auth-visual">
        <div className="visual-brand"><span className="brand-icon"><Utensils /></span> CanteenQ</div>
        <div className="visual-copy">
          <span className="orange-kicker">YOUR CAMPUS, SERVED FRESH</span>
          <h1>Good food.<br /><em>No waiting.</em></h1>
          <p>Order ahead, grab your token, and get back to what matters.</p>
          <div className="visual-tags"><span>✦ Freshly prepared</span><span>✦ Live order updates</span></div>
        </div>
        <div className="visual-footer">MADE FOR THE CAMPUS CROWD <span>01 / 03</span></div>
      </section>

      <section className="auth-form-wrap">
        <div className="auth-card">
          <div className="auth-card-topline">
            <div className="mobile-logo"><Utensils /> CanteenQ</div>
            <button type="button" className="icon-button auth-theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title="Toggle appearance">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
          <div className="auth-heading">
            <span className="eyebrow">{isStudent ? 'STUDENT PORTAL' : 'TEAM WORKSPACE'}</span>
            <h2>{mode === 'register' && !isStudent ? 'Create Staff Account' : isStudent ? 'Welcome back' : 'Staff sign in'}</h2>
            <p>{isStudent ? 'Sign in to order your favourites.' : 'Manage orders, menu and kitchen operations.'}</p>
          </div>

          <div className="portal-switch" role="tablist" aria-label="Choose login portal">
            <button type="button" role="tab" aria-selected={isStudent} className={isStudent ? 'active' : ''} onClick={() => choosePortal('student')}>
              <GraduationCap size={17} /> Student
            </button>
            <button type="button" role="tab" aria-selected={!isStudent} className={!isStudent ? 'active' : ''} onClick={() => choosePortal('staff')}>
              <ChefHat size={17} /> Staff
            </button>
          </div>

          <div className="auth-tabs">
            <button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button>
            <button type="button" className={mode === 'register' ? 'selected' : ''} onClick={() => { setMode('register'); setError(''); }}>Create account</button>
          </div>

          <form onSubmit={submit}>
            {mode === 'register' && <label>Full name<input required placeholder="Your name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>}
            <label>Email address<div className="input-icon"><Mail size={17} /><input required type="email" placeholder={isStudent ? 'you@campus.edu' : 'staff@canteen.com'} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div></label>
            <label>Password<div className="input-icon"><Lock size={17} /><input required minLength="8" type="password" placeholder="Enter your password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></div></label>
            {error && <div className="error-box" role="alert">{error}</div>}
            <button className="primary-btn full" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? isStudent ? 'Create student account' : 'Register as Staff' : isStudent ? 'Sign in as Student' : 'Sign in as Staff'} <ArrowRight size={17} /></button>
          </form>
          <div className="auth-security-note"><ShieldCheck size={14} /> {isStudent ? 'Student accounts are for campus ordering.' : 'Staff access is restricted to authorised accounts.'}</div>
          <p className="auth-note">By continuing, you agree to our campus ordering guidelines.</p>
        </div>
      </section>
    </div>
  );
}
