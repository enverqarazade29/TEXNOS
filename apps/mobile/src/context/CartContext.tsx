import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { MenuItem } from "../api/client";

export type CartLine = { item: MenuItem; quantity: number };

type CartState = {
  restaurantId: string | null;
  restaurantName: string | null;
  lines: Record<string, CartLine>;
};

type CartContextValue = {
  restaurantId: string | null;
  restaurantName: string | null;
  lineList: CartLine[];
  count: number;
  subtotal: number;
  setRestaurant: (id: string, name: string) => void;
  addItem: (item: MenuItem) => void;
  removeOne: (itemId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CartState>({
    restaurantId: null,
    restaurantName: null,
    lines: {},
  });

  const value = useMemo<CartContextValue>(() => {
    const lineList = Object.values(state.lines);
    const count = lineList.reduce((s, l) => s + l.quantity, 0);
    const subtotal = lineList.reduce((s, l) => s + Number(l.item.priceAzn) * l.quantity, 0);

    return {
      restaurantId: state.restaurantId,
      restaurantName: state.restaurantName,
      lineList,
      count,
      subtotal,
      setRestaurant: (id, name) =>
        setState((prev) =>
          prev.restaurantId === id ? prev : { restaurantId: id, restaurantName: name, lines: {} },
        ),
      addItem: (item) =>
        setState((prev) => {
          const cur = prev.lines[item.id];
          const quantity = (cur?.quantity ?? 0) + 1;
          return { ...prev, lines: { ...prev.lines, [item.id]: { item, quantity } } };
        }),
      removeOne: (itemId) =>
        setState((prev) => {
          const cur = prev.lines[itemId];
          if (!cur) return prev;
          const quantity = cur.quantity - 1;
          const lines = { ...prev.lines };
          if (quantity <= 0) delete lines[itemId];
          else lines[itemId] = { ...cur, quantity };
          return { ...prev, lines };
        }),
      clear: () => setState({ restaurantId: null, restaurantName: null, lines: {} }),
    };
  }, [state]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart");
  return ctx;
}