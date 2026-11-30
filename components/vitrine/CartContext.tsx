"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string | null;
  observation?: string;
  isService?: boolean;
  durationMin?: number;
  scheduledAt?: string | null;
  staffId?: string | null;
  staffName?: string | null;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: any) => void;
  removeFromCart: (id: string, obs?: string, scheduledAt?: string | null) => void;
  removeItemCompletely: (id: string, obs?: string, scheduledAt?: string | null) => void;
  clearCart: () => void;
  updateQuantity: (
    id: string,
    obs: string,
    quantity: number,
    scheduledAt?: string | null
  ) => void;
  updateObservation: (id: string, oldObs: string, newObs: string) => void;
  cartTotal: number;
  cartCount: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function matchesCartItem(
  item: CartItem,
  id: string,
  obs = "",
  scheduledAt?: string | null
) {
  return (
    item.id === id &&
    (item.observation || "") === obs &&
    (item.scheduledAt || null) === (scheduledAt || null)
  );
}

export function CartProvider({
  children,
  slug,
}: {
  children: React.ReactNode;
  slug?: string;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const storageKey = slug ? `vitrinia_cart_${slug}` : "vitrinia_cart";

  // Load from LocalStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setItems(JSON.parse(saved));
      } else {
        setItems([]);
      }
    } catch (e) {
      console.error("Failed to parse cart", e);
    }
    setIsInitialized(true);
  }, [storageKey]);

  // Save to LocalStorage
  useEffect(() => {
    if (isInitialized) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(items));
      } catch (e) {
        console.error("Failed to save cart", e);
      }
    }
  }, [items, isInitialized, storageKey]);

  const addToCart = (product: any) => {
    const qtyToAdd = Number(product.quantity) > 0 ? Number(product.quantity) : 1;
    const obs = (product.observation || "").trim();
    const scheduledAt = product.scheduledAt || null;
    const staffId = product.staffId || null;

    setItems((prev) => {
      const existing = prev.find(
        (i) =>
          matchesCartItem(i, product.id, obs, scheduledAt) &&
          (i.staffId || null) === staffId
      );
      if (existing) {
        return prev.map((i) =>
          i === existing ? { ...i, quantity: i.quantity + qtyToAdd } : i
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price),
          image: product.image ?? product.imageUrl ?? null,
          quantity: qtyToAdd,
          observation: obs || undefined,
          isService: Boolean(product.isService),
          durationMin: product.durationMin || undefined,
          scheduledAt,
          staffId,
          staffName: product.staffName || null,
        },
      ];
    });
  };

  const removeFromCart = (id: string, obs?: string, scheduledAt?: string | null) => {
    setItems((prev) => {
      let decremented = false;
      return prev
        .map((i) => {
          if (decremented) return i;
          const match =
            obs !== undefined
              ? matchesCartItem(i, id, obs, scheduledAt)
              : i.id === id;
          if (match) {
            decremented = true;
            return { ...i, quantity: i.quantity - 1 };
          }
          return i;
        })
        .filter((i) => i.quantity > 0);
    });
  };

  const removeItemCompletely = (
    id: string,
    obs = "",
    scheduledAt?: string | null
  ) => {
    setItems((prev) => prev.filter((i) => !matchesCartItem(i, id, obs, scheduledAt)));
  };

  const clearCart = () => setItems([]);

  const updateQuantity = (
    id: string,
    obs: string,
    quantity: number,
    scheduledAt?: string | null
  ) => {
    if (quantity <= 0) {
      removeItemCompletely(id, obs, scheduledAt);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        matchesCartItem(i, id, obs, scheduledAt) ? { ...i, quantity } : i
      )
    );
  };

  const updateObservation = (id: string, oldObs: string, newObs: string) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.id === id && (i.observation || "") === newObs
      );
      if (existingIdx > -1) {
        let sourceQty = 0;
        return prev
          .filter((i) => {
            if (i.id === id && (i.observation || "") === oldObs) {
              sourceQty = i.quantity;
              return false;
            }
            return true;
          })
          .map((i) => {
            if (i.id === id && (i.observation || "") === newObs) {
              return { ...i, quantity: i.quantity + sourceQty };
            }
            return i;
          });
      }
      return prev.map((i) =>
        i.id === id && (i.observation || "") === oldObs
          ? { ...i, observation: newObs }
          : i
      );
    });
  };

  const cartTotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );
  const cartCount = items.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        removeItemCompletely,
        clearCart,
        updateQuantity,
        updateObservation,
        cartTotal,
        cartCount,
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
}
