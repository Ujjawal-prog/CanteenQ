import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);

function readCart() {
  try {
    const stored = JSON.parse(sessionStorage.getItem('cq_cart') || '{}');
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
    return Object.fromEntries(
      Object.entries(stored)
        .filter(([id, quantity]) => id && Number.isFinite(Number(quantity)) && Number(quantity) > 0)
        .map(([id, quantity]) => [id, Math.min(20, Math.floor(Number(quantity)))]),
    );
  } catch {
    sessionStorage.removeItem('cq_cart');
    return {};
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    if (Object.keys(cart).length) sessionStorage.setItem('cq_cart', JSON.stringify(cart));
    else sessionStorage.removeItem('cq_cart');
  }, [cart]);

  const changeQuantity = (id, quantity) => {
    setCart(current => {
      const next = { ...current };
      if (quantity <= 0) delete next[id];
      else next[id] = Math.min(20, Math.floor(quantity));
      return next;
    });
  };

  const clearCart = () => setCart({});
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const value = useMemo(() => ({ cart, setCart, changeQuantity, clearCart, count }), [cart, count]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
