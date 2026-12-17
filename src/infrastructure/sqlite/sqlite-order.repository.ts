import type { DatabaseSync } from 'node:sqlite';
import type { Order } from '../../shared/domain/order';
import type { OrderRepository } from '../../shared/ports';

type StoredOrder = Omit<Order, 'paidAt' | 'cancelledAt'> & {
  paidAt: string;
  cancelledAt: string | null;
};

/** La commande est stockée en JSON ; les dates sont sérialisées en ISO 8601. */
export class SqliteOrderRepository implements OrderRepository {
  constructor(private readonly db: DatabaseSync) {}

  async findById(id: string): Promise<Order | null> {
    const row = this.db.prepare('SELECT data FROM orders WHERE id = ?').get(id) as
      { data: string } | undefined;
    if (!row) return null;
    const stored = JSON.parse(row.data) as StoredOrder;
    return {
      ...stored,
      paidAt: new Date(stored.paidAt),
      cancelledAt: stored.cancelledAt ? new Date(stored.cancelledAt) : null,
    };
  }

  async save(order: Order): Promise<void> {
    this.db
      .prepare(
        'INSERT INTO orders (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
      )
      .run(order.id, JSON.stringify(order));
  }
}
