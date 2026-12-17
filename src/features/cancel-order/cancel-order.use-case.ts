import { CANCELLATION_WINDOW_MS } from '../../shared/domain/business-rules';
import { BusinessRuleError, NotFoundError } from '../../shared/domain/errors';
import type { Order } from '../../shared/domain/order';
import type { Clock, OrderRepository, PaymentGateway, ProductRepository } from '../../shared/ports';

export interface CancelOrderCommand {
  readonly orderId: string;
}

/**
 * R9 : une commande est annulable dans les 24 h suivant le paiement (24 h pile incluses).
 * Le paiement est remboursé puis le stock est remis.
 */
export class CancelOrderUseCase {
  constructor(
    private readonly orders: OrderRepository,
    private readonly products: ProductRepository,
    private readonly payment: PaymentGateway,
    private readonly clock: Clock,
  ) {}

  async execute(command: CancelOrderCommand): Promise<Order> {
    const order = await this.orders.findById(command.orderId);
    if (!order) {
      throw new NotFoundError('ORDER_NOT_FOUND', `Commande ${command.orderId} introuvable`);
    }
    if (order.status === 'CANCELLED') {
      throw new BusinessRuleError('ORDER_ALREADY_CANCELLED', 'Cette commande est déjà annulée');
    }

    const now = this.clock.now();
    if (now.getTime() - order.paidAt.getTime() > CANCELLATION_WINDOW_MS) {
      throw new BusinessRuleError(
        'CANCELLATION_WINDOW_EXPIRED',
        'Une commande ne peut être annulée que dans les 24 heures suivant le paiement',
      );
    }

    const refund = await this.payment.refund(order.transactionId, order.totals.totalCents);
    if (refund.status === 'FAILED') {
      throw new BusinessRuleError('REFUND_FAILED', `Remboursement impossible : ${refund.reason}`);
    }

    for (const line of order.lines) {
      const product = await this.products.findById(line.productId);
      if (product) {
        await this.products.save({ ...product, stock: product.stock + line.quantity });
      }
    }

    const cancelled: Order = { ...order, status: 'CANCELLED', cancelledAt: now };
    await this.orders.save(cancelled);
    return cancelled;
  }
}
