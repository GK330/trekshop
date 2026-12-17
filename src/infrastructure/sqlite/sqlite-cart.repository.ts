import type { DatabaseSync } from 'node:sqlite';
import type { Cart } from '../../shared/domain/cart';
import type { CartRepository } from '../../shared/ports';

/** Le panier est stocké en JSON (agrégat lu et écrit d'un bloc). */
export class SqliteCartRepository implements CartRepository {
  constructor(private readonly db: DatabaseSync) {}

  async findById(id: string): Promise<Cart | null> {
    const row = this.db.prepare('SELECT data FROM carts WHERE id = ?').get(id) as
      { data: string } | undefined;
    return row ? (JSON.parse(row.data) as Cart) : null;
  }

  async save(cart: Cart): Promise<void> {
    this.db
      .prepare(
        'INSERT INTO carts (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
      )
      .run(cart.id, JSON.stringify(cart));
  }
}
