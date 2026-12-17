import { toCartView, type CartView } from '../../shared/domain/cart';
import { NotFoundError } from '../../shared/domain/errors';
import type { CartRepository } from '../../shared/ports';

export interface ViewCartQuery {
  readonly cartId: string;
}

/** Affiche le panier avec ses montants (sous-total, remise R4, port R6, total). */
export class ViewCartUseCase {
  constructor(private readonly carts: CartRepository) {}

  async execute(query: ViewCartQuery): Promise<CartView> {
    const cart = await this.carts.findById(query.cartId);
    if (!cart) {
      throw new NotFoundError('CART_NOT_FOUND', `Panier ${query.cartId} introuvable`);
    }
    return toCartView(cart);
  }
}
