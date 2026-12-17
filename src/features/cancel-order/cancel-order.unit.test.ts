import { describe, expect, it } from 'vitest';
import {
  aCartLine,
  aProduct,
  FakeClock,
  FakePaymentGateway,
  HOUR_MS,
  InMemoryOrderRepository,
  InMemoryProductRepository,
} from '../../../test/fakes';
import type { Order } from '../../shared/domain/order';
import { CancelOrderUseCase } from './cancel-order.use-case';

const PAID_AT = new Date('2026-06-01T10:00:00.000Z');

function aPaidOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'order-1',
    cartId: 'cart-1',
    email: 'client@example.com',
    lines: [aCartLine({ productId: 'bag', unitPriceCents: 60_00, quantity: 2 })],
    totals: {
      itemCount: 2,
      subtotalCents: 120_00,
      discountCents: 0,
      shippingCents: 0,
      totalCents: 120_00,
    },
    status: 'PAID',
    transactionId: 'tx-1',
    paidAt: PAID_AT,
    cancelledAt: null,
    invoiceSent: true,
    ...overrides,
  };
}

/** Given commun : une commande de 2 sacs payée à PAID_AT, stock restant 8. */
function setup(order: Order = aPaidOrder()) {
  const orders = new InMemoryOrderRepository([order]);
  const products = new InMemoryProductRepository([aProduct({ id: 'bag', stock: 8 })]);
  const payment = new FakePaymentGateway();
  const clock = new FakeClock(PAID_AT);
  const cancelOrder = new CancelOrderUseCase(orders, products, payment, clock);
  return { orders, products, payment, clock, cancelOrder };
}

describe('CancelOrder', () => {
  describe('R9 - annulable dans les 24 h, stock remis', () => {
    it("Given une commande payée il y a 2 h, When je l'annule, Then elle est CANCELLED, remboursée et le stock est remis", async () => {
      // Given
      const { products, payment, clock, cancelOrder } = setup();
      clock.advanceBy(2 * HOUR_MS);
      // When
      const order = await cancelOrder.execute({ orderId: 'order-1' });
      // Then
      expect(order.status).toBe('CANCELLED');
      expect(order.cancelledAt).toEqual(new Date(PAID_AT.getTime() + 2 * HOUR_MS));
      expect(products.stockOf('bag')).toBe(10);
      expect(payment.refunds).toEqual([{ transactionId: 'tx-1', amountCents: 120_00 }]);
    });

    it("Given une commande payée il y a exactement 24 h, When je l'annule, Then l'annulation est acceptée (borne incluse)", async () => {
      // Given
      const { clock, cancelOrder } = setup();
      clock.advanceBy(24 * HOUR_MS);
      // When
      const order = await cancelOrder.execute({ orderId: 'order-1' });
      // Then
      expect(order.status).toBe('CANCELLED');
    });

    it("Given une commande payée il y a 24 h et 1 ms, When je l'annule, Then CANCELLATION_WINDOW_EXPIRED et le stock ne bouge pas", async () => {
      // Given
      const { products, payment, clock, cancelOrder } = setup();
      clock.advanceBy(24 * HOUR_MS + 1);
      // When
      const action = cancelOrder.execute({ orderId: 'order-1' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CANCELLATION_WINDOW_EXPIRED' });
      expect(products.stockOf('bag')).toBe(8);
      expect(payment.refunds).toHaveLength(0);
    });
  });

  describe("Scénarios d'erreur", () => {
    it("Given une commande déjà annulée, When je l'annule à nouveau, Then ORDER_ALREADY_CANCELLED et le stock n'est pas remis deux fois", async () => {
      // Given
      const { products, cancelOrder } = setup(aPaidOrder({ status: 'CANCELLED' }));
      // When
      const action = cancelOrder.execute({ orderId: 'order-1' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'ORDER_ALREADY_CANCELLED' });
      expect(products.stockOf('bag')).toBe(8);
    });

    it("Given un remboursement qui échoue, When j'annule, Then REFUND_FAILED, la commande reste PAID et le stock ne bouge pas", async () => {
      // Given
      const { orders, products, payment, cancelOrder } = setup();
      payment.willFailRefund();
      // When
      const action = cancelOrder.execute({ orderId: 'order-1' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'REFUND_FAILED' });
      expect((await orders.findById('order-1'))?.status).toBe('PAID');
      expect(products.stockOf('bag')).toBe(8);
    });

    it("Given une commande inexistante, When je l'annule, Then ORDER_NOT_FOUND", async () => {
      // Given
      const { cancelOrder } = setup();
      // When
      const action = cancelOrder.execute({ orderId: 'nope' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'ORDER_NOT_FOUND' });
    });
  });
});
