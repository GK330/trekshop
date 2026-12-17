import { describe, expect, it } from 'vitest';
import { ConsoleMailer } from './mail/console.mailer';
import {
  ACCEPTED_TOKEN,
  REFUSED_TOKEN,
  SimulatedPaymentGateway,
} from './payment/simulated-payment.gateway';
import { DEMO_CATALOG, seedCatalogIfEmpty } from './seed-catalog';
import { openDatabase } from './sqlite/database';
import { SqliteProductRepository } from './sqlite/sqlite-product.repository';
import { SystemClock, UuidGenerator } from './system/system';

const CHARGE = { amountCents: 10_00, reference: 'cart-1' };

describe('Adaptateurs de production (intégration)', () => {
  describe('SimulatedPaymentGateway', () => {
    it('Given le jeton tok_accepted, When je débite, Then le paiement est accepté avec un id de transaction', async () => {
      // Given
      const gateway = new SimulatedPaymentGateway();
      // When
      const result = await gateway.charge({ ...CHARGE, paymentToken: ACCEPTED_TOKEN });
      // Then
      expect(result).toMatchObject({
        status: 'ACCEPTED',
        transactionId: expect.stringMatching(/^sim_/),
      });
    });

    it.each([REFUSED_TOKEN, 'tok_inconnu'])(
      'Given le jeton %s, When je débite, Then le paiement est refusé',
      async (paymentToken) => {
        // Given
        const gateway = new SimulatedPaymentGateway();
        // When
        const result = await gateway.charge({ ...CHARGE, paymentToken });
        // Then
        expect(result.status).toBe('REFUSED');
      },
    );

    it('Given une transaction, When je rembourse, Then le remboursement est accepté', async () => {
      // Given
      const gateway = new SimulatedPaymentGateway();
      // When
      const result = await gateway.refund();
      // Then
      expect(result).toEqual({ status: 'REFUNDED' });
    });
  });

  describe('seedCatalogIfEmpty', () => {
    it('Given une base vide, When je lance le seed deux fois, Then le catalogue de démo est inséré une seule fois', async () => {
      // Given
      const products = new SqliteProductRepository(openDatabase(':memory:'));
      // When
      await seedCatalogIfEmpty(products);
      await products.save({ ...DEMO_CATALOG[0]!, stock: 1 });
      await seedCatalogIfEmpty(products);
      // Then
      expect(await products.findAll()).toHaveLength(DEMO_CATALOG.length);
      expect((await products.findById(DEMO_CATALOG[0]!.id))?.stock).toBe(1);
    });
  });

  describe('Services système', () => {
    it('Given les services système, When je les utilise, Then ils renvoient une date, des ids uniques et le mail ne lève pas', async () => {
      // Given
      const clock = new SystemClock();
      const ids = new UuidGenerator();
      // When
      const now = clock.now();
      const [a, b] = [ids.generate(), ids.generate()];
      // Then
      expect(now).toBeInstanceOf(Date);
      expect(a).not.toBe(b);
      await expect(
        new ConsoleMailer().send({ to: 'a@b.fr', subject: 's', body: 'b' }),
      ).resolves.toBeUndefined();
    });
  });
});
