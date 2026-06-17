"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { tables } from "@/lib/data";
import { TableCard, LargeTableCard } from "@/components/TableCard";

export default function Home() {
  const [search, setSearch] = useState("");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [dir, setDir] = useState<"left" | "right">("left");
  const touchStart = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const filtered = tables.filter(
    (t) =>
      t.label.toLowerCase().includes(search.toLowerCase()) ||
      t.id.toLowerCase().includes(search.toLowerCase())
  );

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

  // Keyboard support
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handlePrev, handleNext]);

  // Reset index when filtered changes
  useEffect(() => {
    if (currentIdx >= filtered.length) setCurrentIdx(0);
  }, [filtered.length, currentIdx]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = e.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(diff) > 50) {
      if (diff > 0) handlePrev();
      else handleNext();
    }
  };

  return (
    <div className="px-3 sm:px-5 py-6 sm:py-10 max-w-6xl mx-auto page-enter">
      {/* Hero */}
      <div className="text-center mb-8 sm:mb-12">
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-stone-800 leading-tight">
          Scan & Order
        </h1>
        <p className="mt-3 text-base sm:text-lg text-stone-400 font-medium">
          Scan a QR code at your table to start ordering
        </p>
      </div>

      {/* Search */}
      <div className="max-w-md mx-auto mb-6">
        <div className="relative">
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-300"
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
            placeholder="Search table name or number..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentIdx(0);
            }}
            className="input-modern pl-11"
          />
        </div>
      </div>

      {/* Desktop: Grid */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-16">
            <p className="font-semibold text-xl text-stone-300">
              No tables found
            </p>
          </div>
        )}
        {filtered.map((table) => (
          <TableCard key={table.id} table={table} />
        ))}
      </div>

      {/* Mobile: Swipeable */}
      <div className="sm:hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="font-semibold text-lg text-stone-300">
              No tables found
            </p>
          </div>
        ) : (
          <>
            {/* Indicator dots */}
            <div className="flex justify-center gap-2 mb-5">
              {filtered.map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setDir(i > currentIdx ? "left" : "right");
                    setCurrentIdx(i);
                  }}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-200 ${
                    i === currentIdx
                      ? "bg-amber-500 scale-125"
                      : "bg-stone-200 hover:bg-stone-300"
                  }`}
                />
              ))}
            </div>

            {/* Swipeable container */}
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="select-none"
            >
              <div
                key={currentIdx + "-card"}
                className={dir === "left" ? "slide-in-left" : "slide-in-right"}
              >
                <LargeTableCard table={filtered[currentIdx]} />
              </div>
            </div>

            {/* Nav arrows */}
            <div className="flex items-center justify-between mt-5 gap-4">
              <button
                onClick={handlePrev}
                disabled={currentIdx === 0}
                className="btn-modern btn-secondary px-5 py-3 text-lg disabled:opacity-30"
              >
                ←
              </button>
              <span className="font-semibold text-sm text-stone-400">
                {filtered[currentIdx]?.label}
              </span>
              <button
                onClick={handleNext}
                disabled={currentIdx >= filtered.length - 1}
                className="btn-modern btn-secondary px-5 py-3 text-lg disabled:opacity-30"
              >
                →
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
