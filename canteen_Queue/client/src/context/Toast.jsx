import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import FoodImage from '../components/FoodImage';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timeout = useRef(null);
  const exitTimeout = useRef(null);
  const navigate = useNavigate();

  const notify = useCallback((notification, type = 'success') => {
    window.clearTimeout(timeout.current);
    window.clearTimeout(exitTimeout.current);
    const details = typeof notification === 'string'
      ? { message: notification, type }
      : notification;
    setToast({ ...details, type: details.type || type, exiting: false });
    timeout.current = window.setTimeout(() => {
      setToast(current => current ? { ...current, exiting: true } : current);
      exitTimeout.current = window.setTimeout(() => {
        setToast(current => current?.exiting ? null : current);
      }, 220);
    }, 3500);
  }, []);

  const dismiss = useCallback(() => {
    window.clearTimeout(timeout.current);
    window.clearTimeout(exitTimeout.current);
    setToast(current => current ? { ...current, exiting: true } : current);
    exitTimeout.current = window.setTimeout(() => {
      setToast(current => current?.exiting ? null : current);
    }, 220);
  }, []);

  useEffect(() => () => {
    window.clearTimeout(timeout.current);
    window.clearTimeout(exitTimeout.current);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toast && (
          <div className={`toast toast-${toast.type} ${toast.exiting ? 'is-exiting' : ''}`} role={toast.type === 'error' ? 'alert' : 'status'}>
            {toast.item && <FoodImage item={toast.item} alt={toast.item.name} className="toast-thumbnail" />}
            <div className="toast-copy">
              <b>{toast.message}</b>
              {toast.item && <span>{toast.item.name} · Qty {toast.quantity} · ₹{toast.total}</span>}
            </div>
            {toast.action === 'cart' && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  dismiss();
                  navigate('/checkout');
                }}
              >
                View cart
              </button>
            )}
            <button type="button" className="toast-dismiss" onClick={dismiss} aria-label="Dismiss notification">
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast must be used inside ToastProvider');
  return notify;
}
