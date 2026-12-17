import { emptyCart, toCartView, type CartView } from '../../shared/domain/cart';
import type { CartRepository, IdGenerator } from '../../shared/ports';

/** Crée un panier vide, point de départ du parcours d'achat. */
export class CreateCartUseCase {
  constructor(
    private readonly carts: CartRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(): Promise<CartView> {
    const cart = emptyCart(this.ids.generate());
    await this.carts.save(cart);
    return toCartView(cart);
  }
}
