import { DISCOUNT_CODES } from '../../shared/domain/business-rules';
import { subtotalOf, toCartView, type Cart, type CartView } from '../../shared/domain/cart';
import { BusinessRuleError, NotFoundError } from '../../shared/domain/errors';
import { formatEuros } from '../../shared/domain/money';
import type { CartRepository } from '../../shared/ports';

export interface ApplyDiscountCodeCommand {
  readonly cartId: string;
  readonly code: string;
}

/**
 * R4 : le code RANDO10 donne -10 % à partir de 50 € de sous-total.
 * Un seul code par panier : une deuxième tentative est refusée.
 * Le code est insensible à la casse et aux espaces autour.
 */
export class ApplyDiscountCodeUseCase {
  constructor(private readonly carts: CartRepository) {}

  async execute(command: ApplyDiscountCodeCommand): Promise<CartView> {
    const cart = await this.carts.findById(command.cartId);
    if (!cart) {
      throw new NotFoundError('CART_NOT_FOUND', `Panier ${command.cartId} introuvable`);
    }
    if (cart.status !== 'OPEN') {
      throw new BusinessRuleError('CART_ALREADY_ORDERED', 'Ce panier a déjà été commandé');
    }
    if (cart.discountCode !== null) {
      throw new BusinessRuleError(
        'DISCOUNT_CODE_ALREADY_APPLIED',
        `Un code promo (${cart.discountCode}) est déjà appliqué à ce panier`,
      );
    }

    const code = command.code.trim().toUpperCase();
    const rule = DISCOUNT_CODES[code];
    if (!rule) {
      throw new BusinessRuleError('INVALID_DISCOUNT_CODE', `Le code ${code} n'existe pas`);
    }
    if (subtotalOf(cart.lines) < rule.minSubtotalCents) {
      throw new BusinessRuleError(
        'DISCOUNT_MIN_AMOUNT_NOT_REACHED',
        `Le code ${code} s'applique à partir de ${formatEuros(rule.minSubtotalCents)}`,
      );
    }

    const updated: Cart = { ...cart, discountCode: code };
    await this.carts.save(updated);
    return toCartView(updated);
  }
}
