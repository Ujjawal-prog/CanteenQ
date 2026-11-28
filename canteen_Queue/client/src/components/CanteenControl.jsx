import React, { useEffect, useState } from 'react';
import { api, socket } from '../api';

const initial = {
  status: 'open',
  message: '',
  openingHoursEnabled: false,
  opensAt: '',
  closesAt: '',
  isOpen: true,
};

export default function CanteenControl() {
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = async () => {
    try {
      setSettings(await api('/canteen'));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 30000);
    const update = value => setSettings(value);
    socket.on('canteen:updated', update);
    return () => {
      window.clearInterval(timer);
      socket.off('canteen:updated', update);
    };
  }, []);

  const save = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setSettings(await api('/canteen', {
        method: 'PUT',
        body: JSON.stringify({
          status: settings.status,
          message: settings.message,
          openingHoursEnabled: settings.openingHoursEnabled,
          opensAt: settings.opensAt,
          closesAt: settings.closesAt,
        }),
      }));
      setNotice('Canteen status updated.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="canteen-control panel" onSubmit={save}>
      <div className="canteen-control-heading">
        <div>
          <span className="eyebrow">ORDERING CONTROL</span>
          <h2>Canteen status</h2>
        </div>
        <span className={`canteen-state-pill ${settings.isOpen ? 'open' : settings.status}`}>
          <i />{settings.isOpen ? 'Open' : settings.status === 'temporarily_closed' ? 'Temporarily closed' : 'Closed'}
        </span>
      </div>
      <div className="canteen-control-fields">
        <label>Operating status
          <select value={settings.status} onChange={event => setSettings({ ...settings, status: event.target.value })}>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
            <option value="temporarily_closed">Temporarily closed</option>
          </select>
        </label>
        <label>Student message
          <input maxLength="240" placeholder="Optional closure message" value={settings.message} onChange={event => setSettings({ ...settings, message: event.target.value })} />
        </label>
      </div>
      <label className="hours-toggle">
        <input type="checkbox" checked={settings.openingHoursEnabled} onChange={event => setSettings({ ...settings, openingHoursEnabled: event.target.checked })} />
        Automatically enforce opening hours
      </label>
      {settings.openingHoursEnabled && (
        <div className="form-row canteen-hours">
          <label>Opens at<input required type="time" value={settings.opensAt} onChange={event => setSettings({ ...settings, opensAt: event.target.value })} /></label>
          <label>Closes at<input required type="time" value={settings.closesAt} onChange={event => setSettings({ ...settings, closesAt: event.target.value })} /></label>
        </div>
      )}
      <div className="canteen-control-footer">
        <div>{error && <span className="error-box" role="alert">{error}</span>}{notice && <span className="canteen-save-notice" role="status">{notice}</span>}</div>
        <button className="primary-btn" disabled={busy}>{busy ? 'Saving…' : 'Save status'}</button>
      </div>
    </form>
  );
}
