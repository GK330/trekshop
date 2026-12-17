import { describe, expect, it } from 'vitest';
import { givenRunningApp } from '../../../test/e2e-app';

describe('GET /products (e2e)', () => {
  it('R1 - Given le catalogue, When GET /products?sort=price_asc, Then 200 et produits triés par prix croissant', async () => {
    // Given
    const { api } = await givenRunningApp();
    // When
    const res = await api.get('/products?sort=price_asc');
    // Then
    expect(res.status).toBe(200);
    expect(res.body.products.map((p: { id: string }) => p.id)).toEqual([
      'lamp',
      'poles',
      'bag',
      'boots',
      'tent',
    ]);
  });

  it('R1 - Given le catalogue, When GET /products?category=accessoires&sort=price_desc, Then seuls les accessoires, du plus cher au moins cher', async () => {
    // Given
    const { api } = await givenRunningApp();
    // When
    const res = await api.get('/products?category=accessoires&sort=price_desc');
    // Then
    expect(res.status).toBe(200);
    expect(res.body.products.map((p: { id: string }) => p.id)).toEqual(['poles', 'lamp']);
  });

  it('R2 - Given un produit hors stock, When GET /products, Then il est listé avec available=false', async () => {
    // Given
    const { api } = await givenRunningApp();
    // When
    const res = await api.get('/products');
    // Then
    expect(res.body.products).toContainEqual(
      expect.objectContaining({ id: 'boots', stock: 0, available: false }),
    );
  });

  it('Given un tri invalide, When GET /products?sort=name, Then 400 VALIDATION_ERROR', async () => {
    // Given
    const { api } = await givenRunningApp();
    // When
    const res = await api.get('/products?sort=name');
    // Then
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('Given un paramètre répété, When GET /products?category=a&category=b, Then 400 VALIDATION_ERROR', async () => {
    // Given
    const { api } = await givenRunningApp();
    // When
    const res = await api.get('/products?category=a&category=b');
    // Then
    expect(res.status).toBe(400);
  });
});
