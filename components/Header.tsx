"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Header() {
  const path = usePathname();
  const isHome = path === "/";

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group shrink-0">
          <div className="bg-amber-500 rounded-lg px-2.5 py-1.5 transition-colors group-hover:bg-amber-600">
            <span className="font-black text-white text-sm tracking-tight">
              QR
            </span>
          </div>
          <span className="font-bold text-lg tracking-tight text-stone-800">
            Grub
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/"
            className={`btn-modern px-3 sm:px-4 py-1.5 sm:py-2 text-sm ${
              isHome ? "btn-primary" : "btn-ghost"
            }`}
          >
            Tables
          </Link>
        </nav>
      </div>
    </header>
  );
}
