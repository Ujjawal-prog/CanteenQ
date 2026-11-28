import React, { useCallback, useEffect, useState } from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { api, socket } from '../api';
import { useToast } from '../context/Toast';

const columns = ['placed', 'preparing', 'ready'];
const nextStatus = { placed: 'preparing', preparing: 'ready', ready: 'completed' };

export default function Staff() {
  const [orders, setOrders] = useState([]);
  const [slots, setSlots] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyOrder, setBusyOrder] = useState('');
  const notify = useToast();

  const load = useCallback(async () => {
    setError('');
    try {
      const [currentOrders, pickupSlots] = await Promise.all([
        api(`/orders/board${filter ? `?slot=${encodeURIComponent(filter)}` : ''}`),
        api('/orders/slots'),
      ]);
      setOrders(currentOrders);
      setSlots(pickupSlots);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
    socket.on('order:new', load);
    socket.on('order:updated', load);
    return () => {
      socket.off('order:new', load);
      socket.off('order:updated', load);
    };
  }, [load]);

  const move = async order => {
    setBusyOrder(order._id);
    try {
      await api(`/orders/${order._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus[order.status] }),
      });
      notify(`Order #${String(order.token).padStart(3, '0')} moved to ${nextStatus[order.status]}.`);
    } catch (requestError) {
      notify(requestError.message, 'error');
      await load();
    } finally {
      setBusyOrder('');
    }
  };

  return (
    <>
      <div className="page-heading heading-actions">
        <div>
          <span className="eyebrow">KITCHEN OPERATIONS</span>
          <h1>Live <em>orders.</em></h1>
          <p>Move each order through the kitchen, in real time.</p>
        </div>
        <button type="button" className="icon-button" aria-label="Refresh orders" onClick={load}><RefreshCw size={17} /></button>
      </div>

      <div className="slot-strip">
        <div className="slot-strip-title">PICKUP LOAD<small>Today's slots</small></div>
        {slots.map(slot => (
          <button type="button" key={slot.time} onClick={() => setFilter(filter === slot.time ? '' : slot.time)} className={`slot-load ${filter === slot.time ? 'selected' : ''}`}>
            <b>{slot.time}</b><span>{slot.count} orders</span><i className={slot.count >= 8 ? 'high' : slot.count >= 5 ? 'mid' : 'low'} />
          </button>
        ))}
      </div>

      {error && <div className="error-box" role="alert">{error} <button type="button" className="text-btn" onClick={load}>Retry</button></div>}
      {loading ? (
        <div className="staff-board-skeleton" aria-label="Loading live orders"><i /><i /><i /></div>
      ) : (
        <div className="kanban">
          {columns.map(status => {
            const columnOrders = orders.filter(order => order.status === status);
            return (
              <section className="kanban-column" key={status} aria-label={`${status} orders`}>
                <div className="column-heading"><h3>{status === 'placed' ? 'Placed' : status === 'preparing' ? 'Preparing' : 'Ready'}</h3><span>{columnOrders.length}</span></div>
                {columnOrders.map(order => (
                  <article className="k-order staff-order-card" key={order._id}>
                    <div className="k-order-top"><b>#{String(order.token).padStart(3, '0')}</b><span>{order.pickupSlot}</span></div>
                    <div className="staff-order-identifiers"><span>Order ID</span><code>{order._id}</code></div>
                    <strong>{order.user?.name || 'Student'}</strong>
                    <div className="k-items">{order.items.map((item, index) => <span key={`${item.name}-${index}`}>{item.quantity} × {item.name}</span>)}</div>
                    <div className="staff-order-time"><Clock size={13} /> {new Date(order.createdAt).toLocaleString()}</div>
                    <div className="k-order-bottom"><b>₹{order.total}</b><button type="button" disabled={busyOrder === order._id} onClick={() => move(order)}>{busyOrder === order._id ? 'Updating…' : status === 'placed' ? 'Accept · Start preparing' : status === 'preparing' ? 'Mark ready' : 'Complete order'}</button></div>
                    <details className="staff-order-details">
                      <summary>View full order</summary>
                      <div><span>Student</span><b>{order.user?.name || 'Student'}</b></div>
                      <div><span>Placed</span><b>{new Date(order.createdAt).toLocaleString()}</b></div>
                      <div><span>Pickup slot</span><b>{order.pickupSlot}</b></div>
                      <div><span>Amount</span><b>₹{order.total}</b></div>
                      <div className="staff-order-detail-items">{order.items.map((item, index) => <p key={`${item.name}-${index}`}>{item.quantity} × {item.name} <b>₹{item.price * item.quantity}</b></p>)}</div>
                    </details>
                  </article>
                ))}
                {!columnOrders.length && <div className="column-empty">{loading ? 'Loading orders…' : `No ${status} orders`}</div>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
