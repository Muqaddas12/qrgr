import { NextRequest, NextResponse } from "next/server";
import {
  createOrder,
  getAllOrders,
  getActiveOrderByTable,
  updateOrderStatus,
  recalculateDelays,
} from "@/lib/orders";

export async function GET(request: NextRequest) {
  recalculateDelays();
  const { searchParams } = new URL(request.url);
  const tableId = searchParams.get("tableId");

  if (tableId) {
    const order = getActiveOrderByTable(tableId);
    return NextResponse.json({ order });
  }

  const orders = getAllOrders();
  return NextResponse.json({ orders });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tableId, tableNumber, items } = body;

    if (!tableId || !tableNumber || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Invalid order data. Need tableId, tableNumber, and items array." },
        { status: 400 }
      );
    }

    const order = createOrder(tableId, tableNumber, items);
    return NextResponse.json({ order, success: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId, status } = body;

    if (!orderId || !status) {
      return NextResponse.json(
        { error: "Need orderId and status" },
        { status: 400 }
      );
    }

    const validStatuses = ["pending", "preparing", "ready", "delivered", "archived"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    const updated = updateOrderStatus(orderId, status);
    if (!updated) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
