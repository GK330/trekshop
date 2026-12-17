import type { DatabaseSync } from 'node:sqlite';
import type { Product } from '../../shared/domain/product';
import type { ProductRepository } from '../../shared/ports';

interface ProductRow {
  id: string;
  name: string;
  category: string;
  price_cents: number;
  stock: number;
}

export class SqliteProductRepository implements ProductRepository {
  constructor(private readonly db: DatabaseSync) {}

  async findAll(): Promise<Product[]> {
    const rows = this.db
      .prepare('SELECT * FROM products ORDER BY id')
      .all() as unknown as ProductRow[];
    return rows.map(toProduct);
  }

  async findById(id: string): Promise<Product | null> {
    const row = this.db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
      ProductRow | undefined;
    return row ? toProduct(row) : null;
  }

  async save(product: Product): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO products (id, name, category, price_cents, stock) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, category = excluded.category,
           price_cents = excluded.price_cents, stock = excluded.stock`,
      )
      .run(product.id, product.name, product.category, product.priceCents, product.stock);
  }
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    priceCents: row.price_cents,
    stock: row.stock,
  };
}
