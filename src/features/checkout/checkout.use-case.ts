import { computeTotals, type Cart, type CartLine } from '../../shared/domain/cart';
import { BusinessRuleError, NotFoundError, PaymentRefusedError } from '../../shared/domain/errors';
import type { Order } from '../../shared/domain/order';
import type { Product } from '../../shared/domain/product';
import type {
  CartRepository,
  Clock,
  IdGenerator,
  Mailer,
  OrderRepository,
  PaymentGateway,
  ProductRepository,
} from '../../shared/ports';
import { buildInvoiceEmail } from './invoice';

export interface CheckoutCommand {
  readonly cartId: string;
  readonly email: string;
  readonly paymentToken: string;
}

interface LineWithProduct {
  readonly line: CartLine;
  readonly product: Product;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Paie le panier et crée la commande.
 * - R5 : email valide et panier non vide obligatoires.
 * - R6 : le montant débité inclut la remise R4 et les frais de port.
 * - R7 : paiement refusé → ni le stock ni le panier ne changent.
 * - R8 : paiement accepté → stock décrémenté, facture envoyée par email.
 */
export class CheckoutUseCase {
  constructor(
    private readonly carts: CartRepository,
    private readonly products: ProductRepository,
    private readonly orders: OrderRepository,
    private readonly payment: PaymentGateway,
    private readonly mailer: Mailer,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async execute(command: CheckoutCommand): Promise<Order> {
    const cart = await this.loadOpenCart(command.cartId);
    const email = command.email.trim();

    // R5
    if (!EMAIL_PATTERN.test(email)) {
      throw new BusinessRuleError('INVALID_EMAIL', `L'email "${email}" n'est pas valide`);
    }
    if (cart.lines.length === 0) {
      throw new BusinessRuleError('EMPTY_CART', 'Impossible de payer un panier vide');
    }

    const stock = await this.loadProductsWithEnoughStock(cart);
    const totals = computeTotals(cart.lines, cart.discountCode);

    const charge = await this.payment.charge({
      amountCents: totals.totalCents,
      paymentToken: command.paymentToken,
      reference: cart.id,
    });
    // R7 : rien n'a été écrit avant ce point, donc rien à annuler.
    if (charge.status === 'REFUSED') {
      throw new PaymentRefusedError(charge.reason);
    }

    // R8 : décrément du stock
    for (const { line, product } of stock) {
      await this.products.save({ ...product, stock: product.stock - line.quantity });
    }
    await this.carts.save({ ...cart, status: 'ORDERED' });

    const order: Order = {
      id: this.ids.generate(),
      cartId: cart.id,
      email,
      lines: cart.lines,
      totals,
      status: 'PAID',
      transactionId: charge.transactionId,
      paidAt: this.clock.now(),
      cancelledAt: null,
      invoiceSent: false,
    };
    const invoiceSent = await this.trySendInvoice(order);
    const saved: Order = { ...order, invoiceSent };
    await this.orders.save(saved);
    return saved;
  }

  private async loadOpenCart(cartId: string): Promise<Cart> {
    const cart = await this.carts.findById(cartId);
    if (!cart) {
      throw new NotFoundError('CART_NOT_FOUND', `Panier ${cartId} introuvable`);
    }
    if (cart.status !== 'OPEN') {
      throw new BusinessRuleError('CART_ALREADY_ORDERED', 'Ce panier a déjà été commandé');
    }
    return cart;
  }

  /** Le stock a pu baisser depuis l'ajout au panier : on revérifie avant de débiter. */
  private async loadProductsWithEnoughStock(cart: Cart): Promise<LineWithProduct[]> {
    const result: LineWithProduct[] = [];
    for (const line of cart.lines) {
      const product = await this.products.findById(line.productId);
      if (!product) {
        throw new NotFoundError('PRODUCT_NOT_FOUND', `Produit ${line.productId} introuvable`);
      }
      if (product.stock < line.quantity) {
        throw new BusinessRuleError(
          'INSUFFICIENT_STOCK',
          `Stock insuffisant pour ${product.name} (disponible : ${product.stock})`,
        );
      }
      result.push({ line, product });
    }
    return result;
  }

  /**
   * Un échec d'envoi de mail ne doit pas annuler une commande déjà payée :
   * on le trace dans order.invoiceSent pour pouvoir renvoyer la facture.
   */
  private async trySendInvoice(order: Order): Promise<boolean> {
    try {
      await this.mailer.send(buildInvoiceEmail(order));
      return true;
    } catch {
      return false;
    }
  }
}
