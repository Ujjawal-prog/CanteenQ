import React, { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChefHat, Clock3, IndianRupee, ShoppingBag, TrendingUp } from 'lucide-react';
import { api, socket } from '../api';
import CanteenControl from '../components/CanteenControl';

function dayString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function StaffDashboard() {
  const [data, setData] = useState(null);
  const [weekly, setWeekly] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const today = new Date();
      const from = new Date(today);
      from.setDate(today.getDate() - 6);
      const [dashboard, report] = await Promise.all([
        api('/staff/dashboard'),
        api(`/staff/reports?from=${dayString(from)}&to=${dayString(today)}`),
      ]);
      setData(dashboard);
      setWeekly(report.daily || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    socket.on('order:new', load);
    socket.on('order:updated', load);
    return () => {
      socket.off('order:new', load);
      socket.off('order:updated', load);
    };
  }, [load]);

  const metrics = [
    { label: "Today's orders", value: data?.orders ?? '—', Icon: ShoppingBag, detail: `${data?.completed ?? 0} completed` },
    { label: "Today's revenue", value: data ? `₹${Number(data.revenue).toLocaleString('en-IN')}` : '—', Icon: IndianRupee, detail: 'Non-cancelled orders' },
    { label: 'Pending orders', value: data?.pending ?? '—', Icon: Clock3, detail: 'Awaiting preparation' },
    { label: 'Preparing / ready', value: data ? `${data.preparing} / ${data.ready}` : '—', Icon: ChefHat, detail: 'In the kitchen' },
  ];

  return (
    <>
      <div className="page-heading heading-actions">
        <div><span className="eyebrow">KITCHEN OPERATIONS</span><h1>Staff <em>dashboard.</em></h1><p>Live canteen activity and today’s performance.</p></div>
        <span className="staff-date-pill"><TrendingUp size={15} /> {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
      </div>

      <CanteenControl />
      {error && <div className="error-box" role="alert">{error} <button type="button" className="text-btn" onClick={load}>Retry</button></div>}
      <div className="stats-grid staff-metrics">
        {metrics.map(({ label, value, Icon, detail }) => (
          <article className="stat-card" key={label}>
            <span>{label}</span>
            <div><b>{loading ? '…' : value}</b><Icon /></div>
            <small>{detail}</small>
          </article>
        ))}
      </div>

      <div className="staff-dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-title"><div><h3>Revenue · 7 days</h3><p>Real order totals from the selected dates</p></div></div>
          {loading ? <div className="chart-placeholder" /> : weekly.length ? (
            <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={weekly}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="_id" /><YAxis /><Tooltip formatter={value => `₹${value}`} /><Bar dataKey="sales" fill="#f97316" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
          ) : <div className="staff-inline-empty">No sales recorded in this period.</div>}
        </section>

        <section className="panel staff-popular-panel">
          <div className="panel-title"><div><h3>Popular today</h3><p>Based on actual ordered quantities</p></div></div>
          {!loading && !data?.topItems?.length && <div className="staff-inline-empty">No items ordered yet today.</div>}
          {(data?.topItems || []).map((item, index) => (
            <div className="top-item" key={item._id}><span>{index + 1}</span><div><b>{item._id}</b></div><strong>{item.quantity}</strong></div>
          ))}
        </section>
      </div>

      <section className="panel staff-recent-panel">
        <div className="panel-title"><div><h3>Recently received</h3><p>Latest orders placed today</p></div></div>
        {loading ? <div className="history-skeleton"><i /><i /></div> : data?.recent?.length ? (
          <div className="staff-recent-list">
            {data.recent.map(order => (
              <article className="staff-recent-order" key={order._id}>
                <span className="history-token">#{String(order.token).padStart(3, '0')}</span>
                <div><b>{order.user?.name || 'Student'}</b><small>{order.items.map(item => `${item.quantity} × ${item.name}`).join(', ')}</small></div>
                <span className={`status-tag ${order.status}`}>{order.status}</span>
                <strong>₹{order.total}</strong>
                <small className="staff-recent-time">{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
              </article>
            ))}
          </div>
        ) : <div className="staff-inline-empty">No orders have been placed today.</div>}
      </section>
    </>
  );
}
