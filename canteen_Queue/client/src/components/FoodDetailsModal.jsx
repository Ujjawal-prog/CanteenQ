import React, { useEffect, useRef } from 'react';
import { Clock, Minus, Plus, X } from 'lucide-react';
import FoodImage from './FoodImage';
import { getMenuSample } from '../data/menuDetails';
import { availabilityLabel, getItemAvailability } from '../availability';

function toList(value) {
  if (Array.isArray(value)) return value.map(entry => String(entry).trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(/\r?\n/).map(entry => entry.trim()).filter(Boolean);
  return [];
}

export default function FoodDetailsModal({ item, quantity, onClose, onAdd, orderingOpen = true }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const sample = getMenuSample(item);
  const ingredients = toList(item.ingredients);
  const steps = toList(item.preparationSteps);
  const details = {
    description: item.description?.trim() || sample?.description || 'Prepared fresh in the campus kitchen.',
    preparationTime: item.preparationTime ?? sample?.preparationTime,
    ingredients: ingredients.length ? ingredients : sample?.ingredients || [],
    steps: steps.length ? steps : sample?.preparationSteps || [],
  };
  const usesSample = Boolean(
    sample
    && (!item.description?.trim()
      || item.preparationTime == null
      || !ingredients.length
      || !steps.length),
  );
  const availability = getItemAvailability(item);
  const available = availability.available;
  const previousFocus = useRef(null);

  useEffect(() => {
    previousFocus.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;

      const focusable = [...dialogRef.current.querySelectorAll(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      )];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus.current?.isConnected) previousFocus.current.focus();
    };
  }, [onClose]);

  return (
    <div
      className="modal-backdrop food-details-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="food-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="food-details-title"
        ref={dialogRef}
      >
        <div className="food-details-photo">
          <FoodImage item={item} alt={item.name} />
          <span className={`food-details-availability ${availability.status}`}>
            <i />{availabilityLabel(availability.status)}
          </span>
          <button type="button" className="food-details-close" onClick={onClose} ref={closeButtonRef} aria-label="Close food details">
            <X size={18} />
          </button>
        </div>

        <div className="food-details-content">
          <div className="food-details-heading">
            <div>
              <span className="food-category">{item.category}</span>
              <h2 id="food-details-title">{item.name}</h2>
            </div>
            <strong>₹{item.price}</strong>
          </div>
          <div className="food-details-meta">
            <span className={`food-type-label ${item.foodType === 'veg' ? 'veg' : 'nonveg'}`}>
              <i />{item.foodType === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}
            </span>
            {details.preparationTime > 0 && (
              <span><Clock size={14} /> About {details.preparationTime} min</span>
            )}
          </div>
          <p className="food-details-description">{details.description}</p>

          {details.ingredients.length > 0 && (
            <section className="food-details-section">
              <h3>Ingredients</h3>
              <ul className="ingredient-list">
                {details.ingredients.map((ingredient, index) => <li key={`${ingredient}-${index}`}>{ingredient}</li>)}
              </ul>
            </section>
          )}

          {details.steps.length > 0 && (
            <section className="food-details-section">
              <h3>Preparation</h3>
              <ol className="preparation-list">
                {details.steps.map((step, index) => <li key={`${step}-${index}`}>{step}</li>)}
              </ol>
            </section>
          )}

          {usesSample && <p className="food-sample-note">Sample kitchen notes for menu preview; actual preparation may vary.</p>}

          <div className="food-details-actions">
            {quantity > 0 && (
              <div className="stepper" aria-label={`${item.name} quantity`}>
                <button type="button" aria-label={`Remove one ${item.name}`} onClick={() => onAdd(item, -1)}><Minus size={15} /></button>
                <b>{quantity}</b>
                <button type="button" aria-label={`Add one ${item.name}`} onClick={() => onAdd(item, 1)} disabled={quantity >= 20 || !orderingOpen}><Plus size={15} /></button>
              </div>
            )}
            <button type="button" className="primary-btn food-details-add" onClick={() => onAdd(item, 1)} disabled={!available || quantity >= 20 || !orderingOpen}>
              <Plus size={16} />
              {!available ? 'Currently unavailable' : !orderingOpen ? 'Ordering closed' : quantity >= 20 ? 'Cart limit reached' : quantity ? 'Add another to cart' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
