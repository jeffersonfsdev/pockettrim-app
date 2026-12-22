import { getDb } from '../db/client';
import {
  DashboardSummary,
  FinancialSummary,
  MethodBreakdown,
  OrderListItem,
  PaymentMethod,
  PaymentWithOrder,
} from '../types/models';
import {
  addDaysFromTodayISO,
  getCurrentMonthRange,
  getTodayISO,
} from '../utils/dates';

export const dashboardRepository = {
  async getDashboardSummary(): Promise<DashboardSummary> {
    const db = await getDb();
    const today = getTodayISO();
    const tomorrow = addDaysFromTodayISO(1);
    const { start, end } = getCurrentMonthRange();

    const [
      dueRow,
      inProgressRow,
      readyRow,
      deliveredTodayRow,
      monthReceivedRow,
      monthPendingRow,
      urgentOrders,
    ] = await Promise.all([
      db.getFirstAsync<{ count: number }>(
        "SELECT COUNT(*) AS count FROM orders WHERE due_date <= ? AND status NOT IN ('DELIVERED', 'CANCELLED')",
        [today]
      ),
      db.getFirstAsync<{ count: number }>(
        "SELECT COUNT(*) AS count FROM orders WHERE status = 'IN_PROGRESS'"
      ),
      db.getFirstAsync<{ count: number }>(
        "SELECT COUNT(*) AS count FROM orders WHERE status = 'READY'"
      ),
      db.getFirstAsync<{ count: number }>(
        "SELECT COUNT(*) AS count FROM orders WHERE status = 'DELIVERED' AND substr(updated_at, 1, 10) = ?",
        [today]
      ),
      db.getFirstAsync<{ total: number }>(
        'SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE substr(paid_at, 1, 10) BETWEEN ? AND ?',
        [start, end]
      ),
      db.getFirstAsync<{ total: number }>(
        "SELECT COALESCE(SUM(total_amount - paid_amount), 0) AS total FROM orders WHERE status != 'CANCELLED' AND total_amount > paid_amount"
      ),
      db.getAllAsync<OrderListItem>(
        `SELECT
          o.*,
          c.name AS customer_name,
          c.phone AS customer_phone,
          COALESCE(GROUP_CONCAT(oi.service_type || ': ' || oi.description, ' • '), '') AS items_summary,
          COUNT(oi.id) AS items_count
        FROM orders o
        LEFT JOIN customers c ON c.id = o.customer_id
        LEFT JOIN order_items oi ON oi.order_id = o.id
        WHERE o.due_date <= ? AND o.status NOT IN ('DELIVERED', 'CANCELLED')
        GROUP BY o.id
        ORDER BY o.due_date ASC, o.id ASC
        LIMIT 8`,
        [tomorrow]
      ),
    ]);

    return {
      dueTodayOrOverdueCount: dueRow?.count ?? 0,
      inProgressCount: inProgressRow?.count ?? 0,
      readyCount: readyRow?.count ?? 0,
      deliveredTodayCount: deliveredTodayRow?.count ?? 0,
      monthReceivedCents: monthReceivedRow?.total ?? 0,
      monthPendingCents: monthPendingRow?.total ?? 0,
      urgentOrders,
    };
  },

  async getFinancialSummary(
    startDate: string,
    endDate: string
  ): Promise<FinancialSummary> {
    const db = await getDb();

    const [receivedRow, pendingRow, methodRows, recentPayments, pendingOrders] =
      await Promise.all([
        db.getFirstAsync<{ total: number }>(
          'SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE substr(paid_at, 1, 10) BETWEEN ? AND ?',
          [startDate, endDate]
        ),
        db.getFirstAsync<{ total: number }>(
          "SELECT COALESCE(SUM(total_amount - paid_amount), 0) AS total FROM orders WHERE status != 'CANCELLED' AND total_amount > paid_amount"
        ),
        db.getAllAsync<{ method: PaymentMethod; total_cents: number }>(
          `SELECT method, COALESCE(SUM(amount), 0) AS total_cents
           FROM payments
           WHERE substr(paid_at, 1, 10) BETWEEN ? AND ?
           GROUP BY method`,
          [startDate, endDate]
        ),
        db.getAllAsync<PaymentWithOrder>(
          `SELECT
            p.*,
            c.name AS customer_name,
            o.customer_alias AS customer_alias
           FROM payments p
           JOIN orders o ON o.id = p.order_id
           LEFT JOIN customers c ON c.id = o.customer_id
           WHERE substr(p.paid_at, 1, 10) BETWEEN ? AND ?
           ORDER BY p.paid_at DESC, p.id DESC
           LIMIT 30`,
          [startDate, endDate]
        ),
        db.getAllAsync<OrderListItem>(
          `SELECT
            o.*,
            c.name AS customer_name,
            c.phone AS customer_phone,
            COALESCE(GROUP_CONCAT(oi.service_type || ': ' || oi.description, ' • '), '') AS items_summary,
            COUNT(oi.id) AS items_count
          FROM orders o
          LEFT JOIN customers c ON c.id = o.customer_id
          LEFT JOIN order_items oi ON oi.order_id = o.id
          WHERE o.status != 'CANCELLED' AND o.total_amount > o.paid_amount
          GROUP BY o.id
          ORDER BY o.due_date ASC, o.id DESC`,
          []
        ),
      ]);

    const receivedCents = receivedRow?.total ?? 0;
    const methods: PaymentMethod[] = ['PIX', 'CASH', 'CARD'];
    const byMethod: MethodBreakdown[] = methods.map((m) => {
      const found = methodRows.find((r) => r.method === m);
      const total = found?.total_cents ?? 0;
      const pct = receivedCents > 0 ? Math.round((total / receivedCents) * 100) : 0;
      return {
        method: m,
        total_cents: total,
        percentage: pct,
      };
    });

    return {
      receivedCents,
      pendingCents: pendingRow?.total ?? 0,
      byMethod,
      recentPayments,
      pendingOrders,
    };
  },
};
