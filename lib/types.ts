export interface Dish {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image?: string;
  available: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  dishes: Dish[];
}

export interface CartItem {
  dish: Dish;
  quantity: number;
}

export interface TableInfo {
  id: string;
  number: number;
  label: string;
}

export interface OrderItem {
  dishName: string;
  price: number;
  quantity: number;
}

export type OrderStatus = "pending" | "preparing" | "ready" | "delivered" | "archived";

export interface Order {
  id: string;
  tableId: string;
  tableNumber: number;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  timestamp: number;
  delay: number;
}
