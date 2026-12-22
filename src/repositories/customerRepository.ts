import { getDb } from '../db/client';
import { Customer, CustomerWithStats } from '../types/models';
import { nowTimestampISO } from '../utils/dates';

export const customerRepository = {
  async findAll(search?: string): Promise<CustomerWithStats[]> {
    const db = await getDb();
    const term = search?.trim() ? `%${search.trim()}%` : null;

    const query = `
      SELECT
        c.*,
        COUNT(DISTINCT o.id) AS order_count,
        COALESCE(
          SUM(
            CASE
              WHEN o.status != 'CANCELLED' AND o.total_amount > o.paid_amount
              THEN o.total_amount - o.paid_amount
              ELSE 0
            END
          ),
          0
        ) AS pending_amount
      FROM customers c
      LEFT JOIN orders o ON o.customer_id = c.id
      ${term ? 'WHERE c.name LIKE ? OR c.phone LIKE ?' : ''}
      GROUP BY c.id
      ORDER BY c.name COLLATE NOCASE ASC
    `;

    return term
      ? db.getAllAsync<CustomerWithStats>(query, [term, term])
      : db.getAllAsync<CustomerWithStats>(query);
  },

  async findById(id: number): Promise<Customer | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<Customer>(
      'SELECT * FROM customers WHERE id = ?',
      [id]
    );
    return row ?? null;
  },

  async create(input: {
    name: string;
    phone?: string | null;
    notes?: string | null;
  }): Promise<Customer> {
    const db = await getDb();
    const createdAt = nowTimestampISO();
    const cleanPhone = input.phone ? input.phone.replace(/\D/g, '') : null;

    const result = await db.runAsync(
      'INSERT INTO customers (name, phone, notes, created_at) VALUES (?, ?, ?, ?)',
      [input.name.trim(), cleanPhone || null, input.notes?.trim() || null, createdAt]
    );

    const created = await this.findById(result.lastInsertRowId);
    if (!created) {
      throw new Error('Falha ao recuperar cliente criado.');
    }
    return created;
  },

  async update(
    id: number,
    input: { name: string; phone?: string | null; notes?: string | null }
  ): Promise<void> {
    const db = await getDb();
    const cleanPhone = input.phone ? input.phone.replace(/\D/g, '') : null;
    await db.runAsync(
      'UPDATE customers SET name = ?, phone = ?, notes = ? WHERE id = ?',
      [input.name.trim(), cleanPhone || null, input.notes?.trim() || null, id]
    );
  },

  async delete(id: number): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM customers WHERE id = ?', [id]);
  },
};
