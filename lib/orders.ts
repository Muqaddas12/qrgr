import { Order, OrderStatus } from "./types";

// In-memory order store (replaced by DB in production)
let orders: Order[] = [];
let orderCounter = 0;

export function createOrder(
  tableId: string,
  tableNumber: number,
  items: { dishName: string; price: number; quantity: number }[]
): Order {
  // Archive any active orders for this table
  orders.forEach((o) => {
    if (
      o.tableId === tableId &&
      o.status !== "archived" &&
      o.status !== "delivered"
    ) {
      o.status = "archived";
    }
  });

  orderCounter++;
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order: Order = {
    id: `ORD-${String(orderCounter).padStart(4, "0")}`,
    tableId,
    tableNumber,
    items,
    total,
    status: "pending",
    timestamp: Date.now(),
    delay: 0,
  };
  orders.push(order);
  return order;
}

export function getAllOrders(): Order[] {
  return [...orders].reverse();
}

export function getOrdersByTable(tableId: string): Order[] {
  return orders.filter((o) => o.tableId === tableId).reverse();
}

export function getActiveOrderByTable(tableId: string): Order | null {
  const active = orders.find(
    (o) =>
      o.tableId === tableId &&
      o.status !== "archived" &&
      o.status !== "delivered"
  );
  return active || null;
}

export function getOrderById(id: string): Order | undefined {
  return orders.find((o) => o.id === id);
}

export function updateOrderStatus(
  id: string,
  status: OrderStatus
): Order | null {
  const order = orders.find((o) => o.id === id);
  if (!order) return null;
  order.status = status;
  return order;
}

// Simulate delay calculation - in production this would be real-time tracking
export function recalculateDelays() {
  const now = Date.now();
  for (const order of orders) {
    if (order.status === "pending" || order.status === "preparing") {
      const elapsedMinutes = (now - order.timestamp) / 60000;
      order.delay = Math.max(0, Math.round(elapsedMinutes - 15)); // 15 min expected
    } else if (order.status === "archived" || order.status === "delivered") {
      order.delay = 0;
    }
  }
}
