import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock, Minus, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useCart } from '../context/Cart';
import { useToast } from '../context/Toast';
import { getItemAvailability } from '../availability';
import { socket } from '../api';

export default function Checkout() {
  const [menu, setMenu] = useState([]);
  const [slots, setSlots] = useState([]);
  const [canteen, setCanteen] = useState(null);
  const [clockTick, setClockTick] = useState(Date.now());
  const [slot, setSlot] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const { cart, changeQuantity, count, clearCart } = useCart();
  const navigate = useNavigate();
  const notify = useToast();

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [menuItems, pickupSlots, canteenState] = await Promise.all([
        api('/menu'),
        api('/orders/slots'),
        api('/canteen'),
      ]);
      setMenu(menuItems);
      setSlots(pickupSlots);
      setCanteen(canteenState);
    } catch (requestError) {
      setError(requestError.message);
      notify(requestError.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const updateCanteen = state => setCanteen(state);
    const refreshMenu = () => loadData();
    const timer = window.setInterval(async () => {
      setClockTick(Date.now());
      try {
        setCanteen(await api('/canteen'));
      } catch (requestError) {
        setCanteen({
          isOpen: false,
          status: 'closed',
          message: `Ordering availability could not be verified: ${requestError.message}`,
        });
      }
    }, 30000);
    socket.on('canteen:updated', updateCanteen);
    socket.on('menu:updated', refreshMenu);
    socket.on('menu:changed', refreshMenu);
    return () => {
      window.clearInterval(timer);
      socket.off('canteen:updated', updateCanteen);
      socket.off('menu:updated', refreshMenu);
      socket.off('menu:changed', refreshMenu);
    };
  }, []);

  const items = useMemo(() => menu.filter(item => cart[item._id]), [menu, cart]);
  const total = items.reduce((sum, item) => sum + item.price * cart[item._id], 0);
  const hasMissingItems = count > items.reduce((sum, item) => sum + cart[item._id], 0);
  const unavailableItems = items.filter(item => !getItemAvailability(item, new Date(clockTick)).available);
  const canPlace = items.length > 0 && !hasMissingItems && unavailableItems.length === 0
    && canteen?.isOpen === true && Boolean(slot) && !busy;

  const placeOrder = async () => {
    setBusy(true);
    setError('');
    try {
      const order = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map(item => ({ id: item._id, quantity: cart[item._id] })),
          pickupSlot: slot,
        }),
      });
      clearCart();
      notify('Order placed successfully.');
      navigate(`/token/${order._id}`);
    } catch (requestError) {
      setError(requestError.message);
      notify(requestError.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="back-link" onClick={() => navigate('/')}><ArrowLeft size={16} /> Back to menu</button>
      <div className="checkout-layout">
        <div>
          <span className="eyebrow">ALMOST THERE</span>
          <h1>Your <em>order.</em></h1>
          <p className="muted">Review your picks and choose a pickup time.</p>
          {canteen && !canteen.isOpen && (
            <div className="canteen-closed-banner" role="status">
              <strong>{canteen.status === 'temporarily_closed' ? 'Temporarily closed' : 'Ordering is closed'}</strong>
              <span>{canteen.message || 'The canteen is not accepting orders right now.'}</span>
            </div>
          )}

          <div className="panel">
            <h3>Your items <span>{count} {count === 1 ? 'item' : 'items'}</span></h3>
            {loading ? (
              <div className="checkout-skeleton" aria-label="Loading checkout"><i /><i /><i /></div>
            ) : items.map(item => (
              <div className="checkout-item" key={item._id}>
                <div className="checkout-thumb">{item.image ? <img src={item.image} alt={item.name} /> : '🍴'}</div>
                <div className="checkout-name">
                  <b>{item.name}</b>
                  <small>₹{item.price} each{!getItemAvailability(item, new Date(clockTick)).available ? ` · ${getItemAvailability(item, new Date(clockTick)).status.replaceAll('_', ' ')}` : ''}</small>
                </div>
                <div className="stepper" aria-label={`${item.name} quantity`}>
                  <button type="button" aria-label={`Remove one ${item.name}`} onClick={() => changeQuantity(item._id, cart[item._id] - 1)}><Minus size={14} /></button>
                  <b>{cart[item._id]}</b>
                  <button type="button" aria-label={`Add one ${item.name}`} onClick={() => changeQuantity(item._id, cart[item._id] + 1)} disabled={cart[item._id] >= 20}><Plus size={14} /></button>
                </div>
                <b>₹{item.price * cart[item._id]}</b>
              </div>
            ))}
            {!loading && !items.length && (
              <p>Your cart is empty. <button type="button" className="text-btn" onClick={() => navigate('/')}>Browse menu</button></p>
            )}
            {!loading && hasMissingItems && (
              <p className="muted small">Some cart items are no longer on the menu. Remove and add them again to refresh your cart.</p>
            )}
          </div>

          <div className="panel">
            <h3><Clock size={18} /> Choose pickup slot</h3>
            <p className="muted small">Choose a time that works for you. Each slot has limited capacity.</p>
            {loading ? (
              <div className="slot-skeleton" aria-label="Loading pickup slots"><i /><i /><i /><i /></div>
            ) : (
              <div className="slot-grid">
                {slots.map(pickupSlot => (
                  <button
                    type="button"
                    key={pickupSlot.time}
                    disabled={!pickupSlot.remaining}
                    className={`slot-chip ${slot === pickupSlot.time ? 'chosen' : ''}`}
                    onClick={() => setSlot(pickupSlot.time)}
                    aria-pressed={slot === pickupSlot.time}
                  >
                    <b>{pickupSlot.time}</b>
                    <small>{pickupSlot.remaining ? `${pickupSlot.remaining} spots left` : 'Full'}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
          {error && <div className="error-box" role="alert">{error} <button type="button" className="text-btn" onClick={loadData}>Retry</button></div>}
        </div>

        <aside className="summary-card">
          <h3>Order summary</h3>
          <div className="summary-line"><span>Items ({count})</span><b>₹{total}</b></div>
          <div className="summary-line"><span>Pickup</span><b>{slot || 'Not selected'}</b></div>
          <div className="summary-total"><span>Total</span><b>₹{total}</b></div>
          <button type="button" className="primary-btn full" disabled={!canPlace} onClick={placeOrder}>
            {busy ? 'Placing order…' : 'Place order'} <ArrowLeft className="arrow-right" size={17} />
          </button>
          {!loading && unavailableItems.length > 0 && <p className="checkout-warning">Unavailable: {unavailableItems.map(item => item.name).join(', ')}. Remove these items or wait until they are available.</p>}
          {!loading && hasMissingItems && <p className="checkout-warning">Remove items no longer on the menu before placing your order.</p>}
          {!loading && canteen && !canteen.isOpen && <p className="checkout-warning">New orders are disabled while the canteen is closed.</p>}
          <p className="secure-note">🔒 Secure checkout · Pay at pickup</p>
        </aside>
      </div>
    </>
  );
}
