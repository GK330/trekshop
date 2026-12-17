import { describe, expect, it } from 'vitest';
import { givenRunningApp } from '../../../test/e2e-app';
import { HOUR_MS } from '../../../test/fakes';

const PAY = { email: 'client@example.com', paymentToken: 'tok' };

async function givenPaidOrder() {
  const app = await givenRunningApp();
  const cartId = await app.givenCartWith([{ productId: 'bag', quantity: 2 }]);
  const paid = await app.api.post(`/carts/${cartId}/checkout`).send(PAY).expect(201);
  return { ...app, orderId: paid.body.order.id as string };
}

describe('POST /orders/:id/cancel (e2e)', () => {
  it("R9 - Given une commande payée il y a 23 h, When je l'annule, Then 200 CANCELLED et le stock est remis", async () => {
    // Given
    const { api, clock, orderId, stockOf } = await givenPaidOrder();
    expect(await stockOf('bag')).toBe(8);
    clock.advanceBy(23 * HOUR_MS);
    // When
    const res = await api.post(`/orders/${orderId}/cancel`);
    // Then
    expect(res.status).toBe(200);
    expect(res.body.order.status).toBe('CANCELLED');
    expect(await stockOf('bag')).toBe(10);
  });

  it("R9 - Given une commande payée il y a 25 h, When je l'annule, Then 422 CANCELLATION_WINDOW_EXPIRED et le stock reste décrémenté", async () => {
    // Given
    const { api, clock, orderId, stockOf } = await givenPaidOrder();
    clock.advanceBy(25 * HOUR_MS);
    // When
    const res = await api.post(`/orders/${orderId}/cancel`);
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('CANCELLATION_WINDOW_EXPIRED');
    expect(await stockOf('bag')).toBe(8);
  });

  it("Given une commande déjà annulée, When je l'annule à nouveau, Then 422 ORDER_ALREADY_CANCELLED", async () => {
    // Given
    const { api, orderId } = await givenPaidOrder();
    await api.post(`/orders/${orderId}/cancel`).expect(200);
    // When
    const res = await api.post(`/orders/${orderId}/cancel`);
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('ORDER_ALREADY_CANCELLED');
  });

  it("Given une commande inexistante, When je l'annule, Then 404 ORDER_NOT_FOUND", async () => {
    // Given
    const { api } = await givenRunningApp();
    // When
    const res = await api.post('/orders/inconnue/cancel');
    // Then
    expect(res.status).toBe(404);
  });
});
