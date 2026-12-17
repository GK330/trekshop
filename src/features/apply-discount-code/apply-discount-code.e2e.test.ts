import { describe, expect, it } from 'vitest';
import { givenRunningApp } from '../../../test/e2e-app';

describe('POST /carts/:id/discount-code (e2e)', () => {
  it("R4 - Given un panier de 60 €, When j'applique RANDO10, Then 200, remise de 6 € et total 58,90 € (port inclus)", async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'bag', quantity: 1 }]);
    // When
    const res = await api.post(`/carts/${cartId}/discount-code`).send({ code: 'RANDO10' });
    // Then
    expect(res.status).toBe(200);
    expect(res.body.cart.totals).toMatchObject({
      subtotalCents: 60_00,
      discountCents: 6_00,
      shippingCents: 4_90,
      totalCents: 58_90,
    });
  });

  it("R4 - Given un panier de 49 € (2 lampes), When j'applique RANDO10, Then 422 DISCOUNT_MIN_AMOUNT_NOT_REACHED", async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'lamp', quantity: 2 }]);
    // When
    const res = await api.post(`/carts/${cartId}/discount-code`).send({ code: 'RANDO10' });
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('DISCOUNT_MIN_AMOUNT_NOT_REACHED');
  });

  it('R4 - Given un panier avec RANDO10 déjà appliqué, When je saisis un 2e code, Then 422 DISCOUNT_CODE_ALREADY_APPLIED', async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'bag', quantity: 1 }]);
    await api.post(`/carts/${cartId}/discount-code`).send({ code: 'RANDO10' }).expect(200);
    // When
    const res = await api.post(`/carts/${cartId}/discount-code`).send({ code: 'RANDO10' });
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('DISCOUNT_CODE_ALREADY_APPLIED');
  });

  it('Given un corps sans code, When POST /carts/:id/discount-code, Then 400 VALIDATION_ERROR', async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([]);
    // When
    const res = await api.post(`/carts/${cartId}/discount-code`).send({});
    // Then
    expect(res.status).toBe(400);
  });
});
