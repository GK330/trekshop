import { describe, expect, it } from 'vitest';
import {
  aCart,
  aCartLine,
  aProduct,
  FakeClock,
  FakeMailer,
  FakePaymentGateway,
  InMemoryCartRepository,
  InMemoryOrderRepository,
  InMemoryProductRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { Cart } from '../../shared/domain/cart';
import { CheckoutUseCase } from './checkout.use-case';

/** Given commun : un sac à 60 € (stock 10) et un panier contenant 2 sacs. */
function setup(cartOverrides: Partial<Cart> = {}) {
  const products = new InMemoryProductRepository([
    aProduct({ id: 'bag', name: 'Sac à dos 30 L', priceCents: 60_00, stock: 10 }),
  ]);
  const cart = aCart({
    lines: [aCartLine({ productId: 'bag', unitPriceCents: 60_00, quantity: 2 })],
    ...cartOverrides,
  });
  const carts = new InMemoryCartRepository([cart]);
  const orders = new InMemoryOrderRepository();
  const payment = new FakePaymentGateway();
  const mailer = new FakeMailer();
  const clock = new FakeClock(new Date('2026-06-01T10:00:00.000Z'));
  const checkout = new CheckoutUseCase(
    carts,
    products,
    orders,
    payment,
    mailer,
    clock,
    new SequentialIdGenerator('order'),
  );
  return { products, carts, orders, payment, mailer, checkout };
}

const VALID = { cartId: 'cart-1', email: 'client@example.com', paymentToken: 'tok' };

describe('Checkout', () => {
  describe('R5 - email valide et panier non vide', () => {
    it.each(['', 'client', 'client@', 'client@example', 'cli ent@example.com'])(
      'Given un panier rempli, When je paie avec l\'email "%s", Then le paiement est refusé (INVALID_EMAIL) sans débit',
      async (email) => {
        // Given
        const { payment, checkout } = setup();
        // When
        const action = checkout.execute({ ...VALID, email });
        // Then
        await expect(action).rejects.toMatchObject({ code: 'INVALID_EMAIL' });
        expect(payment.charges).toHaveLength(0);
      },
    );

    it('Given un panier vide, When je paie, Then le paiement est refusé (EMPTY_CART) sans débit', async () => {
      // Given
      const { payment, checkout } = setup({ lines: [] });
      // When
      const action = checkout.execute(VALID);
      // Then
      await expect(action).rejects.toMatchObject({ code: 'EMPTY_CART' });
      expect(payment.charges).toHaveLength(0);
    });
  });

  describe('R6 + R4 - montant débité', () => {
    it('Given un panier de 2 x 60 € avec RANDO10, When je paie, Then 108 € sont débités (remise 12 €, port offert)', async () => {
      // Given
      const { payment, checkout } = setup({ discountCode: 'RANDO10' });
      // When
      const order = await checkout.execute(VALID);
      // Then
      expect(payment.charges[0]?.amountCents).toBe(108_00);
      expect(order.totals).toMatchObject({
        discountCents: 12_00,
        shippingCents: 0,
        totalCents: 108_00,
      });
    });

    it('Given un panier de 1 x 60 €, When je paie, Then 64,90 € sont débités (port inclus)', async () => {
      // Given
      const { payment, checkout } = setup({
        lines: [aCartLine({ productId: 'bag', unitPriceCents: 60_00, quantity: 1 })],
      });
      // When
      await checkout.execute(VALID);
      // Then
      expect(payment.charges[0]?.amountCents).toBe(64_90);
    });
  });

  describe('R7 - paiement refusé : stock et panier inchangés', () => {
    it("Given un panier de 2 sacs, When la banque refuse le paiement, Then PAYMENT_REFUSED, le stock et le panier ne changent pas et aucune commande n'est créée", async () => {
      // Given
      const { products, carts, orders, payment, mailer, checkout } = setup();
      payment.willRefuse('fonds insuffisants');
      const cartBefore = carts.get('cart-1');
      // When
      const action = checkout.execute(VALID);
      // Then
      await expect(action).rejects.toMatchObject({ code: 'PAYMENT_REFUSED' });
      expect(products.stockOf('bag')).toBe(10);
      expect(carts.get('cart-1')).toEqual(cartBefore);
      expect(orders.all()).toHaveLength(0);
      expect(mailer.sent).toHaveLength(0);
    });
  });

  describe('R8 - paiement accepté : stock décrémenté et facture envoyée', () => {
    it('Given un panier de 2 sacs (stock 10), When le paiement est accepté, Then le stock passe à 8, la commande est PAID et le panier est clos', async () => {
      // Given
      const { products, carts, orders, payment, checkout } = setup();
      payment.willAccept('tx-42');
      // When
      const order = await checkout.execute(VALID);
      // Then
      expect(products.stockOf('bag')).toBe(8);
      expect(order).toMatchObject({
        id: 'order-1',
        status: 'PAID',
        transactionId: 'tx-42',
        email: 'client@example.com',
        paidAt: new Date('2026-06-01T10:00:00.000Z'),
        invoiceSent: true,
      });
      expect(orders.all()).toHaveLength(1);
      expect(carts.get('cart-1')?.status).toBe('ORDERED');
    });

    it("Given un panier payable, When le paiement est accepté, Then une facture est envoyée à l'email du client avec le total", async () => {
      // Given
      const { mailer, checkout } = setup();
      // When
      await checkout.execute(VALID);
      // Then
      expect(mailer.sent).toHaveLength(1);
      expect(mailer.sent[0]?.to).toBe('client@example.com');
      expect(mailer.sent[0]?.subject).toContain('Facture');
      expect(mailer.sent[0]?.body).toContain('Total payé : 120,00 €');
    });

    it('Given un serveur mail en panne, When le paiement est accepté, Then la commande reste payée et invoiceSent vaut false', async () => {
      // Given
      const { products, mailer, checkout } = setup();
      mailer.willFail();
      // When
      const order = await checkout.execute(VALID);
      // Then
      expect(order).toMatchObject({ status: 'PAID', invoiceSent: false });
      expect(products.stockOf('bag')).toBe(8);
    });
  });

  describe("Scénarios d'erreur", () => {
    it("Given un stock tombé à 1 depuis l'ajout au panier, When je paie 2 sacs, Then INSUFFICIENT_STOCK sans débit", async () => {
      // Given
      const { products, payment, checkout } = setup();
      await products.save(aProduct({ id: 'bag', stock: 1 }));
      // When
      const action = checkout.execute(VALID);
      // Then
      await expect(action).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });
      expect(payment.charges).toHaveLength(0);
    });

    it('Given un panier déjà commandé, When je paie à nouveau, Then CART_ALREADY_ORDERED (pas de double débit)', async () => {
      // Given
      const { payment, checkout } = setup({ status: 'ORDERED' });
      // When
      const action = checkout.execute(VALID);
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CART_ALREADY_ORDERED' });
      expect(payment.charges).toHaveLength(0);
    });

    it('Given un panier inexistant, When je paie, Then CART_NOT_FOUND', async () => {
      // Given
      const { checkout } = setup();
      // When
      const action = checkout.execute({ ...VALID, cartId: 'nope' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CART_NOT_FOUND' });
    });

    it('Given un produit du panier supprimé du catalogue, When je paie, Then PRODUCT_NOT_FOUND sans débit', async () => {
      // Given
      const { payment, checkout } = setup({
        lines: [aCartLine({ productId: 'discontinued', quantity: 1 })],
      });
      // When
      const action = checkout.execute(VALID);
      // Then
      await expect(action).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
      expect(payment.charges).toHaveLength(0);
    });
  });
});
