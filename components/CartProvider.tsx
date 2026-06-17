"use client";

import {
  createContext,
  useContext,
  useReducer,
  ReactNode,
  Dispatch,
} from "react";
import { CartItem, Dish } from "@/lib/types";

interface CartState {
  items: CartItem[];
  tableId: string | null;
  tableNumber: number | null;
}

type CartAction =
  | { type: "SET_TABLE"; tableId: string; tableNumber: number }
  | { type: "ADD_ITEM"; dish: Dish }
  | { type: "REMOVE_ITEM"; dishId: string }
  | { type: "UPDATE_QTY"; dishId: string; qty: number }
  | { type: "CLEAR" };

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "SET_TABLE":
      return { ...state, tableId: action.tableId, tableNumber: action.tableNumber };
    case "ADD_ITEM": {
      const existing = state.items.find((i) => i.dish.id === action.dish.id);
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            i.dish.id === action.dish.id ? { ...i, quantity: i.quantity + 1 } : i
          ),
        };
      }
      return { ...state, items: [...state.items, { dish: action.dish, quantity: 1 }] };
    }
    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter((i) => i.dish.id !== action.dishId),
      };
    case "UPDATE_QTY":
      if (action.qty <= 0) {
        return {
          ...state,
          items: state.items.filter((i) => i.dish.id !== action.dishId),
        };
      }
      return {
        ...state,
        items: state.items.map((i) =>
          i.dish.id === action.dishId ? { ...i, quantity: action.qty } : i
        ),
      };
    case "CLEAR":
      return { ...state, items: [] };
    default:
      return state;
  }
}

const CartContext = createContext<{
  state: CartState;
  dispatch: Dispatch<CartAction>;
} | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, {
    items: [],
    tableId: null,
    tableNumber: null,
  });

  return (
    <CartContext.Provider value={{ state, dispatch }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
}
