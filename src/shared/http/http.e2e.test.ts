import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import {
  FakeClock,
  FakeMailer,
  FakePaymentGateway,
  InMemoryCartRepository,
  InMemoryOrderRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import { givenRunningApp } from '../../../test/e2e-app';
import { createApp } from '../../app';
import type { ProductRepository } from '../ports';

describe('Robustesse HTTP (e2e)', () => {
  it('Given l\'API démarrée, When GET /health, Then 200 {status: "ok"}', async () => {
    // Given
    const { api } = await givenRunningApp();
    // When
    const res = await api.get('/health');
    // Then
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('Given un corps JSON qui est un tableau, When POST /carts/:id/items, Then 400 VALIDATION_ERROR', async () => {
    // Given
    const { api, givenCartWith } = await givenRunningApp();
    const cartId = await givenCartWith([]);
    // When
    const res = await api.post(`/carts/${cartId}/items`).send([1, 2]);
    // Then
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('Given une base de données en panne, When GET /products, Then 500 INTERNAL_ERROR sans détail technique', async () => {
    // Given
    const brokenProducts: ProductRepository = {
      findAll: () => Promise.reject(new Error('SQLITE_IOERR: disk I/O error')),
      findById: () => Promise.reject(new Error('down')),
      save: () => Promise.reject(new Error('down')),
    };
    const app = createApp({
      products: brokenProducts,
      carts: new InMemoryCartRepository(),
      orders: new InMemoryOrderRepository(),
      payment: new FakePaymentGateway(),
      mailer: new FakeMailer(),
      clock: new FakeClock(),
      ids: new SequentialIdGenerator(),
    });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    // When
    const res = await request(app).get('/products');
    // Then
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Erreur interne' } });
    expect(JSON.stringify(res.body)).not.toContain('SQLITE');
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
