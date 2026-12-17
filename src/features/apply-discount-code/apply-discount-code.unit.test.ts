import { describe, expect, it } from 'vitest';
import { aCart, aCartLine, InMemoryCartRepository } from '../../../test/fakes';
import type { Cart } from '../../shared/domain/cart';
import { ApplyDiscountCodeUseCase } from './apply-discount-code.use-case';

function setup(cart: Cart) {
  const carts = new InMemoryCartRepository([cart]);
  return { carts, applyDiscountCode: new ApplyDiscountCodeUseCase(carts) };
}

function cartOf(subtotalCents: number, overrides: Partial<Cart> = {}): Cart {
  return aCart({
    lines: [aCartLine({ unitPriceCents: subtotalCents, quantity: 1 })],
    ...overrides,
  });
}

describe('ApplyDiscountCode', () => {
  describe('R4 - RANDO10 donne -10 % à partir de 50 €', () => {
    it("Given un panier de 50 € pile, When j'applique RANDO10, Then la remise de 5 € est appliquée (seuil inclus)", async () => {
      // Given
      const { carts, applyDiscountCode } = setup(cartOf(50_00));
      // When
      const cart = await applyDiscountCode.execute({ cartId: 'cart-1', code: 'RANDO10' });
      // Then
      expect(cart.discountCode).toBe('RANDO10');
      expect(cart.totals.discountCents).toBe(5_00);
      expect(carts.get('cart-1')?.discountCode).toBe('RANDO10');
    });

    it("Given un panier de 49,99 €, When j'applique RANDO10, Then le code est refusé (DISCOUNT_MIN_AMOUNT_NOT_REACHED)", async () => {
      // Given
      const { carts, applyDiscountCode } = setup(cartOf(49_99));
      // When
      const action = applyDiscountCode.execute({ cartId: 'cart-1', code: 'RANDO10' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'DISCOUNT_MIN_AMOUNT_NOT_REACHED' });
      expect(carts.get('cart-1')?.discountCode).toBeNull();
    });

    it('Given un panier de 80 €, When je saisis " rando10 " en minuscules avec espaces, Then le code est reconnu', async () => {
      // Given
      const { applyDiscountCode } = setup(cartOf(80_00));
      // When
      const cart = await applyDiscountCode.execute({ cartId: 'cart-1', code: ' rando10 ' });
      // Then
      expect(cart.discountCode).toBe('RANDO10');
    });

    it("Given un panier de 80 €, When j'applique un code inconnu, Then le code est refusé (INVALID_DISCOUNT_CODE)", async () => {
      // Given
      const { applyDiscountCode } = setup(cartOf(80_00));
      // When
      const action = applyDiscountCode.execute({ cartId: 'cart-1', code: 'SOLDES50' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'INVALID_DISCOUNT_CODE' });
    });
  });

  describe('R4 - un seul code par panier', () => {
    it("Given un panier qui a déjà RANDO10, When j'applique à nouveau un code, Then il est refusé (DISCOUNT_CODE_ALREADY_APPLIED)", async () => {
      // Given
      const { applyDiscountCode } = setup(cartOf(80_00, { discountCode: 'RANDO10' }));
      // When
      const action = applyDiscountCode.execute({ cartId: 'cart-1', code: 'RANDO10' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'DISCOUNT_CODE_ALREADY_APPLIED' });
    });
  });

  describe("Scénarios d'erreur", () => {
    it("Given un panier inexistant, When j'applique un code, Then CART_NOT_FOUND", async () => {
      // Given
      const { applyDiscountCode } = setup(cartOf(80_00));
      // When
      const action = applyDiscountCode.execute({ cartId: 'nope', code: 'RANDO10' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CART_NOT_FOUND' });
    });

    it("Given un panier déjà commandé, When j'applique un code, Then CART_ALREADY_ORDERED", async () => {
      // Given
      const { applyDiscountCode } = setup(cartOf(80_00, { status: 'ORDERED' }));
      // When
      const action = applyDiscountCode.execute({ cartId: 'cart-1', code: 'RANDO10' });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CART_ALREADY_ORDERED' });
    });
  });
});
