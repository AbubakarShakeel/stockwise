import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { storage } from '../utils/storage';

const DEMO_CART_KEY = 'stockwise_demo_cart_v2';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => storage.get(DEMO_CART_KEY, []));
  const [toasts, setToasts] = useState([]);
  const [dataVersion, setDataVersion] = useState(0);

  const notifyDataChange = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, variant = 'info', duration = 3600 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, message, variant }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  const saveCart = useCallback((nextCart) => {
    setCart(nextCart);
    storage.set(DEMO_CART_KEY, nextCart);
  }, []);

  const addToCart = useCallback(
    (product, quantity = 1) => {
      if (!product || product.stock <= 0) {
        addToast({
          title: 'Out of Stock',
          message: `${product?.name || 'Item'} is currently unavailable.`,
          variant: 'warning',
        });
        return false;
      }

      const existing = cart.find((item) => item.productId === product.id);
      const currentQty = existing ? existing.quantity : 0;
      const desiredQty = currentQty + quantity;

      if (desiredQty > product.stock) {
        addToast({
          title: 'Stock Limit Reached',
          message: `Only ${product.stock} unit(s) available in inventory.`,
          variant: 'warning',
        });
        return false;
      }

      const nextCart = existing
        ? cart.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: desiredQty, maxStock: product.stock, price: product.price }
              : item
          )
        : [
            ...cart,
            {
              productId: product.id,
              name: product.name,
              price: product.price,
              image: product.image,
              category: product.category,
              quantity,
              maxStock: product.stock,
            },
          ];

      saveCart(nextCart);
      addToast({
        title: 'Added to Cart',
        message: `${quantity} × ${product.name} added to your cart.`,
        variant: 'success',
      });
      return true;
    },
    [cart, saveCart, addToast]
  );

  const updateCartQuantity = useCallback(
    (productId, nextQty, maxAvailableStock) => {
      if (nextQty <= 0) {
        const nextCart = cart.filter((item) => item.productId !== productId);
        saveCart(nextCart);
        return;
      }

      const cap = maxAvailableStock ?? cart.find((i) => i.productId === productId)?.maxStock ?? nextQty;
      const clampedQty = Math.min(nextQty, cap);
      if (nextQty > cap) {
        addToast({
          title: 'Maximum Available Stock',
          message: `Quantity capped at ${cap} available unit(s).`,
          variant: 'warning',
        });
      }

      const nextCart = cart.map((item) =>
        item.productId === productId ? { ...item, quantity: clampedQty, maxStock: cap } : item
      );
      saveCart(nextCart);
    },
    [cart, saveCart, addToast]
  );

  const removeFromCart = useCallback(
    (productId) => {
      const target = cart.find((i) => i.productId === productId);
      saveCart(cart.filter((item) => item.productId !== productId));
      if (target) {
        addToast({
          title: 'Removed from Cart',
          message: `${target.name} removed.`,
          variant: 'info',
        });
      }
    },
    [cart, saveCart, addToast]
  );

  const clearCart = useCallback(() => {
    saveCart([]);
  }, [saveCart]);

  const cartSummary = useMemo(() => {
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shipping = subtotal > 0 && subtotal < 500 ? 15 : 0;
    const tax = subtotal * 0.05;
    const total = subtotal + shipping + tax;
    return { itemCount, subtotal, shipping, tax, total };
  }, [cart]);

  const value = useMemo(
    () => ({
      cart,
      cartSummary,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      toasts,
      addToast,
      dismissToast,
      dataVersion,
      notifyDataChange,
    }),
    [
      cart,
      cartSummary,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      toasts,
      addToast,
      dismissToast,
      dataVersion,
      notifyDataChange,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
