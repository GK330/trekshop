import { describe, expect, it } from 'vitest';
import { givenRunningApp } from '../../../test/e2e-app';

const PAY = { email: 'client@example.com', paymentToken: 'tok' };

describe('POST /carts/:id/checkout (e2e)', () => {
  it('R5 - Given un panier rempli, When je paie avec un email invalide, Then 422 INVALID_EMAIL', async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'bag', quantity: 1 }]);
    // When
    const res = await api.post(`/carts/${cartId}/checkout`).send({ ...PAY, email: 'pas-un-email' });
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INVALID_EMAIL');
  });

  it('R5 - Given un panier vide, When je paie, Then 422 EMPTY_CART', async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([]);
    // When
    const res = await api.post(`/carts/${cartId}/checkout`).send(PAY);
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('EMPTY_CART');
  });

  it('R7 - Given un paiement refusé par la banque, When je paie, Then 402 PAYMENT_REFUSED, stock et panier inchangés', async () => {
    // Given
    const { api, payment, mailer, givenCartWith, stockOf } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'bag', quantity: 2 }]);
    const cartBefore = (await api.get(`/carts/${cartId}`)).body.cart;
    payment.willRefuse('carte expirée');
    // When
    const res = await api.post(`/carts/${cartId}/checkout`).send(PAY);
    // Then
    expect(res.status).toBe(402);
    expect(res.body.error.code).toBe('PAYMENT_REFUSED');
    expect(await stockOf('bag')).toBe(10);
    expect((await api.get(`/carts/${cartId}`)).body.cart).toEqual(cartBefore);
    expect(mailer.sent).toHaveLength(0);
  });

  it('R6 + R8 - Given 2 sacs avec RANDO10, When le paiement est accepté, Then 201, 108 € débités, stock décrémenté et facture envoyée', async () => {
    // Given
    const { api, payment, mailer, givenCartWith, stockOf } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'bag', quantity: 2 }]);
    await api.post(`/carts/${cartId}/discount-code`).send({ code: 'RANDO10' }).expect(200);
    // When
    const res = await api.post(`/carts/${cartId}/checkout`).send(PAY);
    // Then
    expect(res.status).toBe(201);
    expect(res.body.order).toMatchObject({ status: 'PAID', invoiceSent: true });
    expect(payment.charges[0]?.amountCents).toBe(108_00);
    expect(await stockOf('bag')).toBe(8);
    expect(mailer.sent[0]?.to).toBe('client@example.com');
  });

  it('Given un panier déjà payé, When je relance le paiement, Then 422 CART_ALREADY_ORDERED (pas de double débit)', async () => {
    // Given
    const { api, payment, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'bag', quantity: 1 }]);
    await api.post(`/carts/${cartId}/checkout`).send(PAY).expect(201);
    // When
    const res = await api.post(`/carts/${cartId}/checkout`).send(PAY);
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('CART_ALREADY_ORDERED');
    expect(payment.charges).toHaveLength(1);
  });

  it('Given un corps sans paymentToken, When je paie, Then 400 VALIDATION_ERROR', async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'bag', quantity: 1 }]);
    // When
    const res = await api.post(`/carts/${cartId}/checkout`).send({ email: PAY.email });
    // Then
    expect(res.status).toBe(400);
  });
});
