/**
 * Monte l'application complète pour les tests e2e :
 * vraie app Express + vrais repositories SQLite (base en mémoire, isolée par test).
 * Seuls les services externes non déterministes sont remplacés : paiement, mail, horloge.
 */
import request from 'supertest';
import { createApp } from '../src/app';
import { openDatabase } from '../src/infrastructure/sqlite/database';
import { SqliteCartRepository } from '../src/infrastructure/sqlite/sqlite-cart.repository';
import { SqliteOrderRepository } from '../src/infrastructure/sqlite/sqlite-order.repository';
import { SqliteProductRepository } from '../src/infrastructure/sqlite/sqlite-product.repository';
import { UuidGenerator } from '../src/infrastructure/system/system';
import type { Product } from '../src/shared/domain/product';
import { FakeClock, FakeMailer, FakePaymentGateway } from './fakes';

export const TEST_CATALOG: readonly Product[] = [
  { id: 'bag', name: 'Sac à dos 30 L', category: 'sacs', priceCents: 60_00, stock: 10 },
  { id: 'lamp', name: 'Lampe frontale', category: 'accessoires', priceCents: 24_50, stock: 30 },
  { id: 'poles', name: 'Bâtons carbone', category: 'accessoires', priceCents: 39_90, stock: 20 },
  { id: 'boots', name: 'Chaussures Trail', category: 'chaussures', priceCents: 89_00, stock: 0 },
  { id: 'tent', name: 'Tente 2 places', category: 'bivouac', priceCents: 299_00, stock: 3 },
];

export async function givenRunningApp(catalog: readonly Product[] = TEST_CATALOG) {
  const db = openDatabase(':memory:');
  const products = new SqliteProductRepository(db);
  for (const product of catalog) await products.save(product);

  const payment = new FakePaymentGateway();
  const mailer = new FakeMailer();
  const clock = new FakeClock(new Date('2026-06-01T10:00:00.000Z'));
  const app = createApp({
    products,
    carts: new SqliteCartRepository(db),
    orders: new SqliteOrderRepository(db),
    payment,
    mailer,
    clock,
    ids: new UuidGenerator(),
  });
  const api = request(app);

  /** Raccourci : crée un panier et y ajoute les produits demandés. */
  async function givenCartWith(items: { productId: string; quantity: number }[]): Promise<string> {
    const created = await api.post('/carts').expect(201);
    const cartId = created.body.cart.id as string;
    for (const item of items) {
      await api.post(`/carts/${cartId}/items`).send(item).expect(200);
    }
    return cartId;
  }

  async function stockOf(productId: string): Promise<number> {
    const res = await api.get('/products');
    const product = (res.body.products as Product[]).find((p) => p.id === productId);
    return product!.stock;
  }

  return { api, payment, mailer, clock, givenCartWith, stockOf };
}
