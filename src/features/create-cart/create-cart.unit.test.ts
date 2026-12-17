import { describe, expect, it } from 'vitest';
import { InMemoryCartRepository, SequentialIdGenerator } from '../../../test/fakes';
import { CreateCartUseCase } from './create-cart.use-case';

describe('CreateCart', () => {
  it('Given aucun panier, When je crée un panier, Then il est vide, ouvert et enregistré', async () => {
    // Given
    const carts = new InMemoryCartRepository();
    const createCart = new CreateCartUseCase(carts, new SequentialIdGenerator('cart'));
    // When
    const cart = await createCart.execute();
    // Then
    expect(cart).toMatchObject({ id: 'cart-1', status: 'OPEN', lines: [], discountCode: null });
    expect(cart.totals.totalCents).toBe(0);
    expect(carts.get('cart-1')).toBeDefined();
  });
});
