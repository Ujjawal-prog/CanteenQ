import React, { useCallback, useEffect, useState } from 'react';
import { api, socket } from '../api';

const localDate = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = () => localDate(new Date());
const presets = {
  today: () => [today(), today()],
  week: () => {
    const end = new Date();
    const start = new Date(end);
    const daysSinceMonday = (end.getDay() + 6) % 7;
    start.setDate(end.getDate() - daysSinceMonday);
    return [localDate(start), localDate(end)];
  },
  month: () => {
    const end = new Date();
    return [localDate(new Date(end.getFullYear(), end.getMonth(), 1)), localDate(end)];
  },
};

export default function StaffHistory() {
  const [range, setRange] = useState(presets.today);
  const [preset, setPreset] = useState('today');
  const [status, setStatus] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [from, to] = range;
      const query = new URLSearchParams({ from, to });
      if (status) query.set('status', status);
      setOrders(await api(`/staff/orders?${query}`));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [range, status]);

  useEffect(() => {
    load();
    socket.on('order:new', load);
    socket.on('order:updated', load);
    return () => {
      socket.off('order:new', load);
      socket.off('order:updated', load);
    };
  }, [load]);

  const choosePreset = key => {
    setPreset(key);
    setRange(presets[key]());
  };
  const setDate = (index, value) => {
    setPreset('custom');
    setRange(current => current.map((date, i) => i === index ? value : date));
  };

  return (
    <>
      <div className="page-heading heading-actions">
        <div><span className="eyebrow">ORDER ARCHIVE</span><h1>Order <em>history.</em></h1><p>Search completed and active orders by date and status.</p></div>
        <label className="staff-status-filter">Status
          <select value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            {['placed', 'preparing', 'ready', 'completed', 'cancelled'].map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
          </select>
        </label>
      </div>
      <div className="staff-history-filters">
        {Object.keys(presets).map(key => <button type="button" className={preset === key ? 'selected' : ''} key={key} onClick={() => choosePreset(key)}>{key === 'week' ? 'This week' : key === 'month' ? 'This month' : 'Today'}</button>)}
        <span className="staff-custom-label">{preset === 'custom' ? 'Custom range' : 'Date range'}</span>
        <input aria-label="Start date" type="date" value={range[0]} onChange={event => setDate(0, event.target.value)} />
        <span>to</span>
        <input aria-label="End date" type="date" value={range[1]} onChange={event => setDate(1, event.target.value)} />
      </div>
      {error && <div className="error-box" role="alert">{error} <button type="button" className="text-btn" onClick={load}>Retry</button></div>}
      <div className="panel table-panel staff-history-table">
        {loading ? <div className="history-skeleton"><i /><i /><i /></div> : (
          <table>
            <thead><tr><th>TOKEN / ORDER ID</th><th>STUDENT</th><th>ITEMS</th><th>TOTAL</th><th>PICKUP</th><th>DATE</th><th>STATUS</th></tr></thead>
            <tbody>{orders.map(order => (
              <tr key={order._id}>
                <td><b>#{String(order.token).padStart(3, '0')}</b><small className="staff-table-id">{order._id}</small></td>
                <td>{order.user?.name || 'Student'}</td>
                <td>{order.items.map((item, index) => <span className="staff-table-item" key={`${item.name}-${index}`}>{item.quantity} × {item.name}</span>)}</td>
                <td><b>₹{order.total}</b></td><td>{order.pickupSlot}</td>
                <td>{new Date(order.createdAt).toLocaleString()}</td>
                <td><span className={`status-tag ${order.status}`}>{order.status}</span></td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {!loading && !orders.length && <div className="empty-state"><div>🧾</div><h3>No matching orders</h3><p>Try a different date range or status.</p></div>}
      </div>
    </>
  );
}
