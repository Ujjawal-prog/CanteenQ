import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api, socket } from '../api';
import FoodDetailsModal from '../components/FoodDetailsModal';
import FoodImage from '../components/FoodImage';
import { useCart } from '../context/Cart';
import { useToast } from '../context/Toast';
import { getMenuSample } from '../data/menuDetails';
import { availabilityLabel, getItemAvailability } from '../availability';

const categories = ['All', 'Snacks', 'Meals', 'Beverages', 'Desserts', 'Breakfast'];

export default function Menu() {
  const [items, setItems] = useState([]);
  const [canteen, setCanteen] = useState(null);
  const [availabilityTick, setAvailabilityTick] = useState(0);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const { cart, changeQuantity, count } = useCart();
  const navigate = useNavigate();
  const notify = useToast();

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [menuItems, canteenState] = await Promise.all([
        api('/menu'),
        api('/canteen').catch(() => ({
          isOpen: false,
          status: 'closed',
          message: 'Ordering availability could not be verified. Please try again shortly.',
        })),
      ]);
      setItems(menuItems);
      setCanteen(canteenState);
    } catch (requestError) {
      setError(requestError.message);
      notify(requestError.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadMenu();
    socket.on('menu:updated', loadMenu);
    socket.on('menu:changed', loadMenu);
    const updateCanteen = state => setCanteen(state);
    socket.on('canteen:updated', updateCanteen);
    const timer = window.setInterval(async () => {
      setAvailabilityTick(Date.now());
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
    return () => {
      socket.off('menu:updated', loadMenu);
      socket.off('menu:changed', loadMenu);
      socket.off('canteen:updated', updateCanteen);
      window.clearInterval(timer);
    };
  }, [loadMenu]);

  useEffect(() => {
    const updateScrollState = () => setScrolled(window.scrollY > 24);
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter(item => {
      const sample = getMenuSample(item);
      const searchable = [
        item.name,
        item.description,
        item.category,
        ...(Array.isArray(item.ingredients) ? item.ingredients : []),
        sample?.description,
        ...(sample?.ingredients || []),
      ].filter(Boolean).join(' ').toLowerCase();
      return (category === 'All' || item.category === category)
        && (!query || searchable.includes(query));
    });
  }, [items, category, search]);

  const categoryOptions = useMemo(() => {
    const additional = [...new Set(items.map(item => item.category).filter(Boolean))]
      .filter(option => !categories.includes(option))
      .sort();
    return [...categories, ...additional];
  }, [items]);

  const total = items.reduce((sum, item) => sum + (cart[item._id] || 0) * item.price, 0);

  const addItem = useCallback((item, delta = 1) => {
    const currentQuantity = cart[item._id] || 0;
    if (delta > 0 && !getItemAvailability(item).available) {
      notify(`${item.name} is currently unavailable.`, 'error');
      return;
    }
    if (delta > 0 && canteen?.isOpen !== true) {
      notify(canteen?.message || 'Ordering is currently closed.', 'error');
      return;
    }
    if (delta > 0 && currentQuantity >= 20) {
      notify(`${item.name} has reached the 20 item cart limit.`, 'error');
      return;
    }

    const quantity = Math.max(0, Math.min(20, currentQuantity + delta));
    changeQuantity(item._id, quantity);
    if (delta > 0 && quantity > currentQuantity) {
      notify({
        message: 'Added to your cart',
        type: 'success',
        item,
        quantity,
        total: quantity * item.price,
        action: 'cart',
      });
    }
  }, [cart, changeQuantity, notify, canteen]);

  const closeDetails = useCallback(() => setSelectedItem(null), []);

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MONDAY TO FRIDAY · 9 AM — 5 PM</span>
          <h1>What sounds <em>delicious?</em></h1>
          <p>Fresh picks from your campus kitchen.</p>
        </div>
        <div className="order-note"><Clock size={17} /><span>Order ahead<br /><b>Skip the queue</b></span></div>
      </div>

      {canteen && !canteen.isOpen && (
        <div className="canteen-closed-banner" role="status">
          <strong>{canteen.status === 'temporarily_closed' ? 'Temporarily closed' : 'Ordering is closed'}</strong>
          <span>{canteen.message || 'You can browse the menu, but new orders are unavailable right now.'}</span>
        </div>
      )}

      <nav className={`menu-toolbar ${scrolled ? 'is-scrolled' : ''}`} aria-label="Menu categories and search">
        <div className="category-tabs" role="group" aria-label="Filter menu by category">
          {categoryOptions.map(option => (
            <button
              type="button"
              key={option}
              className={category === option ? 'active' : ''}
              aria-pressed={category === option}
              onClick={() => setCategory(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <label className="search-box">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search menu"
            placeholder="Search the menu…"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </label>
      </nav>

      {loading ? (
        <div className="food-grid" aria-label="Loading menu">
          {[1, 2, 3, 4, 5, 6].map(index => <div className="food-skeleton" key={index} />)}
        </div>
      ) : error ? (
        <div className="empty-state">
          <div>⚠️</div><h3>Menu unavailable</h3><p>{error}</p>
          <button type="button" className="primary-btn" onClick={loadMenu}>Try again</button>
        </div>
      ) : (
        <div className="food-grid">
          {filtered.map(item => {
            const availability = getItemAvailability(item, new Date(availabilityTick || Date.now()));
            const available = availability.available;
            const quantity = cart[item._id] || 0;
            const sample = getMenuSample(item);
            return (
              <article className={`food-card ${!available ? 'unavailable' : ''}`} key={item._id}>
                <div className="food-image">
                  <button
                    type="button"
                    className="food-image-trigger"
                    onClick={() => setSelectedItem(item)}
                    aria-label={`View details for ${item.name}`}
                  >
                    <FoodImage item={item} alt={item.name} />
                  </button>
                  {!available && <span className={`sold-badge ${availability.status}`}>{availabilityLabel(availability.status)}</span>}
                  <span
                    className={`food-dot ${item.foodType === 'veg' ? 'veg' : 'nonveg'}`}
                    role="img"
                    aria-label={item.foodType === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}
                    title={item.foodType === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}
                  />
                </div>
                <div className="food-info">
                  <button
                    type="button"
                    className="food-card-copy"
                    onClick={() => setSelectedItem(item)}
                    aria-label={`View details for ${item.name}`}
                  >
                    <span className="food-category">{item.category}</span>
                    <h3>{item.name}</h3>
                    <p>{item.description || sample?.description || 'Made fresh in our campus kitchen.'}</p>
                  </button>
                  <div className="food-bottom">
                    <b>₹{item.price}</b>
                    {!available ? (
                      <button type="button" disabled className={`add-btn disabled ${availability.status}`}>{availabilityLabel(availability.status)}</button>
                    ) : quantity ? (
                      <div className="stepper" aria-label={`${item.name} quantity`}>
                        <button type="button" aria-label={`Remove one ${item.name}`} onClick={() => addItem(item, -1)}><Minus size={14} /></button>
                        <b>{quantity}</b>
                        <button type="button" aria-label={`Add one ${item.name}`} onClick={() => addItem(item)} disabled={quantity >= 20 || canteen?.isOpen !== true}><Plus size={14} /></button>
                      </div>
                    ) : (
                      <button type="button" className="add-btn" onClick={() => addItem(item)} disabled={canteen?.isOpen !== true}>
                        {canteen?.isOpen === true ? <><Plus size={15} /> Add</> : 'Ordering closed'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && !error && !filtered.length && (
        <div className="empty-state"><div>🥗</div><h3>Nothing on the menu</h3><p>Try another category or search term.</p></div>
      )}

      {count > 0 && (
        <div className="floating-cart">
          <div className="cart-icon"><ShoppingBag /></div>
          <div><b>{count} {count === 1 ? 'item' : 'items'} · ₹{total}</b><small>Ready when you are</small></div>
          <button type="button" onClick={() => navigate('/checkout')}>View cart <ArrowRight size={16} /></button>
        </div>
      )}

      {selectedItem && (
        <FoodDetailsModal
          item={selectedItem}
          quantity={cart[selectedItem._id] || 0}
          onClose={closeDetails}
          onAdd={addItem}
          orderingOpen={canteen?.isOpen === true}
        />
      )}
    </>
  );
}
