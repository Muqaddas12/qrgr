"use client";

import { useParams } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { menuData, getTableById } from "@/lib/data";
import { Dish, Order } from "@/lib/types";
import { useState, useEffect } from "react";
import Link from "next/link";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  preparing: "Preparing",
  ready: "Ready",
  delivered: "Delivered",
};

export default function MenuPage() {
  const params = useParams();
  const tableId = params.tableId as string;
  const { state, dispatch } = useCart();
  const [activeCategory, setActiveCategory] = useState(menuData[0]?.id || "");
  const [showCart, setShowCart] = useState(false);
  const [checkoutMsg, setCheckoutMsg] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(true);

  const table = getTableById(tableId);

  // Fetch active order for this table
  useEffect(() => {
    if (!tableId) return;
    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/orders?tableId=${tableId}`);
        const data = await res.json();
        setActiveOrder(data.order || null);
      } catch {
        setActiveOrder(null);
      } finally {
        setLoadingOrder(false);
      }
    };
    fetchOrder();
    const interval = setInterval(fetchOrder, 5000);
    return () => clearInterval(interval);
  }, [tableId]);

  useEffect(() => {
    if (table) {
      dispatch({
        type: "SET_TABLE",
        tableId: table.id,
        tableNumber: table.number,
      });
    }
  }, [table, dispatch]);

  const handleAdd = (dish: Dish) => {
    dispatch({ type: "ADD_ITEM", dish });
  };

  const handleCheckout = async () => {
    if (state.items.length === 0) return;

    const orderItems = state.items.map((i) => ({
      dishName: i.dish.name,
      price: i.dish.price,
      quantity: i.quantity,
    }));

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tableId,
        tableNumber: state.tableNumber,
        items: orderItems,
      }),
    });

    if (res.ok) {
      setCheckoutMsg("✅ Order placed successfully!");
      dispatch({ type: "CLEAR" });
      // Refresh active order
      const refresh = await fetch(`/api/orders?tableId=${tableId}`);
      const data = await refresh.json();
      setActiveOrder(data.order || null);
      setTimeout(() => setCheckoutMsg(null), 4000);
    } else {
      setCheckoutMsg("❌ Failed to place order. Try again.");
      setTimeout(() => setCheckoutMsg(null), 4000);
    }
  };

  const cartCount = state.items.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = state.items.reduce(
    (sum, i) => sum + i.dish.price * i.quantity,
    0
  );

  if (!table) {
    return (
      <div className="p-8 text-center page-enter">
        <h1 className="text-3xl font-black text-stone-800">
          Table Not Found
        </h1>
        <p className="mt-3 text-stone-400 font-medium">
          Invalid QR code. Please scan again.
        </p>
        <Link
          href="/"
          className="btn-modern btn-primary px-5 py-2.5 mt-5 text-sm"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col lg:flex-row max-w-7xl mx-auto page-enter">
        {/* Main Menu Column */}
        <div className="flex-1 p-3 sm:p-5 pb-28 lg:pb-5">
          {/* Table Header */}
          <div className="card-modern-static p-4 sm:p-5 mb-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-stone-800">
                  {table.label}
                </h1>
                <p className="text-sm text-stone-400 mt-0.5">
                  Add items to your cart
                </p>
              </div>
              <Link
                href="/"
                className="btn-modern btn-ghost px-3 py-1.5 text-sm"
              >
                ← Back
              </Link>
            </div>

            {/* Active Order Banner */}
            {loadingOrder ? (
              <div className="mt-3 h-10 bg-stone-50 rounded-xl animate-pulse" />
            ) : activeOrder ? (
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                    <div>
                      <p className="font-semibold text-sm text-stone-800">
                        Order {activeOrder.id}
                      </p>
                      <p className="text-xs text-stone-500">
                        {
                          activeOrder.items.reduce(
                            (s, i) => s + i.quantity,
                            0
                          )
                        }{" "}
                        items · ₹{activeOrder.total}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`badge-modern badge-${activeOrder.status}`}
                  >
                    {STATUS_LABELS[activeOrder.status]}
                  </span>
                </div>
                {/* Items summary */}
                <div className="mt-2 space-y-1 text-xs text-stone-500">
                  {activeOrder.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {item.dishName} × {item.quantity}
                      </span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Category Tabs (scrollable) */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4 cat-scroll">
            {menuData.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`btn-modern whitespace-nowrap px-3 sm:px-4 py-2 text-sm shrink-0 ${
                  activeCategory === cat.id ? "btn-primary" : "btn-secondary"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Dish Grid */}
          {menuData.map((cat) => (
            <div
              key={cat.id}
              className={cat.id === activeCategory ? "block" : "hidden"}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {cat.dishes.map((dish) => {
                  const inCart = state.items.find(
                    (i) => i.dish.id === dish.id
                  );
                  return (
                    <div
                      key={dish.id}
                      className="card-modern-static p-3 sm:p-4 flex items-start justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm sm:text-base text-stone-800">
                          {dish.name}
                        </h3>
                        <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                          {dish.description}
                        </p>
                        <p className="font-bold text-base sm:text-lg text-stone-800 mt-1">
                          ₹{dish.price}
                        </p>
                      </div>
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleAdd(dish)}
                          className="btn-modern btn-primary text-xs sm:text-sm px-3 sm:px-4 py-1.5"
                        >
                          + Add
                        </button>
                        {inCart && (
                          <span className="text-[10px] font-medium text-stone-400">
                            ×{inCart.quantity}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Cart Sidebar - Desktop */}
        <div className="hidden lg:block lg:w-80 xl:w-96 shrink-0 p-3 sm:p-5 pl-0">
          <div className="sticky top-20 card-modern-static p-4 flex flex-col max-h-[calc(100vh-7rem)]">
            <h2 className="font-bold text-lg mb-3 flex items-center justify-between">
              <span>Your Cart</span>
              <span className="badge-modern bg-amber-100 text-amber-800">
                {cartCount} item{cartCount !== 1 ? "s" : ""}
              </span>
            </h2>

            {state.items.length === 0 ? (
              <p className="font-medium text-stone-300 text-center py-8">
                Your cart is empty
              </p>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto space-y-2 mb-3">
                  {state.items.map((item) => (
                    <div
                      key={item.dish.id}
                      className="bg-stone-50 rounded-xl p-2.5 flex items-center gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-xs truncate text-stone-700">
                          {item.dish.name}
                        </p>
                        <p className="text-[10px] font-medium text-stone-400">
                          ₹{item.dish.price} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            dispatch({
                              type: "UPDATE_QTY",
                              dishId: item.dish.id,
                              qty: item.quantity - 1,
                            })
                          }
                          className="w-7 h-7 rounded-lg bg-stone-200 hover:bg-stone-300 text-sm font-semibold flex items-center justify-center transition-colors"
                        >
                          −
                        </button>
                        <span className="font-bold text-sm w-5 text-center text-stone-800">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            dispatch({
                              type: "UPDATE_QTY",
                              dishId: item.dish.id,
                              qty: item.quantity + 1,
                            })
                          }
                          className="w-7 h-7 rounded-lg bg-amber-100 hover:bg-amber-200 text-sm font-semibold flex items-center justify-center transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-stone-200 pt-3">
                  <div className="flex justify-between font-bold text-lg mb-3">
                    <span className="text-stone-800">Total</span>
                    <span className="text-stone-800">₹{cartTotal}</span>
                  </div>
                  <button
                    onClick={handleCheckout}
                    className="btn-modern btn-primary w-full py-2.5 text-sm"
                  >
                    Place Order →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200 px-4 py-3 flex items-center justify-between">
          <div>
            <p className="font-semibold text-sm text-stone-700">
              {cartCount} item{cartCount > 1 ? "s" : ""}
            </p>
            <p className="font-bold text-base text-stone-800">₹{cartTotal}</p>
          </div>
          <button
            onClick={() => setShowCart(true)}
            className="btn-modern btn-primary px-5 py-2 text-sm"
          >
            View Cart →
          </button>
        </div>
      )}

      {/* Mobile Cart Drawer */}
      {showCart && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col">
          <div
            className="absolute inset-0 overlay-dark"
            onClick={() => setShowCart(false)}
          />
          <div className="relative z-10 mt-auto drawer-modern mx-0 mb-0 p-5 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-xl text-stone-800">Your Cart</h2>
              <button
                onClick={() => setShowCart(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-sm font-semibold transition-colors"
              >
                ✕
              </button>
            </div>

            {state.items.length === 0 ? (
              <p className="font-medium text-stone-300 text-center py-8">
                Cart is empty
              </p>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto space-y-2 mb-4">
                  {state.items.map((item) => (
                    <div
                      key={item.dish.id}
                      className="bg-stone-50 rounded-xl p-3 flex items-center gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate text-stone-700">
                          {item.dish.name}
                        </p>
                        <p className="text-xs font-medium text-stone-400">
                          ₹{item.dish.price}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() =>
                            dispatch({
                              type: "UPDATE_QTY",
                              dishId: item.dish.id,
                              qty: item.quantity - 1,
                            })
                          }
                          className="w-8 h-8 rounded-lg bg-stone-200 hover:bg-stone-300 text-base font-semibold flex items-center justify-center transition-colors"
                        >
                          −
                        </button>
                        <span className="font-bold text-base w-6 text-center text-stone-800">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            dispatch({
                              type: "UPDATE_QTY",
                              dishId: item.dish.id,
                              qty: item.quantity + 1,
                            })
                          }
                          className="w-8 h-8 rounded-lg bg-amber-100 hover:bg-amber-200 text-base font-semibold flex items-center justify-center transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-stone-200 pt-4">
                  <div className="flex justify-between font-bold text-lg mb-3">
                    <span className="text-stone-800">Total</span>
                    <span className="text-stone-800">₹{cartTotal}</span>
                  </div>
                  <button
                    onClick={handleCheckout}
                    className="btn-modern btn-primary w-full py-3 text-sm"
                  >
                    Place Order →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Toast */}
      {checkoutMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 toast-modern whitespace-nowrap">
          {checkoutMsg}
        </div>
      )}
    </>
  );
}
