"use client";

import { Order, OrderStatus } from "@/lib/types";
import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";

type SortMode = "newest" | "oldest" | "delayed";

const STATUS_FLOW: OrderStatus[] = ["pending", "preparing", "ready", "delivered"];
const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  preparing: "Preparing",
  ready: "Ready",
  delivered: "Delivered",
  archived: "Archived",
};
const STATUS_BADGE: Record<string, string> = {
  pending: "badge-pending",
  preparing: "badge-preparing",
  ready: "badge-ready",
  delivered: "badge-delivered",
  archived: "badge-archived",
};
const STATUS_EMOJI: Record<string, string> = {
  pending: "🕐",
  preparing: "👨‍🍳",
  ready: "✅",
  delivered: "📦",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [viewMode, setViewMode] = useState<"grid" | "card">("grid");
  const [fullscreenOrder, setFullscreenOrder] = useState<Order | null>(null);
  const [dir, setDir] = useState<"left" | "right">("left");
  const touchStart = useRef(0);
  const touchMoved = useRef(false);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      setOrders(data.orders || []);
    } catch {
      console.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 3000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  let filtered = orders.filter((o) => o.status !== "archived");
  if (search.trim()) {
    const term = search.toLowerCase();
    filtered = filtered.filter(
      (o) =>
        o.tableNumber.toString().includes(term) ||
        o.tableId.toLowerCase().includes(term) ||
        o.id.toLowerCase().includes(term)
    );
  }

  filtered = [...filtered];
  if (sortMode === "newest") filtered.sort((a, b) => b.timestamp - a.timestamp);
  else if (sortMode === "oldest") filtered.sort((a, b) => a.timestamp - b.timestamp);
  else if (sortMode === "delayed") filtered.sort((a, b) => b.delay - a.delay);

  if (currentIdx >= filtered.length && filtered.length > 0) {
    setCurrentIdx(0);
  }

  const currentOrder = filtered[currentIdx] || null;

  const handlePrev = useCallback(() => {
    if (currentIdx > 0) {
      setDir("right");
      setCurrentIdx((i) => i - 1);
    }
  }, [currentIdx]);

  const handleNext = useCallback(() => {
    if (currentIdx < filtered.length - 1) {
      setDir("left");
      setCurrentIdx((i) => i + 1);
    }
  }, [currentIdx, filtered.length]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (fullscreenOrder) return;
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handlePrev, handleNext, fullscreenOrder]);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status: newStatus }),
    });
    if (res.ok) fetchOrders();
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatFullTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const timeAgo = (ts: number) => {
    const mins = Math.round((Date.now() - ts) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m ago`;
  };

  // Fixed touch handlers: use onTouchStart/onTouchMove/onTouchEnd to prevent scroll interference
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.touches[0].clientX;
    touchMoved.current = false;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    const diff = Math.abs(e.touches[0].clientX - touchStart.current);
    if (diff > 10) touchMoved.current = true;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchMoved.current) return;
    const diff = e.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(diff) > 50) {
      if (diff > 0) handlePrev();
      else handleNext();
    }
  };

  // Generate table number buttons for quick jump
  const tableNumbers = Array.from(
    new Set(filtered.map((o) => o.tableNumber))
  ).sort((a, b) => a - b);

  return (
    <div className="px-3 sm:px-5 py-6 sm:py-8 max-w-7xl mx-auto page-enter">
      {/* === HEADER === */}
      <div className="card-modern-static p-4 sm:p-5 mb-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-stone-800">
              Orders
            </h1>
            <span className="badge-modern bg-red-100 text-red-700 badge-pulse">
              {filtered.length} active
            </span>
          </div>
          <Link
            href="/"
            className="btn-modern btn-ghost px-3 py-1.5 text-sm"
          >
            ← Tables
          </Link>
        </div>
      </div>

      {/* === TOOLBAR === */}
      <div className="bg-white rounded-xl border border-stone-200 p-3 mb-4 flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="relative flex-1 min-w-[140px]">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search table or order..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentIdx(0);
            }}
            className="input-modern pl-9 text-sm"
          />
        </div>
        <select
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as SortMode)}
          className="border border-stone-200 rounded-xl px-3 py-2.5 font-medium text-sm bg-white outline-none focus:border-amber-500"
        >
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
          <option value="delayed">Sort: Delayed</option>
        </select>
        <div className="flex bg-stone-100 rounded-xl p-0.5">
          <button
            onClick={() => setViewMode("grid")}
            className={`px-3 py-1.5 rounded-[10px] text-sm font-medium transition-all ${
              viewMode === "grid" ? "bg-white shadow-sm" : "hover:bg-stone-200"
            }`}
          >
            Grid
          </button>
          <button
            onClick={() => setViewMode("card")}
            className={`px-3 py-1.5 rounded-[10px] text-sm font-medium transition-all ${
              viewMode === "card" ? "bg-white shadow-sm" : "hover:bg-stone-200"
            }`}
          >
            Swipe
          </button>
        </div>
      </div>

      {/* === LOADING === */}
      {loading && (
        <div className="text-center py-20">
          <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin mx-auto mb-3" />
          <p className="font-medium text-stone-400">Loading orders...</p>
        </div>
      )}

      {/* === EMPTY === */}
      {!loading && filtered.length === 0 && (
        <div className="text-center py-20">
          <p className="font-semibold text-2xl text-stone-300">No active orders</p>
          <p className="font-medium text-stone-300 mt-2">
            Orders will appear here automatically
          </p>
        </div>
      )}

      {/* === GRID VIEW === */}
      {viewMode === "grid" && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {filtered.map((order) => (
            <div
              key={order.id}
              className={`card-modern-static p-4 sm:p-5 flex flex-col ${
                order.delay > 5 ? "ring-2 ring-red-200" : ""
              }`}
            >
              {/* Header row */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-stone-800">
                    {order.id}
                  </span>
                  <span
                    className={`badge-modern ${STATUS_BADGE[order.status]}`}
                  >
                    {STATUS_LABELS[order.status]}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-bold text-sm text-stone-400 bg-stone-100 rounded-lg px-2 py-0.5">
                    T{order.tableNumber}
                  </span>
                  <button
                    onClick={() => setFullscreenOrder(order)}
                    className="btn-modern btn-ghost px-2 py-0.5 text-xs"
                    title="View full screen"
                  >
                    ⛶
                  </button>
                </div>
              </div>

              {/* Time */}
              <div className="flex items-center justify-between text-xs font-medium text-stone-400 mb-3">
                <span>{formatTime(order.timestamp)}</span>
                <span>{timeAgo(order.timestamp)}</span>
              </div>

              {/* Delay */}
              {order.delay > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-700 mb-3">
                  ⚠️ {order.delay} min delay
                </div>
              )}

              {/* Items */}
              <div className="flex-1 space-y-1.5 mb-3">
                {order.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between text-sm"
                  >
                    <span className="font-medium text-stone-700 truncate mr-2">
                      {item.dishName} ×{item.quantity}
                    </span>
                    <span className="font-semibold text-stone-500 shrink-0">
                      ₹{item.price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="border-t border-stone-100 pt-3 flex items-center justify-between flex-wrap gap-1.5">
                <span className="font-bold text-lg text-stone-800">
                  ₹{order.total}
                </span>
                <div className="flex gap-1">
                  {STATUS_FLOW.map((s) => (
                    <button
                      key={s}
                      onClick={() => handleStatusChange(order.id, s)}
                      className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center border border-stone-200 transition-colors hover:bg-stone-50 ${
                        order.status === s
                          ? STATUS_BADGE[s].replace("badge", "bg")
                          : "bg-white"
                      }`}
                      title={STATUS_LABELS[s]}
                    >
                      {STATUS_EMOJI[s]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* === SWIPE/CARD VIEW === */}
      {viewMode === "card" && currentOrder && (
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="max-w-lg mx-auto select-none"
        >
          {/* Progress */}
          <div className="text-center font-medium text-sm mb-3 text-stone-400">
            {currentIdx + 1} / {filtered.length}
          </div>

          {/* Card */}
          <div
            key={currentIdx + "-card"}
            className={`card-modern-static p-5 sm:p-6 ${
              currentOrder.delay > 5 ? "ring-2 ring-red-200" : ""
            } ${dir === "left" ? "slide-in-left" : "slide-in-right"}`}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl text-stone-800">
                  {currentOrder.id}
                </span>
                <span
                  className={`badge-modern text-sm ${STATUS_BADGE[currentOrder.status]}`}
                >
                  {STATUS_LABELS[currentOrder.status]}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base text-stone-400 bg-stone-100 rounded-lg px-2.5 py-1">
                  T{currentOrder.tableNumber}
                </span>
                <button
                  onClick={() => setFullscreenOrder(currentOrder)}
                  className="btn-modern btn-secondary px-3 py-1.5 text-xs"
                >
                  Full Screen
                </button>
              </div>
            </div>

            {/* Time */}
            <div className="text-sm font-medium text-stone-400 mb-4">
              {formatFullTime(currentOrder.timestamp)} ({timeAgo(currentOrder.timestamp)})
            </div>

            {/* Delay */}
            {currentOrder.delay > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 text-sm font-semibold text-red-700 mb-4">
                ⚠️ Delayed by {currentOrder.delay} minutes
              </div>
            )}

            {/* Items */}
            <div className="space-y-2 mb-5">
              {currentOrder.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center bg-stone-50 rounded-xl p-3"
                >
                  <span className="font-medium text-stone-700">
                    {item.dishName}{" "}
                    <span className="text-xs text-stone-400">×{item.quantity}</span>
                  </span>
                  <span className="font-bold text-stone-800">
                    ₹{item.price * item.quantity}
                  </span>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="border-t border-stone-200 pt-4 flex justify-between font-bold text-xl mb-5">
              <span className="text-stone-800">Total</span>
              <span className="text-stone-800">₹{currentOrder.total}</span>
            </div>

            {/* Status controls */}
            <div className="grid grid-cols-4 gap-2">
              {STATUS_FLOW.map((s) => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(currentOrder.id, s)}
                  className={`btn-modern text-xs py-2.5 text-center transition-colors ${
                    currentOrder.status === s
                      ? s === "pending"
                        ? "bg-amber-100 text-amber-800"
                        : s === "preparing"
                        ? "bg-orange-100 text-orange-800"
                        : s === "ready"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-stone-100 text-stone-800"
                      : "btn-secondary"
                  }`}
                >
                  {STATUS_EMOJI[s]} {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-5 gap-3">
            <button
              onClick={handlePrev}
              disabled={currentIdx === 0}
              className="btn-modern btn-secondary px-5 py-3 text-lg disabled:opacity-30"
            >
              ←
            </button>
            <div className="flex flex-wrap justify-center gap-1.5">
              {tableNumbers.map((tn) => {
                const idx = filtered.findIndex((o) => o.tableNumber === tn);
                return (
                  <button
                    key={tn}
                    onClick={() => {
                      setDir(idx > currentIdx ? "left" : "right");
                      setCurrentIdx(idx);
                    }}
                    className={`w-8 h-8 rounded-lg text-xs font-bold ${
                      currentOrder.tableNumber === tn
                        ? "bg-amber-500 text-white"
                        : "bg-stone-100 hover:bg-stone-200"
                    }`}
                  >
                    {tn}
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleNext}
              disabled={currentIdx >= filtered.length - 1}
              className="btn-modern btn-secondary px-5 py-3 text-lg disabled:opacity-30"
            >
              →
            </button>
          </div>
        </div>
      )}

      {/* === FULLSCREEN ORDER MODAL === */}
      {fullscreenOrder && (
        <div className="fixed inset-0 z-[100] bg-white flex flex-col no-print">
          {/* Toolbar */}
          <div className="border-b border-stone-200 bg-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-stone-800">{fullscreenOrder.id}</span>
              <span
                className={`badge-modern ${STATUS_BADGE[fullscreenOrder.status]}`}
              >
                {STATUS_LABELS[fullscreenOrder.status]}
              </span>
              <span className="font-bold text-base text-stone-400 ml-2 bg-stone-100 rounded-lg px-2.5 py-0.5">
                Table {fullscreenOrder.tableNumber}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="btn-modern bg-stone-800 text-white px-4 py-2 text-sm rounded-xl hover:bg-stone-700"
              >
                🖨️ Print
              </button>
              <button
                onClick={() => setFullscreenOrder(null)}
                className="btn-modern btn-secondary px-4 py-2 text-sm"
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-2xl mx-auto p-4 sm:p-8 print-area">
              {/* Time */}
              <div className="text-sm font-medium text-stone-400 mb-6">
                Ordered: {formatFullTime(fullscreenOrder.timestamp)} ({timeAgo(fullscreenOrder.timestamp)})
              </div>

              {/* Delay */}
              {fullscreenOrder.delay > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-base font-semibold text-red-700 mb-6">
                  ⚠️ Delayed by {fullscreenOrder.delay} minutes
                </div>
              )}

              {/* Items */}
              <div className="space-y-3 mb-6">
                {fullscreenOrder.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-stone-50 rounded-xl p-4 flex justify-between items-center"
                  >
                    <div>
                      <span className="font-bold text-lg text-stone-800">{item.dishName}</span>
                      <span className="text-base font-medium text-stone-400 ml-2">
                        × {item.quantity}
                      </span>
                    </div>
                    <span className="font-bold text-lg text-stone-800">
                      ₹{item.price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex justify-between items-center text-xl font-bold mb-8">
                <span className="text-stone-800">Grand Total</span>
                <span className="text-stone-800">₹{fullscreenOrder.total}</span>
              </div>

              {/* Status Progress */}
              <div className="border border-stone-200 rounded-xl p-5 mb-6">
                <h3 className="font-semibold text-sm text-stone-500 mb-4 uppercase tracking-wide">Order Progress</h3>
                <div className="flex items-center justify-between">
                  {STATUS_FLOW.map((s, i) => {
                    const orderStatusIdx = STATUS_FLOW.indexOf(fullscreenOrder.status as typeof STATUS_FLOW[number]);
                    const isActive = i <= orderStatusIdx;
                    const isCurrent = i === orderStatusIdx;
                    return (
                      <div key={s} className="flex flex-col items-center gap-2 flex-1">
                        <div
                          className={`status-dot ${isActive ? "active" : ""} ${
                            isCurrent ? "ring-2 ring-amber-200 ring-offset-2" : ""
                          }`}
                        />
                        <span
                          className={`text-[10px] font-medium ${
                            isActive ? "text-stone-700" : "text-stone-300"
                          }`}
                        >
                          {STATUS_LABELS[s]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Status Controls */}
              <div className="no-print">
                <h3 className="font-semibold text-sm text-stone-500 mb-3 uppercase tracking-wide">Update Status</h3>
                <div className="grid grid-cols-4 gap-2">
                  {STATUS_FLOW.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        handleStatusChange(fullscreenOrder.id, s);
                        setFullscreenOrder((prev) =>
                          prev ? { ...prev, status: s } : null
                        );
                      }}
                      className={`btn-modern text-xs sm:text-sm py-3 text-center ${
                        fullscreenOrder.status === s
                          ? s === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : s === "preparing"
                            ? "bg-orange-100 text-orange-800"
                            : s === "ready"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-stone-100 text-stone-800"
                          : "btn-secondary"
                      }`}
                    >
                      {STATUS_EMOJI[s]} {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Print footer */}
              <div className="text-center mt-8 text-xs text-stone-300 font-medium">
                Order #{fullscreenOrder.id} — Generated by QR Grub
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
