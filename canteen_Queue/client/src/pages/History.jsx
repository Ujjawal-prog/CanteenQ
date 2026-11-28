import React, { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api, socket } from '../api';
import { useCart } from '../context/Cart';
import { useToast } from '../context/Toast';
import { getItemAvailability } from '../availability';

export default function History() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reordering, setReordering] = useState('');
  const navigate = useNavigate();
  const { setCart } = useCart();
  const notify = useToast();

  const loadOrders = async () => {
    setError('');
    try {
      setOrders(await api('/orders/mine'));
    } catch (requestError) {
      setError(requestError.message);
      notify(requestError.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    const updateOrder = updated => {
      setOrders(current => current.map(order => order._id === updated._id ? { ...order, ...updated } : order));
    };
    socket.on('order:updated', updateOrder);
    return () => socket.off('order:updated', updateOrder);
  }, []);

  const reorder = async order => {
    setReordering(order._id);
    try {
      const [menu, canteen] = await Promise.all([api('/menu'), api('/canteen')]);
      if (!canteen.isOpen) {
        notify(canteen.message || 'The canteen is closed. Reordering is unavailable.', 'error');
        return;
      }
      const nextCart = {};
      let unavailableCount = 0;
      for (const line of order.items) {
        const itemId = typeof line.menuItem === 'object' ? line.menuItem?._id : line.menuItem;
        const menuItem = menu.find(item => item._id === itemId)
          || menu.find(item => item.name === line.name);
        if (!menuItem || !getItemAvailability(menuItem).available) {
          unavailableCount += 1;
          continue;
        }
        nextCart[menuItem._id] = Math.min(20, (nextCart[menuItem._id] || 0) + Number(line.quantity || 1));
      }
      if (!Object.keys(nextCart).length) {
        notify('None of the items from this order are currently available.', 'error');
        return;
      }
      setCart(nextCart);
      notify(unavailableCount ? `${unavailableCount} unavailable item(s) were skipped.` : 'Your previous order is back in the cart.');
      navigate('/checkout');
    } catch (requestError) {
      notify(requestError.message, 'error');
    } finally {
      setReordering('');
    }
  };

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">YOUR FOOD JOURNEY</span>
        <h1>Order <em>history.</em></h1>
        <p>All your campus cravings, in one place.</p>
      </div>

      {loading ? (
        <div className="history-skeleton" aria-label="Loading orders"><i /><i /><i /></div>
      ) : error ? (
        <div className="empty-state"><div>⚠️</div><h3>Could not load orders</h3><p>{error}</p><button type="button" className="primary-btn" onClick={loadOrders}>Try again</button></div>
      ) : orders.length ? (
        <div className="history-list">
          {orders.map(order => (
            <article className="history-card" key={order._id}>
              <div className="history-token">#{String(order.token).padStart(3, '0')}</div>
              <div className="history-info">
                <b>{order.items.map(item => item.name).join(', ')}</b>
                <small>{new Date(order.createdAt).toLocaleString()} · Pickup {order.pickupSlot}</small>
              </div>
              <span className={`status-tag ${order.status}`}>{order.status}</span>
              <b className="history-total">₹{order.total}</b>
              <div className="history-actions">
                <button type="button" className="history-action" onClick={() => navigate(`/token/${order._id}`)}>
                  Track order <ArrowRight size={15} />
                </button>
                <button type="button" className="icon-button" disabled={reordering === order._id} onClick={() => reorder(order)} aria-label={`Reorder ${order.items.map(item => item.name).join(', ')}`} title="Reorder">
                  <RefreshCw size={16} className={reordering === order._id ? 'spin' : ''} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div>🧾</div><h3>No orders yet</h3><p>Your next favourite meal is one click away.</p>
          <button type="button" className="primary-btn" onClick={() => navigate('/')}>Explore menu</button>
        </div>
      )}
    </>
  );
}
