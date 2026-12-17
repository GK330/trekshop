import { describe, expect, it } from 'vitest';
import { givenRunningApp } from '../../../test/e2e-app';

describe('POST /carts, POST /carts/:id/items, GET /carts/:id (e2e)', () => {
  it("Given un nouveau panier, When j'ajoute 2 sacs à 60 €, Then 200 et GET /carts/:id renvoie 2 articles, 120 € et port offert", async () => {
    // Given
    const { api } = await givenRunningApp();
    const created = await api.post('/carts');
    const cartId = created.body.cart.id;
    // When
    const res = await api.post(`/carts/${cartId}/items`).send({ productId: 'bag', quantity: 2 });
    // Then
    expect(created.status).toBe(201);
    expect(res.status).toBe(200);
    const view = await api.get(`/carts/${cartId}`);
    expect(view.body.cart.totals).toEqual({
      itemCount: 2,
      subtotalCents: 120_00,
      discountCents: 0,
      shippingCents: 0,
      totalCents: 120_00,
    });
  });

  it("R2 - Given un produit hors stock, When je l'ajoute, Then 422 OUT_OF_STOCK", async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([]);
    // When
    const res = await api.post(`/carts/${cartId}/items`).send({ productId: 'boots', quantity: 1 });
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('OUT_OF_STOCK');
  });

  it("R3 - Given un panier de 5 lampes, When j'ajoute un 6e article, Then 422 CART_MAX_ITEMS_EXCEEDED", async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'lamp', quantity: 5 }]);
    // When
    const res = await api.post(`/carts/${cartId}/items`).send({ productId: 'poles', quantity: 1 });
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('CART_MAX_ITEMS_EXCEEDED');
  });

  it("R3 - Given un panier avec une tente à 299 €, When j'ajoute une 2e tente (598 €), Then 422 CART_MAX_AMOUNT_EXCEEDED", async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([{ productId: 'tent', quantity: 1 }]);
    // When
    const res = await api.post(`/carts/${cartId}/items`).send({ productId: 'tent', quantity: 1 });
    // Then
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('CART_MAX_AMOUNT_EXCEEDED');
  });

  it.each([
    [{ productId: 'bag' }],
    [{ productId: 'bag', quantity: 0 }],
    [{ productId: 'bag', quantity: 1.5 }],
    [{ productId: 'bag', quantity: '2' }],
    [{ quantity: 1 }],
  ])(
    'Given un corps invalide %j, When POST /carts/:id/items, Then 400 VALIDATION_ERROR',
    async (body) => {
      // Given
      const { api, givenCartWith } = await givenRunningApp();
      const cartId = await givenCartWith([]);
      // When
      const res = await api.post(`/carts/${cartId}/items`).send(body);
      // Then
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    },
  );

  it('Given un JSON mal formé, When POST /carts/:id/items, Then 400 VALIDATION_ERROR', async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([]);
    // When
    const res = await api
      .post(`/carts/${cartId}/items`)
      .set('Content-Type', 'application/json')
      .send('{"productId": ');
    // Then
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('Given un panier inexistant, When GET /carts/inconnu, Then 404 CART_NOT_FOUND', async () => {
    // Given
    const { api } = await givenRunningApp();
    // When
    const res = await api.get('/carts/inconnu');
    // Then
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('CART_NOT_FOUND');
  });
});
