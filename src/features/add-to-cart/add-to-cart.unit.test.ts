import { describe, expect, it } from 'vitest';
import {
  aCart,
  aCartLine,
  aProduct,
  InMemoryCartRepository,
  InMemoryProductRepository,
} from '../../../test/fakes';
import type { Cart } from '../../shared/domain/cart';
import type { Product } from '../../shared/domain/product';
import { AddToCartUseCase } from './add-to-cart.use-case';

function setup(products: Product[], cart: Cart = aCart()) {
  const carts = new InMemoryCartRepository([cart]);
  const addToCart = new AddToCartUseCase(carts, new InMemoryProductRepository(products));
  return { carts, addToCart };
}

describe('AddToCart', () => {
  describe('Ajout nominal', () => {
    it("Given un panier vide, When j'ajoute 2 sacs à 60 €, Then le panier contient 2 articles pour 120 €", async () => {
      // Given
      const { carts, addToCart } = setup([aProduct({ id: 'bag', priceCents: 60_00 })]);
      // When
      const cart = await addToCart.execute({ cartId: 'cart-1', productId: 'bag', quantity: 2 });
      // Then
      expect(cart.lines).toEqual([
        { productId: 'bag', productName: 'Sac à dos 30 L', unitPriceCents: 60_00, quantity: 2 },
      ]);
      expect(cart.totals.subtotalCents).toBe(120_00);
      expect(carts.get('cart-1')?.lines).toHaveLength(1);
    });

    it('Given un panier qui contient déjà le produit, When je le rajoute, Then sa quantité est cumulée', async () => {
      // Given
      const { addToCart } = setup(
        [aProduct({ id: 'bag' })],
        aCart({ lines: [aCartLine({ productId: 'bag', quantity: 1 })] }),
      );
      // When
      const cart = await addToCart.execute({ cartId: 'cart-1', productId: 'bag', quantity: 2 });
      // Then
      expect(cart.lines).toHaveLength(1);
      expect(cart.lines[0]?.quantity).toBe(3);
    });
  });

  describe('R2 - un produit hors stock ne peut pas être ajouté', () => {
    it("Given un produit à stock 0, When je l'ajoute, Then l'ajout est refusé (OUT_OF_STOCK) et le panier ne change pas", async () => {
      // Given
      const { carts, addToCart } = setup([aProduct({ id: 'boots', stock: 0 })]);
      // When
      const action = addToCart.execute({ cartId: 'cart-1', productId: 'boots', quantity: 1 });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'OUT_OF_STOCK' });
      expect(carts.get('cart-1')?.lines).toEqual([]);
    });

    it("Given un produit avec 2 en stock, When j'en ajoute 3, Then l'ajout est refusé (INSUFFICIENT_STOCK)", async () => {
      // Given
      const { addToCart } = setup([aProduct({ id: 'tent', stock: 2 })]);
      // When
      const action = addToCart.execute({ cartId: 'cart-1', productId: 'tent', quantity: 3 });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });
    });
  });

  describe('R3 - panier limité à 5 articles et 500 €', () => {
    it("Given un panier de 4 articles, When j'ajoute 1 article, Then le 5e article est accepté (limite incluse)", async () => {
      // Given
      const { addToCart } = setup(
        [aProduct({ id: 'lamp', priceCents: 10_00 })],
        aCart({ lines: [aCartLine({ productId: 'lamp', unitPriceCents: 10_00, quantity: 4 })] }),
      );
      // When
      const cart = await addToCart.execute({ cartId: 'cart-1', productId: 'lamp', quantity: 1 });
      // Then
      expect(cart.totals.itemCount).toBe(5);
    });

    it("Given un panier de 5 articles, When j'ajoute un 6e article, Then l'ajout est refusé (CART_MAX_ITEMS_EXCEEDED)", async () => {
      // Given
      const { carts, addToCart } = setup(
        [aProduct({ id: 'lamp', priceCents: 10_00 }), aProduct({ id: 'poles', priceCents: 5_00 })],
        aCart({ lines: [aCartLine({ productId: 'lamp', unitPriceCents: 10_00, quantity: 5 })] }),
      );
      // When
      const action = addToCart.execute({ cartId: 'cart-1', productId: 'poles', quantity: 1 });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CART_MAX_ITEMS_EXCEEDED' });
      expect(carts.get('cart-1')?.lines).toHaveLength(1);
    });

    it("Given un panier à 400 €, When j'ajoute un produit à 100 €, Then le panier atteint 500 € (limite incluse)", async () => {
      // Given
      const { addToCart } = setup(
        [aProduct({ id: 'bag', priceCents: 100_00 })],
        aCart({ lines: [aCartLine({ productId: 'tent', unitPriceCents: 400_00, quantity: 1 })] }),
      );
      // When
      const cart = await addToCart.execute({ cartId: 'cart-1', productId: 'bag', quantity: 1 });
      // Then
      expect(cart.totals.subtotalCents).toBe(500_00);
    });

    it("Given un panier à 400 €, When j'ajoute un produit à 100,01 €, Then l'ajout est refusé (CART_MAX_AMOUNT_EXCEEDED)", async () => {
      // Given
      const { addToCart } = setup(
        [aProduct({ id: 'bag', priceCents: 100_01 })],
        aCart({ lines: [aCartLine({ productId: 'tent', unitPriceCents: 400_00, quantity: 1 })] }),
      );
      // When
      const action = addToCart.execute({ cartId: 'cart-1', productId: 'bag', quantity: 1 });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CART_MAX_AMOUNT_EXCEEDED' });
    });
  });

  describe("Scénarios d'erreur", () => {
    it("Given un panier inexistant, When j'ajoute un produit, Then CART_NOT_FOUND", async () => {
      // Given
      const { addToCart } = setup([aProduct()]);
      // When
      const action = addToCart.execute({ cartId: 'nope', productId: 'p-1', quantity: 1 });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CART_NOT_FOUND' });
    });

    it("Given un produit inexistant, When je l'ajoute, Then PRODUCT_NOT_FOUND", async () => {
      // Given
      const { addToCart } = setup([]);
      // When
      const action = addToCart.execute({ cartId: 'cart-1', productId: 'ghost', quantity: 1 });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
    });

    it("Given un panier déjà commandé, When j'ajoute un produit, Then CART_ALREADY_ORDERED", async () => {
      // Given
      const { addToCart } = setup([aProduct()], aCart({ status: 'ORDERED' }));
      // When
      const action = addToCart.execute({ cartId: 'cart-1', productId: 'p-1', quantity: 1 });
      // Then
      await expect(action).rejects.toMatchObject({ code: 'CART_ALREADY_ORDERED' });
    });
  });
});
