import { CART_MAX_AMOUNT_CENTS, CART_MAX_ITEMS } from '../../shared/domain/business-rules';
import {
  countItems,
  subtotalOf,
  toCartView,
  type Cart,
  type CartLine,
  type CartView,
} from '../../shared/domain/cart';
import { BusinessRuleError, NotFoundError } from '../../shared/domain/errors';
import { formatEuros } from '../../shared/domain/money';
import { isInStock, type Product } from '../../shared/domain/product';
import type { CartRepository, ProductRepository } from '../../shared/ports';

export interface AddToCartCommand {
  readonly cartId: string;
  readonly productId: string;
  readonly quantity: number;
}

/**
 * Ajoute un produit au panier.
 * - R2 : un produit hors stock ne peut pas être ajouté.
 * - R3 : 5 articles maximum (somme des quantités) et 500 € maximum (sous-total).
 * Si le produit est déjà dans le panier, sa quantité est cumulée.
 */
export class AddToCartUseCase {
  constructor(
    private readonly carts: CartRepository,
    private readonly products: ProductRepository,
  ) {}

  async execute(command: AddToCartCommand): Promise<CartView> {
    const cart = await this.carts.findById(command.cartId);
    if (!cart) {
      throw new NotFoundError('CART_NOT_FOUND', `Panier ${command.cartId} introuvable`);
    }
    if (cart.status !== 'OPEN') {
      throw new BusinessRuleError('CART_ALREADY_ORDERED', 'Ce panier a déjà été commandé');
    }

    const product = await this.products.findById(command.productId);
    if (!product) {
      throw new NotFoundError('PRODUCT_NOT_FOUND', `Produit ${command.productId} introuvable`);
    }

    const lines = mergeLine(cart.lines, product, command.quantity);
    this.assertStock(product, lines);
    this.assertCartLimits(lines);

    const updated: Cart = { ...cart, lines };
    await this.carts.save(updated);
    return toCartView(updated);
  }

  private assertStock(product: Product, lines: readonly CartLine[]): void {
    if (!isInStock(product)) {
      throw new BusinessRuleError('OUT_OF_STOCK', `${product.name} est hors stock`);
    }
    const wanted = lines.find((l) => l.productId === product.id)?.quantity ?? 0;
    if (wanted > product.stock) {
      throw new BusinessRuleError(
        'INSUFFICIENT_STOCK',
        `Stock insuffisant pour ${product.name} (disponible : ${product.stock})`,
      );
    }
  }

  private assertCartLimits(lines: readonly CartLine[]): void {
    if (countItems(lines) > CART_MAX_ITEMS) {
      throw new BusinessRuleError(
        'CART_MAX_ITEMS_EXCEEDED',
        `Un panier est limité à ${CART_MAX_ITEMS} articles`,
      );
    }
    if (subtotalOf(lines) > CART_MAX_AMOUNT_CENTS) {
      throw new BusinessRuleError(
        'CART_MAX_AMOUNT_EXCEEDED',
        `Un panier est limité à ${formatEuros(CART_MAX_AMOUNT_CENTS)}`,
      );
    }
  }
}

function mergeLine(lines: readonly CartLine[], product: Product, quantity: number): CartLine[] {
  const existing = lines.find((l) => l.productId === product.id);
  if (!existing) {
    return [
      ...lines,
      {
        productId: product.id,
        productName: product.name,
        unitPriceCents: product.priceCents,
        quantity,
      },
    ];
  }
  return lines.map((l) =>
    l.productId === product.id ? { ...l, quantity: l.quantity + quantity } : l,
  );
}
