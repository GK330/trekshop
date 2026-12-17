import { describe, expect, it } from 'vitest';
import type { Order } from '../../shared/domain/order';
import { openDatabase } from './database';
import { SqliteCartRepository } from './sqlite-cart.repository';
import { SqliteOrderRepository } from './sqlite-order.repository';
import { SqliteProductRepository } from './sqlite-product.repository';

/** Tests d'intégration : vérifient le contrat des repositories contre une vraie base SQLite. */
describe('Repositories SQLite (intégration)', () => {
  it('Given un produit enregistré, When je modifie son stock et le relis, Then la mise à jour est persistée (upsert)', async () => {
    // Given
    const repo = new SqliteProductRepository(openDatabase(':memory:'));
    const product = { id: 'bag', name: 'Sac', category: 'sacs', priceCents: 60_00, stock: 10 };
    await repo.save(product);
    // When
    await repo.save({ ...product, stock: 7 });
    // Then
    expect(await repo.findById('bag')).toEqual({ ...product, stock: 7 });
    expect(await repo.findAll()).toHaveLength(1);
  });

  it('Given une base vide, When je cherche un id inconnu, Then chaque repository renvoie null', async () => {
    // Given
    const db = openDatabase(':memory:');
    // When
    const results = await Promise.all([
      new SqliteProductRepository(db).findById('x'),
      new SqliteCartRepository(db).findById('x'),
      new SqliteOrderRepository(db).findById('x'),
    ]);
    // Then
    expect(results).toEqual([null, null, null]);
  });

  it("Given un stock négatif, When je l'enregistre, Then la contrainte CHECK de la base le refuse", async () => {
    // Given
    const repo = new SqliteProductRepository(openDatabase(':memory:'));
    // When
    const action = repo.save({
      id: 'bag',
      name: 'Sac',
      category: 'sacs',
      priceCents: 1,
      stock: -1,
    });
    // Then
    await expect(action).rejects.toThrow(/CHECK constraint failed/);
  });

  it('Given une commande annulée, When je la sauvegarde puis la relis, Then les dates redeviennent des objets Date', async () => {
    // Given
    const repo = new SqliteOrderRepository(openDatabase(':memory:'));
    const order: Order = {
      id: 'order-1',
      cartId: 'cart-1',
      email: 'client@example.com',
      lines: [{ productId: 'bag', productName: 'Sac', unitPriceCents: 60_00, quantity: 1 }],
      totals: {
        itemCount: 1,
        subtotalCents: 60_00,
        discountCents: 0,
        shippingCents: 4_90,
        totalCents: 64_90,
      },
      status: 'CANCELLED',
      transactionId: 'tx-1',
      paidAt: new Date('2026-06-01T10:00:00.000Z'),
      cancelledAt: new Date('2026-06-01T12:00:00.000Z'),
      invoiceSent: true,
    };
    // When
    await repo.save(order);
    const loaded = await repo.findById('order-1');
    // Then
    expect(loaded).toEqual(order);
    expect(loaded?.paidAt).toBeInstanceOf(Date);
  });
});
