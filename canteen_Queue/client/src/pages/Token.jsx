import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { api, socket } from '../api';
import { useToast } from '../context/Toast';

const steps = ['placed', 'preparing', 'ready'];

export default function Token() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const statusRef = useRef(null);
  const navigate = useNavigate();
  const notify = useToast();

  useEffect(() => {
    let active = true;
    const loadOrder = async () => {
      try {
        const orders = await api('/orders/mine');
        if (active) {
          const current = orders.find(item => item._id === id) || null;
          statusRef.current = current?.status || null;
          setOrder(current);
          setError('');
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
          notify(requestError.message, 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    const updateOrder = updated => {
      if (updated._id !== id) return;
      if (statusRef.current !== updated.status) {
        const messages = {
          preparing: 'Your order has been accepted and is being prepared.',
          ready: 'Your order is ready for pickup.',
          completed: 'Your order has been marked complete.',
        };
        if (messages[updated.status]) notify(messages[updated.status]);
        statusRef.current = updated.status;
      }
      setOrder(current => ({ ...current, ...updated }));
    };
    loadOrder();
    socket.on('order:updated', updateOrder);
    socket.on('connect', loadOrder);
    return () => {
      active = false;
      socket.off('order:updated', updateOrder);
      socket.off('connect', loadOrder);
    };
  }, [id, notify]);

  if (loading) {
    return <div className="token-wrap"><div className="token-skeleton" aria-label="Loading order status" /></div>;
  }

  if (error || !order) {
    return (
      <div className="token-wrap">
        <button type="button" className="back-link" onClick={() => navigate('/history')}><ArrowLeft size={16} /> My orders</button>
        <div className="empty-state"><div>🧾</div><h3>{error ? 'Could not load this order' : 'Order not found'}</h3><p>{error || 'This order is not in your order history.'}</p></div>
      </div>
    );
  }

  const ready = order.status === 'ready' || order.status === 'completed';
  const progressIndex = Math.max(0, steps.indexOf(order.status));

  return (
    <div className="token-wrap">
      <button type="button" className="back-link" onClick={() => navigate('/history')}><ArrowLeft size={16} /> My orders</button>
      <div className={`token-card ${ready ? 'ready' : ''}`}>
        <span className="eyebrow">{order.status === 'completed' ? 'ORDER COLLECTED' : ready ? 'YOUR ORDER IS READY' : 'ORDER CONFIRMED'}</span>
        <div className="token-number">#{String(order.token).padStart(3, '0')}</div>
        <h1>{order.status === 'completed' ? 'Thanks for ordering!' : ready ? 'Collect your order!' : 'Your food is on its way.'}</h1>
        <p>{order.status === 'completed' ? 'We hope you enjoyed your meal.' : ready ? 'Head to the pickup counter.' : 'We’ll let you know when it’s ready.'}</p>
        <div className="progress-track" aria-label={`Order status: ${order.status}`}>
          {steps.map((step, index) => (
            <div className={`progress-step ${index <= progressIndex ? 'done' : ''}`} key={step}>
              <div className="progress-dot">{index < progressIndex ? <Check size={16} /> : index + 1}</div>
              <b>{step[0].toUpperCase() + step.slice(1)}</b>
            </div>
          ))}
        </div>
        <div className="token-details">
          <div><small>PICKUP SLOT</small><b>{order.pickupSlot || '—'}</b></div>
          <div><small>ORDER TOTAL</small><b>₹{order.total}</b></div>
          <div><small>ITEMS</small><b>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</b></div>
        </div>
      </div>
      <div className="panel order-summary-mini">
        <h3>Order summary</h3>
        {order.items.map((item, index) => (
          <div className="summary-line" key={item.menuItem || `${item.name}-${index}`}>
            <span>{item.quantity} × {item.name}</span><b>₹{item.price * item.quantity}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
