/**
 * Guest cart — local-only until checkout.
 *
 * This is a deliberate departure from the web store (which mirrors each add to
 * Convex). The reason is the server contract: `addItemToOrder` ALWAYS auto-
 * creates a `dine_in` active order, and a guest ordering preorder/delivery/
 * retail needs a typed order established by `createOrder` FIRST. If we mirrored
 * on add, a typed-order guest would end up with two active orders and
 * `submitOrder` would submit the stray dine_in one — a money-path bug.
 *
 * So the cart owns the tray locally for instant UI, and the FULL server write
 * happens at checkout in the one correct sequence (see CheckoutScreen):
 *   createOrder(shape) → addItemToOrder × n → [pay] → submitOrder
 *
 * The client never names its own price (CANON law 4 / D7): the unitPrice kept
 * here is only for the optimistic display total; the server re-prices every
 * line from the DB at submit.
 */
import React, { createContext, useContext, useState, useCallback } from "react";
import type { OrderItem } from "./api";

export interface CartItem extends OrderItem {
  /** Local-only image/availability snapshot for instant render. */
  imageUrl?: string;
  isAvailable?: boolean;
}

interface CartState {
  items: CartItem[];
  add: (item: CartItem) => void;
  setQty: (index: number, qty: number) => void;
  remove: (index: number) => void;
  clear: () => void;
  reload: () => void;
}

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const add = useCallback((item: CartItem) => {
    setItems((prev) => {
      // Coalesce identical item+modifier lines the way the web store does.
      const existing = prev.findIndex(
        (i) => i.menuItemId === item.menuItemId && sameMods(i, item),
      );
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = { ...next[existing], quantity: next[existing].quantity + item.quantity };
        return next;
      }
      return [...prev, item];
    });
  }, []);

  const setQty = useCallback((index: number, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) return prev.filter((_, i) => i !== index);
      const next = [...prev];
      next[index] = { ...next[index], quantity: qty };
      return next;
    });
  }, []);

  const remove = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const reload = useCallback(() => {}, []);

  return (
    <CartContext.Provider value={{ items, add, setQty, remove, clear, reload }}>
      {children}
    </CartContext.Provider>
  );
}

function sameMods(a: CartItem, b: CartItem): boolean {
  return JSON.stringify(a.selectedModifiers ?? null) === JSON.stringify(b.selectedModifiers ?? null);
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

/** Optimistic display total in CZK (server is authoritative). */
export function useCartTotal(): number {
  const { items } = useCart();
  return items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
}
