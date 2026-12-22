import { getDb } from '../db/client';
import {
  OrderDetails,
  OrderItem,
  OrderListItem,
  OrderStatus,
  Payment,
  PaymentMethod,
} from '../types/models';
import { getTodayISO, nowTimestampISO } from '../utils/dates';

export type OrderFilterType =
  | 'ALL'
  | 'OVERDUE'
  | 'RECEIVED'
  | 'IN_PROGRESS'
  | 'READY'
  | 'DELIVERED'
  | 'PENDING_PAYMENT';

export interface CreateOrderInput {
  customer_id?: number | null;
  customer_alias?: string | null;
  due_date: string;
  notes?: string | null;
  items: Array<{
    service_type: string;
    description: string;
    quantity: number;
    unit_price: number;
  }>;
  initial_payment?: {
    amount: number;
    method: PaymentMethod;
    notes?: string | null;
  } | null;
}

export const orderRepository = {
  async getNextOrderNumber(): Promise<number> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ seq: number }>(
      "SELECT seq FROM sqlite_sequence WHERE name = 'orders'"
    );
    return (row?.seq ?? 0) + 1;
  },

  async findAll(params?: {
    filter?: OrderFilterType;
    search?: string;
    customerId?: number;
  }): Promise<OrderListItem[]> {
    const db = await getDb();
    const today = getTodayISO();
    const conditions: string[] = [];
    const args: (string | number)[] = [];

    if (params?.customerId) {
      conditions.push('o.customer_id = ?');
      args.push(params.customerId);
    }

    switch (params?.filter) {
      case 'OVERDUE':
        conditions.push("o.due_date < ? AND o.status NOT IN ('DELIVERED', 'CANCELLED')");
        args.push(today);
        break;
      case 'RECEIVED':
        conditions.push("o.status = 'RECEIVED'");
        break;
      case 'IN_PROGRESS':
        conditions.push("o.status = 'IN_PROGRESS'");
        break;
      case 'READY':
        conditions.push("o.status = 'READY'");
        break;
      case 'DELIVERED':
        conditions.push("o.status = 'DELIVERED'");
        break;
      case 'PENDING_PAYMENT':
        conditions.push("o.status != 'CANCELLED' AND o.paid_amount < o.total_amount");
        break;
    }

    if (params?.search?.trim()) {
      const raw = params.search.trim();
      const numMatch = raw.replace(/^#/, '');
      const like = `%${raw}%`;
      if (/^\d+$/.test(numMatch)) {
        conditions.push(
          '(o.id = ? OR c.name LIKE ? OR o.customer_alias LIKE ? OR EXISTS (SELECT 1 FROM order_items oi2 WHERE oi2.order_id = o.id AND (oi2.description LIKE ? OR oi2.service_type LIKE ?)))'
        );
        args.push(parseInt(numMatch, 10), like, like, like, like);
      } else {
        conditions.push(
          '(c.name LIKE ? OR o.customer_alias LIKE ? OR EXISTS (SELECT 1 FROM order_items oi2 WHERE oi2.order_id = o.id AND (oi2.description LIKE ? OR oi2.service_type LIKE ?)))'
        );
        args.push(like, like, like, like);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT
        o.*,
        c.name AS customer_name,
        c.phone AS customer_phone,
        COALESCE(GROUP_CONCAT(oi.service_type || ': ' || oi.description, ' • '), '') AS items_summary,
        COUNT(oi.id) AS items_count
      FROM orders o
      LEFT JOIN customers c ON c.id = o.customer_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
      ${whereClause}
      GROUP BY o.id
      ORDER BY
        CASE WHEN o.status IN ('DELIVERED', 'CANCELLED') THEN 1 ELSE 0 END ASC,
        o.due_date ASC,
        o.id DESC
    `;

    return db.getAllAsync<OrderListItem>(query, args);
  },

  async findById(id: number): Promise<OrderDetails | null> {
    const db = await getDb();
    const order = await db.getFirstAsync<
      OrderDetails & { customer_name: string | null; customer_phone: string | null }
    >(
      `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
       WHERE o.id = ?`,
      [id]
    );

    if (!order) return null;

    const [items, payments] = await Promise.all([
      db.getAllAsync<OrderItem>(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
        [id]
      ),
      db.getAllAsync<Payment>(
        'SELECT * FROM payments WHERE order_id = ? ORDER BY paid_at DESC, id DESC',
        [id]
      ),
    ]);

    return {
      ...order,
      items,
      payments,
    };
  },

  async createWithItems(input: CreateOrderInput): Promise<number> {
    const db = await getDb();
    const now = nowTimestampISO();
    const totalAmount = input.items.reduce(
      (sum, item) => sum + item.quantity * item.unit_price,
      0
    );
    const initialPaid =
      input.initial_payment && input.initial_payment.amount > 0
        ? input.initial_payment.amount
        : 0;

    let createdOrderId = 0;

    await db.withTransactionAsync(async () => {
      const orderResult = await db.runAsync(
        `INSERT INTO orders (
          customer_id, customer_alias, status, total_amount, paid_amount,
          due_date, notes, created_at, updated_at
        ) VALUES (?, ?, 'RECEIVED', ?, ?, ?, ?, ?, ?)`,
        [
          input.customer_id ?? null,
          input.customer_alias?.trim() || null,
          totalAmount,
          initialPaid,
          input.due_date,
          input.notes?.trim() || null,
          now,
          now,
        ]
      );

      createdOrderId = orderResult.lastInsertRowId;

      for (const item of input.items) {
        await db.runAsync(
          `INSERT INTO order_items (order_id, service_type, description, quantity, unit_price)
           VALUES (?, ?, ?, ?, ?)`,
          [
            createdOrderId,
            item.service_type,
            item.description.trim(),
            item.quantity,
            item.unit_price,
          ]
        );
      }

      if (input.initial_payment && input.initial_payment.amount > 0) {
        await db.runAsync(
          `INSERT INTO payments (order_id, amount, method, paid_at, notes)
           VALUES (?, ?, ?, ?, ?)`,
          [
            createdOrderId,
            input.initial_payment.amount,
            input.initial_payment.method,
            now,
            input.initial_payment.notes?.trim() || 'Sinal / Entrada',
          ]
        );
      }
    });

    return createdOrderId;
  },

  async updateStatus(id: number, status: OrderStatus): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'UPDATE orders SET status = ?, updated_at = ? WHERE id = ?',
      [status, nowTimestampISO(), id]
    );
  },

  async updateOrderItemsAndDetails(
    id: number,
    input: {
      due_date: string;
      notes?: string | null;
      items: Array<{
        service_type: string;
        description: string;
        quantity: number;
        unit_price: number;
      }>;
    }
  ): Promise<void> {
    const db = await getDb();
    const totalAmount = input.items.reduce(
      (sum, item) => sum + item.quantity * item.unit_price,
      0
    );

    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM order_items WHERE order_id = ?', [id]);
      for (const item of input.items) {
        await db.runAsync(
          `INSERT INTO order_items (order_id, service_type, description, quantity, unit_price)
           VALUES (?, ?, ?, ?, ?)`,
          [id, item.service_type, item.description.trim(), item.quantity, item.unit_price]
        );
      }
      await db.runAsync(
        'UPDATE orders SET total_amount = ?, due_date = ?, notes = ?, updated_at = ? WHERE id = ?',
        [totalAmount, input.due_date, input.notes?.trim() || null, nowTimestampISO(), id]
      );
    });
  },

  async addPayment(input: {
    order_id: number;
    amount: number;
    method: PaymentMethod;
    notes?: string | null;
  }): Promise<void> {
    const db = await getDb();
    const now = nowTimestampISO();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO payments (order_id, amount, method, paid_at, notes)
         VALUES (?, ?, ?, ?, ?)`,
        [
          input.order_id,
          input.amount,
          input.method,
          now,
          input.notes?.trim() || null,
        ]
      );

      const sumRow = await db.getFirstAsync<{ total_paid: number }>(
        'SELECT COALESCE(SUM(amount), 0) AS total_paid FROM payments WHERE order_id = ?',
        [input.order_id]
      );

      await db.runAsync(
        'UPDATE orders SET paid_amount = ?, updated_at = ? WHERE id = ?',
        [sumRow?.total_paid ?? 0, now, input.order_id]
      );
    });
  },

  async removePayment(paymentId: number, orderId: number): Promise<void> {
    const db = await getDb();
    const now = nowTimestampISO();

    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM payments WHERE id = ?', [paymentId]);

      const sumRow = await db.getFirstAsync<{ total_paid: number }>(
        'SELECT COALESCE(SUM(amount), 0) AS total_paid FROM payments WHERE order_id = ?',
        [orderId]
      );

      await db.runAsync(
        'UPDATE orders SET paid_amount = ?, updated_at = ? WHERE id = ?',
        [sumRow?.total_paid ?? 0, now, orderId]
      );
    });
  },
};
