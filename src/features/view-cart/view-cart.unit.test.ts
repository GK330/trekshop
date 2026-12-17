import { describe, expect, it } from 'vitest';
import { aCart, aCartLine, InMemoryCartRepository } from '../../../test/fakes';
import type { Cart } from '../../shared/domain/cart';
import { ViewCartUseCase } from './view-cart.use-case';

async function viewCart(cart: Cart) {
  return new ViewCartUseCase(new InMemoryCartRepository([cart])).execute({ cartId: cart.id });
}

function cartOf(subtotalCents: number, discountCode: string | null = null): Cart {
  return aCart({
    lines: [aCartLine({ unitPriceCents: subtotalCents, quantity: 1 })],
    discountCode,
  });
}

describe('ViewCart', () => {
  describe('R4 - calcul de la remise RANDO10', () => {
    it('Given un panier de 80 € avec RANDO10, When je consulte le panier, Then la remise est de 8 €', async () => {
      // Given
      const cart = cartOf(80_00, 'RANDO10');
      // When
      const view = await viewCart(cart);
      // Then
      expect(view.totals.discountCents).toBe(8_00);
    });

    it('Given un panier de 55,55 € avec RANDO10, When je consulte le panier, Then la remise est arrondie au centime (5,56 €)', async () => {
      // Given
      const cart = cartOf(55_55, 'RANDO10');
      // When
      const view = await viewCart(cart);
      // Then
      expect(view.totals.discountCents).toBe(5_56);
    });
  });

  describe('R6 - frais de port 4,90 €, offerts dès 100 € après remise', () => {
    it('Given un panier de 99,99 €, When je consulte le panier, Then le port est de 4,90 €', async () => {
      // Given
      const cart = cartOf(99_99);
      // When
      const view = await viewCart(cart);
      // Then
      expect(view.totals).toMatchObject({ shippingCents: 4_90, totalCents: 104_89 });
    });

    it('Given un panier de 100 € pile, When je consulte le panier, Then le port est offert (seuil inclus)', async () => {
      // Given
      const cart = cartOf(100_00);
      // When
      const view = await viewCart(cart);
      // Then
      expect(view.totals).toMatchObject({ shippingCents: 0, totalCents: 100_00 });
    });

    it("Given un panier de 105 € avec RANDO10 (94,50 € après remise), When je consulte le panier, Then le port est payant car le seuil s'apprécie après remise", async () => {
      // Given
      const cart = cartOf(105_00, 'RANDO10');
      // When
      const view = await viewCart(cart);
      // Then
      expect(view.totals).toMatchObject({
        subtotalCents: 105_00,
        discountCents: 10_50,
        shippingCents: 4_90,
        totalCents: 99_40,
      });
    });

    it('Given un panier de 120 € avec RANDO10 (108 € après remise), When je consulte le panier, Then le port est offert', async () => {
      // Given
      const cart = cartOf(120_00, 'RANDO10');
      // When
      const view = await viewCart(cart);
      // Then
      expect(view.totals).toMatchObject({
        discountCents: 12_00,
        shippingCents: 0,
        totalCents: 108_00,
      });
    });

    it("Given un panier vide, When je consulte le panier, Then aucun frais de port n'est compté", async () => {
      // Given
      const cart = aCart();
      // When
      const view = await viewCart(cart);
      // Then
      expect(view.totals).toMatchObject({ shippingCents: 0, totalCents: 0 });
    });
  });

  it('Given un panier inexistant, When je le consulte, Then CART_NOT_FOUND', async () => {
    // Given
    const viewCartUseCase = new ViewCartUseCase(new InMemoryCartRepository());
    // When
    const action = viewCartUseCase.execute({ cartId: 'nope' });
    // Then
    await expect(action).rejects.toMatchObject({ code: 'CART_NOT_FOUND' });
  });
});
