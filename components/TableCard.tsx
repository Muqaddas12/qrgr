"use client";

import { TableInfo } from "@/lib/types";
import QrCode from "./QrCode";

function TableCardContent({
  table,
  large,
}: {
  table: TableInfo;
  large?: boolean;
}) {
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";
  const menuUrl = `${origin}/menu/${table.id}`;
  const qrSize = large ? 180 : 120;

  return (
    <div className="card-modern p-5 sm:p-6 flex flex-col items-center gap-4 text-center">
      <div className="inline-flex items-center gap-2 bg-amber-50 rounded-full px-4 py-2 border border-amber-200">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
        <span className="font-bold text-sm sm:text-base text-stone-800">
          {table.label}
        </span>
      </div>

      <div className="bg-white rounded-xl p-3 border border-stone-100 shadow-sm w-full flex items-center justify-center">
        <QrCode url={menuUrl} size={qrSize} />
      </div>

      <a
        href={menuUrl}
        className="text-xs text-stone-400 hover:text-amber-600 font-medium transition-colors truncate max-w-full"
      >
        {menuUrl}
      </a>
    </div>
  );
}

export function TableCard({ table }: { table: TableInfo }) {
  return <TableCardContent table={table} />;
}

export function LargeTableCard({ table }: { table: TableInfo }) {
  return <TableCardContent table={table} large />;
}
