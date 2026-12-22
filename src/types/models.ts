export type OrderStatus =
  | 'RECEIVED'
  | 'IN_PROGRESS'
  | 'READY'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethod = 'CASH' | 'PIX' | 'CARD' | 'OTHER';

export type FinancialStatus = 'PENDING' | 'PARTIAL' | 'PAID';

export type ServiceType = 'Barra' | 'Zíper' | 'Ajuste' | 'Reparo' | 'Outro';

export interface Customer {
  id: number;
  name: string;
  phone: string | null;
  notes: string | null;
  created_at: string;
}

export interface CustomerWithStats extends Customer {
  order_count: number;
  pending_amount: number;
}

export interface Order {
  id: number;
  customer_id: number | null;
  customer_alias: string | null;
  status: OrderStatus;
  total_amount: number;
  paid_amount: number;
  due_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  service_type: string;
  description: string;
  quantity: number;
  unit_price: number;
}

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  method: PaymentMethod;
  paid_at: string;
  notes: string | null;
}

export interface OrderListItem extends Order {
  customer_name: string | null;
  customer_phone: string | null;
  items_summary: string;
  items_count: number;
}

export interface OrderDetails extends Order {
  customer_name: string | null;
  customer_phone: string | null;
  items: OrderItem[];
  payments: Payment[];
}

export interface DashboardSummary {
  dueTodayOrOverdueCount: number;
  inProgressCount: number;
  readyCount: number;
  deliveredTodayCount: number;
  monthReceivedCents: number;
  monthPendingCents: number;
  urgentOrders: OrderListItem[];
}

export interface PaymentWithOrder extends Payment {
  customer_name: string | null;
  customer_alias: string | null;
}

export interface MethodBreakdown {
  method: PaymentMethod;
  total_cents: number;
  percentage: number;
}

export interface FinancialSummary {
  receivedCents: number;
  pendingCents: number;
  byMethod: MethodBreakdown[];
  recentPayments: PaymentWithOrder[];
  pendingOrders: OrderListItem[];
}
