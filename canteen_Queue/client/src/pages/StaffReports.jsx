import React, { useEffect, useState } from 'react';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, IndianRupee, ShoppingBag, TrendingUp } from 'lucide-react';
import { api } from '../api';

const localDate = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = new Date();
const defaultStart = new Date(today);
defaultStart.setDate(today.getDate() - 6);
const csvCell = value => `"${String(value ?? '').replace(/"/g, '""')}"`;

export default function StaffReports() {
  const [from, setFrom] = useState(localDate(defaultStart));
  const [to, setTo] = useState(localDate(today));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    setLoading(true);
    try {
      setData(await api(`/staff/reports?from=${from}&to=${to}`));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [from, to]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ['Sales', data.sales],
      ['Orders', data.orders],
      ['Completed orders', data.completedOrders],
      ['Average order value', data.averageOrderValue],
      [],
      ['Date', 'Revenue', 'Orders'],
      ...data.daily.map(day => [day._id, day.sales, day.orders]),
      [],
      ['Popular item', 'Quantity', 'Sales'],
      ...data.topItems.map(item => [item._id, item.quantity, item.sales]),
    ];
    const content = rows.map(row => row.map(csvCell).join(',')).join('\r\n');
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    link.href = url;
    link.download = `canteenq-staff-report-${from}-to-${to}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <>
      <div className="page-heading heading-actions">
        <div><span className="eyebrow">PERFORMANCE & INSIGHTS</span><h1>Sales <em>& reports.</em></h1><p>Real order data from the selected period.</p></div>
        <div className="staff-report-actions">
          <label>From<input type="date" value={from} max={to} onChange={event => setFrom(event.target.value)} /></label>
          <label>To<input type="date" value={to} min={from} onChange={event => setTo(event.target.value)} /></label>
          <button type="button" className="primary-btn" disabled={!data} onClick={exportCsv}><Download size={15} /> Export CSV</button>
        </div>
      </div>
      {error && <div className="error-box" role="alert">{error} <button type="button" className="text-btn" onClick={load}>Retry</button></div>}
      <div className="stats-grid staff-metrics">
        {[
          { label: 'Total sales', value: data ? `₹${Number(data.sales).toLocaleString('en-IN')}` : '—', Icon: IndianRupee },
          { label: 'Completed orders', value: data?.completedOrders ?? '—', Icon: ShoppingBag },
          { label: 'Average order value', value: data ? `₹${Math.round(data.averageOrderValue).toLocaleString('en-IN')}` : '—', Icon: TrendingUp },
        ].map(({ label, value, Icon }) => <article className="stat-card" key={label}><span>{label}</span><div><b>{loading ? '…' : value}</b><Icon /></div><small>{from} — {to}</small></article>)}
      </div>
      <div className="staff-dashboard-grid">
        <section className="panel chart-panel staff-trend-panel">
          <div className="panel-title"><div><h3>Daily sales & order trends</h3><p>Revenue and order volume each day</p></div></div>
          {loading ? <div className="chart-placeholder" /> : data?.daily?.length ? (
            <div className="chart"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={data.daily}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="_id" /><YAxis yAxisId="sales" /><YAxis yAxisId="orders" orientation="right" allowDecimals={false} /><Tooltip /><Legend /><Bar yAxisId="sales" dataKey="sales" name="Revenue (₹)" fill="#f97316" radius={[6, 6, 0, 0]} /><Line yAxisId="orders" dataKey="orders" name="Orders" stroke="#42443d" strokeWidth={2} /></ComposedChart></ResponsiveContainer></div>
          ) : <div className="staff-inline-empty">No orders recorded for these dates.</div>}
        </section>
        <section className="panel chart-panel staff-popular-panel">
          <div className="panel-title"><div><h3>Popular food items</h3><p>Ranked by ordered quantity</p></div></div>
          {!loading && !data?.topItems?.length && <div className="staff-inline-empty">No items sold for these dates.</div>}
          {(data?.topItems || []).map((item, index) => (
            <div className="top-item staff-report-item" key={item._id}><span>{index + 1}</span><div><b>{item._id}</b><small>{item.quantity} ordered</small></div><strong>₹{Number(item.sales).toLocaleString('en-IN')}</strong></div>
          ))}
          <div className="staff-status-totals">{(data?.statusTotals || []).map(item => <span key={item._id}><b>{item.orders}</b> {item._id}</span>)}</div>
        </section>
      </div>
    </>
  );
}
